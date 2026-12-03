import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import type { Content, Part } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST?.trim() || '127.0.0.1';
const GEMINI_MODELS_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models';

const EXCLUDED_GEMINI_NON_CHAT_KEYWORDS = [
  'tts',
  'transcribe',
  'live',
  'image',
  'embedding',
  'native-audio',
  'whisper',
  'speech-to-text',
];

const EXCLUDED_GEMINI_MODEL_PREFIXES = [
  'gemini-2.5',
  'gemini-2.0',
  'gemini-1.5',
  'gemini-1.0',
  'gemini-4-carbon',
  'gemini-4-argon',
  'gemini-4-neon',
  'gemini-3.1-pro',
];

const ALLOWED_FREE_GEMINI_PATTERNS = [
  'gemini-4-hydrogen',
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-decision-1',
  'gemma-4-',
];

function isFreeEligibleGeminiModel(modelId: string): boolean {
  const lower = modelId.trim().toLowerCase();
  if (!lower) return false;

  if (EXCLUDED_GEMINI_NON_CHAT_KEYWORDS.some((kw) => lower.includes(kw))) {
    return false;
  }
  if (EXCLUDED_GEMINI_MODEL_PREFIXES.some((prefix) => lower.startsWith(prefix))) {
    return false;
  }

  return ALLOWED_FREE_GEMINI_PATTERNS.some((allowed) =>
    allowed.endsWith('-')
      ? lower.startsWith(allowed)
      : lower === allowed || lower.startsWith(`${allowed}-`)
  );
}

interface IncomingAttachment {
  dataUrl: string;
}

interface IncomingToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

interface IncomingMessage {
  role: 'user' | 'assistant' | 'tool';
  content: string;
  attachments?: IncomingAttachment[];
  toolCalls?: IncomingToolCall[];
  toolCallId?: string;
  toolName?: string;
}

interface IncomingToolDef {
  type: 'function';
  function: {
    name: string;
    description?: string;
    parameters?: Record<string, unknown>;
  };
}

interface IncomingLabOptions {
  outputFormat?: 'text' | 'json_object' | 'json_schema';
  schemaName?: string;
  jsonSchema?: Record<string, unknown>;
  tools?: IncomingToolDef[];
}

interface GeminiRawModel {
  name?: string;
  displayName?: string;
  description?: string;
  inputTokenLimit?: number;
  supportedGenerationMethods?: string[];
}

function getServerGeminiApiKey(): string {
  const raw = process.env.GEMINI_API_KEY?.trim() ?? '';
  if (!raw || raw === 'MY_GEMINI_API_KEY') return '';
  return raw;
}

function createServerGeminiClient(): GoogleGenAI {
  const apiKey = getServerGeminiApiKey();
  if (!apiKey) {
    throw new Error('Built-in GEMINI_API_KEY is not configured.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function scoreGeminiModelPriority(id: string): number {
  const lower = id.toLowerCase();
  if (lower === 'gemini-4-hydrogen') return 0;
  if (lower === 'gemini-3.8-flash') return 1;
  if (lower === 'gemini-3.5-flash-lite') return 2;
  if (lower === 'gemini-3.6-flash') return 3;
  if (lower === 'gemini-3.1-flash-lite') return 4;
  if (lower === 'gemini-decision-1') return 5;
  if (lower.startsWith('gemini-4-hydrogen')) return 6;
  if (lower.startsWith('gemini-3.8-flash')) return 7;
  if (lower.startsWith('gemini-3.5-flash-lite')) return 8;
  if (lower.startsWith('gemini-3.6-flash')) return 9;
  if (lower.startsWith('gemini-3.1-flash-lite')) return 10;
  if (lower.startsWith('gemini-decision-1')) return 11;
  if (lower === 'gemma-4-31b-it') return 20;
  if (lower.startsWith('gemma-4-')) return 25;
  return 100;
}

async function fetchServerGeminiModels() {
  const apiKey = getServerGeminiApiKey();
  if (!apiKey) {
    return {
      ok: false as const,
      status: 503,
      message:
        'Built-in Google AI Studio GEMINI_API_KEY is not available in this environment.',
      models: [],
    };
  }

  const res = await fetch(GEMINI_MODELS_ENDPOINT, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'x-goog-api-key': apiKey,
        'User-Agent': 'aistudio-build',
      },
    });

  if (!res.ok) {
    let detail = res.statusText || 'Failed to query Gemini models.';
    try {
      const text = await res.text();
      const parsed = JSON.parse(text) as { error?: { message?: string } };
      if (parsed.error?.message) {
        detail = parsed.error.message;
      } else if (text) {
        detail = text.slice(0, 350);
      }
    } catch {
      // ignore parse errors
    }
    return {
      ok: false as const,
      status: res.status,
      message: detail,
      models: [],
    };
  }

  const json = (await res.json()) as { models?: GeminiRawModel[] };
  const rows = Array.isArray(json.models) ? json.models : [];

  const discovered: Array<{
    id: string;
    name: string;
    provider: 'gemini';
    contextLength: number;
    supportsVision: boolean;
    supportsReasoning: boolean;
    privacyTier: 'free-logging';
    privacyLabel: string;
    presetCategory: 'gemini';
    description?: string;
    isLiveVerified: boolean;
  }> = [];
  const seen = new Set<string>();

  for (const row of rows) {
    if (!row || typeof row.name !== 'string') continue;
    const methods = Array.isArray(row.supportedGenerationMethods)
      ? row.supportedGenerationMethods
      : [];
    if (!methods.includes('generateContent')) continue;

    const id = row.name.replace(/^models\//i, '').trim();
    if (!id) continue;

    if (!isFreeEligibleGeminiModel(id)) {
      continue;
    }
    if (seen.has(id)) continue;
    seen.add(id);

    const lower = id.toLowerCase();
    const isGemini = lower.startsWith('gemini-');
    discovered.push({
      id,
      name: row.displayName?.trim() || id,
      provider: 'gemini',
      contextLength:
        typeof row.inputTokenLimit === 'number' && row.inputTokenLimit > 0
          ? row.inputTokenLimit
          : isGemini
            ? 1048576
            : 131072,
      supportsVision: isGemini || lower.startsWith('gemma-4'),
      supportsReasoning: isGemini || lower.startsWith('gemma-4'),
      privacyTier: 'free-logging',
      privacyLabel:
        'Free Tier — Provider may log prompts for model improvement',
      presetCategory: 'gemini',
      description: row.description?.slice(0, 220),
      isLiveVerified: true,
    });
  }

  discovered.sort((a, b) => {
    const scoreDiff =
      scoreGeminiModelPriority(a.id) - scoreGeminiModelPriority(b.id);
    if (scoreDiff !== 0) return scoreDiff;
    return a.name.localeCompare(b.name);
  });

  return {
    ok: true as const,
    status: 200,
    message: `Built-in AI Studio key connected (200 OK) — ${discovered.length} live generateContent models loaded.`,
    models: discovered,
  };
}

function parseDataUrl(
  dataUrl: string
): { mimeType: string; data: string } | null {
  const match = /^data:([^;]+);base64,(.+)$/s.exec(dataUrl);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

function safeJsonObject(raw: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return { result: parsed };
  } catch {
    return { result: raw };
  }
}

function sanitizeGeminiSchema(node: unknown): unknown {
  if (Array.isArray(node)) {
    return node.map(sanitizeGeminiSchema);
  }
  if (!node || typeof node !== 'object') {
    return node;
  }
  const obj = node as Record<string, unknown>;
  const cleaned: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (k === '$schema' || k === 'additionalProperties') continue;
    cleaned[k] = sanitizeGeminiSchema(v);
  }
  return cleaned;
}

function toGeminiContents(messages: IncomingMessage[]): Content[] {
  const contents: Content[] = [];

  const pushTurn = (role: 'user' | 'model', parts: Part[]) => {
    if (parts.length === 0) return;
    const prev = contents[contents.length - 1];
    if (prev && prev.role === role && Array.isArray(prev.parts)) {
      prev.parts.push(...parts);
    } else {
      contents.push({ role, parts: [...parts] });
    }
  };

  for (const msg of messages) {
    if (msg.role === 'tool') {
      pushTurn('user', [
        {
          functionResponse: {
            name: msg.toolName || 'tool_function',
            response: safeJsonObject(msg.content || ''),
          },
        },
      ]);
      continue;
    }

    if (msg.role === 'assistant') {
      const parts: Part[] = [];
      if (typeof msg.content === 'string' && msg.content.trim()) {
        parts.push({ text: msg.content });
      }
      if (Array.isArray(msg.toolCalls) && msg.toolCalls.length > 0) {
        for (const tc of msg.toolCalls) {
          parts.push({
            functionCall: {
              name: tc.function.name,
              args: safeJsonObject(tc.function.arguments),
            },
          });
        }
      }
      pushTurn('model', parts);
      continue;
    }

    const parts: Part[] = [];
    if (typeof msg.content === 'string' && msg.content.trim()) {
      parts.push({ text: msg.content });
    }
    if (Array.isArray(msg.attachments) && msg.attachments.length > 0) {
      for (const att of msg.attachments) {
        if (typeof att?.dataUrl === 'string') {
          const parsed = parseDataUrl(att.dataUrl);
          if (parsed) {
            parts.push({
              inlineData: {
                mimeType: parsed.mimeType,
                data: parsed.data,
              },
            });
          }
        }
      }
    }
    pushTurn('user', parts);
  }

  return contents;
}

function extractSdkError(err: unknown): { status: number; message: string } {
  if (err && typeof err === 'object') {
    const obj = err as { status?: number; code?: number; message?: string };
    const status =
      typeof obj.status === 'number' && obj.status >= 400
        ? obj.status
        : typeof obj.code === 'number' && obj.code >= 400
          ? obj.code
          : 500;
    const message =
      typeof obj.message === 'string' && obj.message.trim()
        ? obj.message
        : 'Gemini API request failed.';
    return { status, message };
  }
  return {
    status: 500,
    message: err instanceof Error ? err.message : 'Gemini API request failed.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  // The server-held key must never be an unauthenticated network-wide proxy.
  // Local development binds to loopback by default; browser API calls must also
  // originate from the same host as the app.
  const requestTimesByAddress = new Map<string, number[]>();
  app.use('/api/gemini', (req: Request, res: Response, next) => {
    const origin = req.get('origin');
    const requestHost = req.get('host');
    const fetchSite = req.get('sec-fetch-site')?.toLowerCase();
    let originHost = '';
    try {
      originHost = origin ? new URL(origin).host : '';
    } catch {
      originHost = '';
    }
    const originMatchesHost =
      Boolean(origin) && originHost.toLowerCase() === requestHost?.toLowerCase();
    const browserConfirmsSameOrigin = !origin && fetchSite === 'same-origin';
    if (!requestHost || (!originMatchesHost && !browserConfirmsSameOrigin)) {
      res.status(403).json({ error: { status: 403, message: 'Same-origin request required.' } });
      return;
    }

    const now = Date.now();
    const address = req.ip || 'unknown';
    const recent = (requestTimesByAddress.get(address) ?? []).filter((time) => now - time < 60_000);
    if (recent.length >= 30) {
      res.setHeader('Retry-After', '60');
      res.status(429).json({ error: { status: 429, message: 'Local Gemini proxy rate limit reached; try again shortly.' } });
      return;
    }
    recent.push(now);
    requestTimesByAddress.set(address, recent);
    next();
  });

  app.get('/api/gemini/status', (_req: Request, res: Response) => {
    res.json({
      available: Boolean(getServerGeminiApiKey()),
    });
  });

  app.get('/api/gemini/models', async (_req: Request, res: Response) => {
    try {
      const result = await fetchServerGeminiModels();
      if (!result.ok) {
        res.status(result.status).json({
          error: { status: result.status, message: result.message },
        });
        return;
      }
      res.json({ models: result.models });
    } catch (err) {
      const info = extractSdkError(err);
      res.status(info.status).json({ error: info });
    }
  });

  app.post('/api/gemini/test', async (_req: Request, res: Response) => {
    try {
      const result = await fetchServerGeminiModels();
      if (!result.ok) {
        res.status(result.status).json({
          ok: false,
          status: result.status,
          message: result.message,
        });
        return;
      }
      res.json({
        ok: true,
        status: 200,
        message: result.message,
        models: result.models,
      });
    } catch (err) {
      const info = extractSdkError(err);
      res.status(info.status).json({
        ok: false,
        status: info.status,
        message: info.message,
      });
    }
  });

  app.post('/api/gemini/stream', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      modelId?: unknown;
      systemPrompt?: unknown;
      messages?: unknown;
      labOptions?: IncomingLabOptions;
    };

    const modelId =
      typeof body.modelId === 'string' ? body.modelId.trim() : '';
    if (!modelId || !/^(gemini|gemma)-[a-z0-9._-]+$/i.test(modelId)) {
      res.status(400).json({
        error: {
          status: 400,
          message: `Invalid or unsupported Gemini model ID "${modelId}".`,
        },
      });
      return;
    }

    if (!isFreeEligibleGeminiModel(modelId)) {
      res.status(400).json({
        error: {
          status: 400,
          message: `"${modelId}" is not a Free-Tier-eligible Gemini/Gemma chat model.`,
        },
      });
      return;
    }

    if (!getServerGeminiApiKey()) {
      res.status(503).json({
        error: {
          status: 503,
          message:
            'Built-in Google AI Studio GEMINI_API_KEY is not configured. Check Settings > Secrets or enter an optional override key in the API Key Vault.',
        },
      });
      return;
    }

    const rawMessages = Array.isArray(body.messages)
      ? (body.messages as IncomingMessage[])
      : [];
    if (rawMessages.length === 0 || rawMessages.length > 100) {
      res.status(400).json({ error: { status: 400, message: 'messages must contain between 1 and 100 turns.' } });
      return;
    }
    const allowedMimes = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
    let attachmentCount = 0;
    for (const message of rawMessages) {
      if (!message || !['user', 'assistant', 'tool'].includes(message.role) || typeof message.content !== 'string' || message.content.length > 100_000) {
        res.status(400).json({ error: { status: 400, message: 'Invalid message role/content or message exceeds the size limit.' } });
        return;
      }
      const attachments = Array.isArray(message.attachments) ? message.attachments : [];
      attachmentCount += attachments.length;
      if (attachments.length > 4 || attachments.some((attachment) => {
        if (!attachment || typeof attachment.dataUrl !== 'string') return true;
        const parsed = parseDataUrl(attachment.dataUrl);
        return !parsed || !allowedMimes.has(parsed.mimeType) || parsed.data.length > 5_600_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(parsed.data);
      })) {
        res.status(400).json({ error: { status: 400, message: 'Image attachment is malformed, unsupported, or exceeds the size limit.' } });
        return;
      }
    }
    if (attachmentCount > 4) {
      res.status(400).json({ error: { status: 400, message: 'At most four images may be included in a request.' } });
      return;
    }
    const contents = toGeminiContents(rawMessages);
    if (contents.length === 0) {
      res.status(400).json({
        error: {
          status: 400,
          message: 'No chat messages provided.',
        },
      });
      return;
    }

    const systemPrompt =
      typeof body.systemPrompt === 'string' ? body.systemPrompt.trim() : '';
    const labOptions = body.labOptions;

    const config: Record<string, unknown> = {};
    if (systemPrompt) {
      config.systemInstruction = systemPrompt;
    }

    const outputFormat = labOptions?.outputFormat ?? 'text';
    if (outputFormat === 'json_object') {
      config.responseMimeType = 'application/json';
    } else if (outputFormat === 'json_schema' && labOptions?.jsonSchema) {
      config.responseMimeType = 'application/json';
      config.responseSchema = sanitizeGeminiSchema(labOptions.jsonSchema);
    }

    if (Array.isArray(labOptions?.tools) && labOptions.tools.length > 0) {
      config.tools = [
        {
          functionDeclarations: labOptions.tools.map((t) => ({
            name: t.function.name,
            description: t.function.description || '',
            ...(t.function.parameters
              ? { parameters: sanitizeGeminiSchema(t.function.parameters) }
              : {}),
          })),
        },
      ];
    }

    let headersSent = false;
    let clientClosed = false;
    const trackClientClose = () => {
      if (!res.writableEnded) clientClosed = true;
    };
    res.on('close', trackClientClose);
    req.on('aborted', trackClientClose);

    try {
      const ai = createServerGeminiClient();
      const responseStream = await ai.models.generateContentStream({
        model: modelId,
        contents,
        ...(Object.keys(config).length > 0 ? { config } : {}),
      });

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders();
      headersSent = true;

      const accumulatedToolCalls: IncomingToolCall[] = [];

      for await (const chunk of responseStream) {
        if (clientClosed) break;

        const parts = chunk.candidates?.[0]?.content?.parts;
        if (Array.isArray(parts) && parts.length > 0) {
          for (const rawPart of parts) {
            const part = rawPart as {
              text?: string;
              thought?: boolean;
              functionCall?: { name?: string; args?: Record<string, unknown> };
            };

            if (
              part.thought === true &&
              typeof part.text === 'string' &&
              part.text.length > 0
            ) {
              res.write(
                `data: ${JSON.stringify({ reasoning: part.text })}\n\n`
              );
              continue;
            }

            if (typeof part.text === 'string' && part.text.length > 0) {
              res.write(`data: ${JSON.stringify({ content: part.text })}\n\n`);
            }

            if (
              part.functionCall &&
              typeof part.functionCall.name === 'string'
            ) {
              accumulatedToolCalls.push({
                id: `call_gemini_${accumulatedToolCalls.length + 1}`,
                type: 'function',
                function: {
                  name: part.functionCall.name,
                  arguments: JSON.stringify(part.functionCall.args ?? {}),
                },
              });
              res.write(
                `data: ${JSON.stringify({ toolCalls: accumulatedToolCalls })}\n\n`
              );
            }
          }
        } else if (typeof chunk.text === 'string' && chunk.text.length > 0) {
          res.write(`data: ${JSON.stringify({ content: chunk.text })}\n\n`);
        }
      }

      if (!clientClosed) {
        res.write('data: [DONE]\n\n');
        res.end();
      }
    } catch (err) {
      const info = extractSdkError(err);
      if (!headersSent) {
        res.status(info.status).json({ error: info });
      } else if (!clientClosed) {
        res.write(`data: ${JSON.stringify({ error: info })}\n\n`);
        res.end();
      }
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`FreeFlow AI Studio server running on http://${HOST}:${PORT}`);
  });
}

void startServer();
