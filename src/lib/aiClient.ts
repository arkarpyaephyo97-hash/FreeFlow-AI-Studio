import type {
  ChatMessage,
  FreeModel,
  OpenRouterQuota,
  OutputFormatMode,
  ProviderId,
  ReasoningEffort,
  ToolCallItem,
} from '../types/studio';
import {
  assertZeroCostAllowed,
  classifyPrivacy,
  DEFAULT_GEMINI_MODEL_ID,
  isFreeEligibleGeminiModel,
  isNonChatModelId,
  VERTEX_EXPRESS_PUBLISHER_MODELS,
} from './models';
import type { OpenAIToolDefinition } from './labUtils';

export const OPENROUTER_CHAT_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
export const OPENROUTER_MODELS_ENDPOINT =
  'https://openrouter.ai/api/v1/models?output_modalities=all';
export const OPENROUTER_KEY_ENDPOINT = 'https://openrouter.ai/api/v1/key';

export const GEMINI_CHAT_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';
export const GEMINI_MODELS_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models';
export const VERTEX_EXPRESS_BASE_ENDPOINT =
  'https://aiplatform.googleapis.com/v1/publishers/google/models';

export const FAILOVER_HTTP_STATUSES = new Set([408, 429, 500, 502, 503, 504]);

export function redactSensitiveText(value: string): string {
  return value
    .replace(/\bAIza[0-9A-Za-z_-]{20,}\b/g, '[REDACTED_API_KEY]')
    .replace(/\bAQ\.[A-Za-z0-9._-]{12,}\b/g, '[REDACTED_API_KEY]')
    .replace(/\bsk-or-v1-[A-Za-z0-9_-]{12,}\b/gi, '[REDACTED_API_KEY]')
    .replace(/\bBearer\s+[A-Za-z0-9._~+/-]{12,}=?/gi, 'Bearer [REDACTED]')
    .replace(/([?&](?:key|api_key|access_token|token)=)[^&#\s]+/gi, '$1[REDACTED]')
    .replace(/\b(api[_-]?key|token|secret|password)\b\s*[:=]\s*([^\s,"';&]+)/gi, '$1=[REDACTED]');
}

export function isBillingForbiddenError(
  status?: number,
  detail = ''
): boolean {
  if (status !== 403) return false;
  return /billing|enable.*bill|permission_denied|billing_disabled|requires.*bill/i.test(
    detail
  );
}

export class ApiRequestError extends Error {
  status?: number;
  title: string;
  detail: string;
  isFailoverEligible: boolean;
  isBillingForbidden: boolean;

  constructor(params: { status?: number; title: string; detail: string }) {
    const safeDetail = redactSensitiveText(params.detail).slice(0, 400);
    super(safeDetail);
    this.name = 'ApiRequestError';
    this.status = params.status;
    this.title = params.title;
    this.detail = safeDetail;
    this.isBillingForbidden = isBillingForbiddenError(params.status, params.detail);
    this.isFailoverEligible =
      (typeof params.status === 'number' && FAILOVER_HTTP_STATUSES.has(params.status)) ||
      this.isBillingForbidden ||
      (!params.status && /network|timeout|timed out|fetch failed/i.test(params.title));
  }
}

export function formatHttpErrorTitle(status: number): string {
  switch (status) {
    case 400:
      return '400 Bad Request';
    case 401:
      return '401 Invalid Key';
    case 402:
      return '402 Negative Balance';
    case 403:
      return '403 Forbidden';
    case 404:
      return '404 Model Not Found';
    case 408:
      return '408 Request Timeout';
    case 429:
      return '429 Rate Limit';
    case 500:
      return '500 Upstream Server Error';
    case 502:
      return '502 Bad Gateway';
    case 503:
      return '503 Service Unavailable';
    case 504:
      return '504 Gateway Timeout';
    default:
      return `${status} HTTP Error`;
  }
}

async function extractErrorDetail(res: Response): Promise<string> {
  try {
    const text = await res.text();
    if (!text) return res.statusText || 'The provider returned an empty error response.';
    try {
      const parsed = JSON.parse(text) as {
        error?: { message?: string; metadata?: { raw?: string } } | string;
        message?: string;
      };
      if (typeof parsed.error === 'string') return parsed.error;
      if (parsed.error && typeof parsed.error === 'object') {
        const metaRaw = parsed.error.metadata?.raw;
        if (metaRaw && parsed.error.message) {
          return `${parsed.error.message} (${metaRaw})`;
        }
        if (parsed.error.message) return parsed.error.message;
      }
      if (typeof parsed.message === 'string') return parsed.message;
    } catch {
      // Plain text error body
    }
    return text.slice(0, 400);
  } catch {
    return res.statusText || 'Request failed.';
  }
}

interface OpenRouterRawModel {
  id?: string;
  name?: string;
  description?: string;
  context_length?: number;
  pricing?: {
    prompt?: string | number;
    completion?: string | number;
  };
  architecture?: {
    input_modalities?: string[];
    output_modalities?: string[];
    modality?: string;
  };
  supported_parameters?: string[];
}

/**
 * Live discovery of strictly $0.00 OpenRouter free models.
 */
export async function fetchOpenRouterFreeModels(
  signal?: AbortSignal
): Promise<FreeModel[]> {
  const res = await fetch(OPENROUTER_MODELS_ENDPOINT, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
    signal,
  });

  if (!res.ok) {
    const detail = await extractErrorDetail(res);
    throw new ApiRequestError({
      status: res.status,
      title: formatHttpErrorTitle(res.status),
      detail,
    });
  }

  const json = (await res.json()) as { data?: OpenRouterRawModel[] };
  const rows = Array.isArray(json.data) ? json.data : [];

  const freeModels: FreeModel[] = [];

  for (const row of rows) {
    if (!row || typeof row.id !== 'string' || !row.pricing) continue;
    const promptCost = parseFloat(String(row.pricing.prompt ?? ''));
    const completionCost = parseFloat(String(row.pricing.completion ?? ''));

    if (
      Number.isNaN(promptCost) ||
      Number.isNaN(completionCost) ||
      promptCost !== 0 ||
      completionCost !== 0
    ) {
      continue;
    }

    // Exclude non-chat models (must support text output and not be audio-only transcription/TTS)
    const outputModalities = row.architecture?.output_modalities;
    if (
      !Array.isArray(outputModalities) ||
      !outputModalities.some((m) => String(m).toLowerCase() === 'text')
    ) {
      continue;
    }
    if (isNonChatModelId(row.id)) {
      continue;
    }

    const inputModalities = row.architecture?.input_modalities ?? [];
    const modalityStr = (row.architecture?.modality ?? '').toLowerCase();
    const supportsVision =
      inputModalities.includes('image') ||
      modalityStr.includes('image') ||
      row.id.toLowerCase().includes('-vl');

    const supportedParams = row.supported_parameters ?? [];
    const supportsReasoning =
      supportedParams.includes('reasoning') ||
      supportedParams.includes('include_reasoning') ||
      row.id.toLowerCase().includes('think') ||
      row.id.toLowerCase().includes('r1') ||
      row.id.toLowerCase().includes('nemotron');

    const privacy = classifyPrivacy('openrouter', row.id);

    freeModels.push({
      id: row.id,
      name: row.name?.trim() || row.id,
      provider: 'openrouter',
      contextLength:
        typeof row.context_length === 'number' && row.context_length > 0
          ? row.context_length
          : 128000,
      supportsVision,
      supportsReasoning,
      ...privacy,
      description: row.description?.slice(0, 220),
      isLiveVerified: true,
    });
  }

  freeModels.sort((a, b) => a.name.localeCompare(b.name));
  return freeModels;
}

interface GeminiRawModel {
  name?: string;
  displayName?: string;
  description?: string;
  inputTokenLimit?: number;
  supportedGenerationMethods?: string[];
}

export type GeminiKeyType =
  | 'empty'
  | 'built_in'
  | 'ai_studio'
  | 'vertex_express'
  | 'unknown';

export async function fetchBuiltInGeminiStatus(
  signal?: AbortSignal
): Promise<boolean> {
  try {
    const res = await fetch('/api/gemini/status', {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });
    if (!res.ok) return false;
    const json = (await res.json()) as { available?: boolean };
    return Boolean(json.available);
  } catch {
    return false;
  }
}

export async function fetchBuiltInGeminiModels(
  signal?: AbortSignal
): Promise<FreeModel[]> {
  const res = await fetch('/api/gemini/models', {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  if (!res.ok) {
    const detail = await extractErrorDetail(res);
    throw new ApiRequestError({
      status: res.status,
      title: formatHttpErrorTitle(res.status),
      detail,
    });
  }

  const json = (await res.json()) as { models?: FreeModel[] };
  return Array.isArray(json.models) ? json.models : [];
}

export function detectGeminiKeyType(apiKey: string): GeminiKeyType {
  const trimmed = apiKey.trim();
  if (!trimmed) return 'empty';
  if (trimmed.startsWith('AIza')) return 'ai_studio';
  if (trimmed.startsWith('AQ.')) return 'vertex_express';
  return 'unknown';
}

export function checkGeminiKeyFormat(apiKey: string): {
  valid: boolean;
  keyType: GeminiKeyType;
  isVertexExpress: boolean;
} {
  const keyType = detectGeminiKeyType(apiKey);
  return {
    valid: keyType === 'empty' || keyType === 'ai_studio' || keyType === 'vertex_express',
    keyType,
    isVertexExpress: keyType === 'vertex_express',
  };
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

/**
 * Live discovery of Free-Tier-eligible generateContent-capable gemini-* and gemma-4-* chat models
 * via GET https://generativelanguage.googleapis.com/v1beta/models with an x-goog-api-key header.
 * For AQ. Vertex AI Express keys, returns the verified Vertex publisher models.
 */
export async function fetchGeminiLiveModels(
  apiKey: string,
  signal?: AbortSignal
): Promise<FreeModel[]> {
  const key = apiKey.trim();
  if (!key) {
    throw new ApiRequestError({
      status: 401,
      title: '401 Missing Key',
      detail: 'Save a Google Gemini API key (AIza... or AQ....) first.',
    });
  }

  const keyType = detectGeminiKeyType(key);
  if (keyType === 'vertex_express') {
    return VERTEX_EXPRESS_PUBLISHER_MODELS;
  }

  const res = await fetch(GEMINI_MODELS_ENDPOINT, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      'x-goog-api-key': key,
    },
    signal,
  });

  if (!res.ok) {
    const detail = await extractErrorDetail(res);
    throw new ApiRequestError({
      status: res.status,
      title: formatHttpErrorTitle(res.status),
      detail,
    });
  }

  const json = (await res.json()) as { models?: GeminiRawModel[] };
  const rows = Array.isArray(json.models) ? json.models : [];

  const discovered: FreeModel[] = [];
  const seen = new Set<string>();

  for (const row of rows) {
    if (!row || typeof row.name !== 'string') continue;
    const methods = Array.isArray(row.supportedGenerationMethods)
      ? row.supportedGenerationMethods
      : [];
    if (!methods.includes('generateContent')) continue;

    const id = row.name.replace(/^models\//i, '').trim();
    if (!id) continue;

    // Strictly retain only active Free-Tier-eligible chat models
    if (!isFreeEligibleGeminiModel(id)) {
      continue;
    }
    if (seen.has(id)) continue;
    seen.add(id);

    const lower = id.toLowerCase();
    const privacy = classifyPrivacy('gemini', id);
    const isGemini = lower.startsWith('gemini-');
    const supportsVision = isGemini || lower.startsWith('gemma-4');
    const supportsReasoning = isGemini || lower.startsWith('gemma-4');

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
      supportsVision,
      supportsReasoning,
      ...privacy,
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

  return discovered;
}

function parseNumberOrNull(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/**
 * Live quota check against OpenRouter /api/v1/key.
 */
export async function fetchOpenRouterQuota(
  apiKey: string,
  signal?: AbortSignal
): Promise<OpenRouterQuota> {
  const key = apiKey.trim();
  if (!key) {
    throw new ApiRequestError({
      status: 401,
      title: '401 Missing Key',
      detail: 'Save an OpenRouter API key in the API Key Vault first.',
    });
  }

  const res = await fetch(OPENROUTER_KEY_ENDPOINT, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${key}`,
      Accept: 'application/json',
    },
    signal,
  });

  if (!res.ok) {
    const detail = await extractErrorDetail(res);
    throw new ApiRequestError({
      status: res.status,
      title: formatHttpErrorTitle(res.status),
      detail,
    });
  }

  const json = (await res.json()) as { data?: Record<string, unknown> };
  const data = (json.data ?? json) as Record<string, unknown>;

  let freeDailyUsed: number | null = null;
  let freeDailyLimit: number | null = null;
  let freeDailyRemaining: number | null = null;

  const fmdr = data.free_model_daily_requests;
  if (fmdr && typeof fmdr === 'object') {
    const obj = fmdr as Record<string, unknown>;
    freeDailyUsed = parseNumberOrNull(obj.used);
    freeDailyLimit = parseNumberOrNull(obj.limit);
    freeDailyRemaining = parseNumberOrNull(obj.remaining);
  } else if (typeof fmdr === 'number') {
    freeDailyUsed = fmdr;
  }

  if (
    freeDailyRemaining === null &&
    freeDailyLimit !== null &&
    freeDailyUsed !== null
  ) {
    freeDailyRemaining = Math.max(0, freeDailyLimit - freeDailyUsed);
  }

  const rateLimitObj =
    data.rate_limit && typeof data.rate_limit === 'object'
      ? (data.rate_limit as Record<string, unknown>)
      : null;

  return {
    checkedAt: Date.now(),
    freeDailyUsed,
    freeDailyLimit,
    freeDailyRemaining,
    isFreeTier: typeof data.is_free_tier === 'boolean' ? data.is_free_tier : null,
    label: typeof data.label === 'string' ? data.label : null,
    rateLimitRequests: rateLimitObj ? parseNumberOrNull(rateLimitObj.requests) : null,
    rateLimitInterval:
      rateLimitObj && typeof rateLimitObj.interval === 'string'
        ? rateLimitObj.interval
        : null,
    usageDailyUsd: parseNumberOrNull(data.usage_daily),
    limitRemainingUsd: parseNumberOrNull(data.limit_remaining),
  };
}

export interface ConnectionTestResult {
  ok: boolean;
  status?: number;
  message: string;
  quota?: OpenRouterQuota;
  geminiModels?: FreeModel[];
  geminiKeyType?: GeminiKeyType;
}

/**
 * Live one-click API key connection test for OpenRouter, Google AI Studio (AIza...),
 * or Google Vertex AI Express (AQ....).
 */
export async function testProviderConnection(
  provider: ProviderId,
  apiKey: string,
  useBuiltInGemini = false
): Promise<ConnectionTestResult> {
  const key = apiKey.trim();

  if (provider === 'gemini' && !key && useBuiltInGemini) {
    try {
      const res = await fetch('/api/gemini/test', {
        method: 'POST',
        headers: { Accept: 'application/json' },
      });
      const json = (await res.json()) as {
        ok?: boolean;
        status?: number;
        message?: string;
        models?: FreeModel[];
      };
      if (!res.ok || !json.ok) {
        return {
          ok: false,
          status: json.status ?? res.status,
          message:
            json.message ||
            `${formatHttpErrorTitle(res.status)}: Built-in Gemini test failed.`,
        };
      }
      return {
        ok: true,
        status: 200,
        message:
          json.message ||
          `Built-in AI Studio Key connected (200 OK) — ${(json.models ?? []).length} live models loaded.`,
        geminiModels: Array.isArray(json.models) ? json.models : [],
        geminiKeyType: 'built_in',
      };
    } catch (err) {
      return {
        ok: false,
        message:
          err instanceof Error
            ? `Network error: ${err.message}`
            : 'Network error while testing built-in AI Studio key.',
      };
    }
  }

  if (!key) {
    return { ok: false, message: 'Enter an API key before testing.' };
  }

  try {
    if (provider === 'openrouter') {
      const quota = await fetchOpenRouterQuota(key);
      const tierText =
        quota.isFreeTier === true
          ? 'Free Tier key verified'
          : quota.isFreeTier === false
            ? 'Verified key (Zero-Cost Lock still enforces :free models only)'
            : 'OpenRouter key verified';
      return {
        ok: true,
        status: 200,
        message: quota.label ? `${tierText} (${quota.label})` : tierText,
        quota,
      };
    }

    const keyType = detectGeminiKeyType(key);

    if (keyType === 'vertex_express') {
      const endpoint = `${VERTEX_EXPRESS_BASE_ENDPOINT}/${DEFAULT_GEMINI_MODEL_ID}:generateContent`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'x-goog-api-key': key,
        },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: 'hi' }] }],
          generationConfig: { maxOutputTokens: 1 },
        }),
      });

      if (!res.ok) {
        const detail = await extractErrorDetail(res);
        throw new ApiRequestError({
          status: res.status,
          title: formatHttpErrorTitle(res.status),
          detail,
        });
      }

      return {
        ok: true,
        status: res.status,
        message: `Connected — Vertex Express (${res.status} OK) — ${VERTEX_EXPRESS_PUBLISHER_MODELS.length} verified publisher models loaded.`,
        geminiModels: VERTEX_EXPRESS_PUBLISHER_MODELS,
        geminiKeyType: 'vertex_express',
      };
    }

    if (keyType === 'unknown') {
      return {
        ok: false,
        status: 400,
        message:
          'Unrecognized Gemini key format. Enter a Google AI Studio key starting with "AIza..." or a Vertex AI Express key starting with "AQ....".',
        geminiKeyType: 'unknown',
      };
    }

    const geminiModels = await fetchGeminiLiveModels(key);

    return {
      ok: true,
      status: 200,
      message: `Google Gemini API connected (200 OK) — ${geminiModels.length} live generateContent models loaded.`,
      geminiModels,
      geminiKeyType: 'ai_studio',
    };
  } catch (err) {
    if (err instanceof ApiRequestError) {
      return {
        ok: false,
        status: err.status,
        message: `${err.title}: ${err.detail}`,
      };
    }
    return {
      ok: false,
      message:
        err instanceof Error
          ? `Network error: ${err.message}`
          : 'Network error while testing connection.',
    };
  }
}

interface OpenAIMessagePart {
  type: 'text' | 'image_url';
  text?: string;
  image_url?: { url: string };
}

interface OpenAIMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | OpenAIMessagePart[] | null;
  tool_calls?: ToolCallItem[];
  tool_call_id?: string;
  name?: string;
}

function toOpenAIMessages(
  systemPrompt: string,
  messages: ChatMessage[]
): OpenAIMessage[] {
  const out: OpenAIMessage[] = [];
  if (systemPrompt.trim()) {
    out.push({ role: 'system', content: systemPrompt.trim() });
  }

  for (const msg of messages) {
    if (msg.role === 'tool') {
      out.push({
        role: 'tool',
        tool_call_id: msg.toolCallId || 'call_unknown',
        name: msg.toolName,
        content: msg.content,
      });
      continue;
    }

    if (msg.role === 'assistant' && msg.toolCalls && msg.toolCalls.length > 0) {
      out.push({
        role: 'assistant',
        content: msg.content.trim() ? msg.content : null,
        tool_calls: msg.toolCalls,
      });
      continue;
    }

    if (msg.role === 'user' && msg.attachments && msg.attachments.length > 0) {
      const parts: OpenAIMessagePart[] = [];
      if (msg.content.trim()) {
        parts.push({ type: 'text', text: msg.content });
      }
      for (const att of msg.attachments) {
        parts.push({
          type: 'image_url',
          image_url: { url: att.dataUrl },
        });
      }
      out.push({ role: 'user', content: parts });
    } else {
      out.push({ role: msg.role, content: msg.content });
    }
  }

  return out;
}

/**
 * Extracts reasoning text from OpenRouter / Gemini / OpenAI-compatible delta fields.
 */
function extractDeltaReasoning(delta: Record<string, unknown>): string {
  let acc = '';
  if (typeof delta.reasoning === 'string') {
    acc += delta.reasoning;
  }
  if (typeof delta.reasoning_content === 'string') {
    acc += delta.reasoning_content;
  }
  if (Array.isArray(delta.reasoning_details)) {
    for (const item of delta.reasoning_details) {
      if (typeof item === 'string') {
        acc += item;
      } else if (item && typeof item === 'object') {
        const obj = item as Record<string, unknown>;
        if (typeof obj.text === 'string') acc += obj.text;
        else if (typeof obj.summary === 'string') acc += obj.summary;
        else if (typeof obj.content === 'string') acc += obj.content;
      }
    }
  }
  return acc;
}

/**
 * Splits inline <think>...</think> blocks emitted inside content tokens
 * cleanly across arbitrary SSE chunk boundaries.
 */
class ThinkTagSplitter {
  private insideThink = false;
  private carry = '';

  push(chunk: string): { content: string; reasoning: string } {
    let input = this.carry + chunk;
    this.carry = '';

    let content = '';
    let reasoning = '';

    while (input.length > 0) {
      if (!this.insideThink) {
        const openIdx = input.indexOf('<think>');
        if (openIdx !== -1) {
          content += input.slice(0, openIdx);
          input = input.slice(openIdx + 7);
          this.insideThink = true;
          continue;
        }
        // Check for partial "<think>" prefix at end of chunk
        const partial = findPartialTagSuffix(input, '<think>');
        if (partial > 0) {
          content += input.slice(0, input.length - partial);
          this.carry = input.slice(input.length - partial);
          break;
        }
        content += input;
        break;
      } else {
        const closeIdx = input.indexOf('</think>');
        if (closeIdx !== -1) {
          reasoning += input.slice(0, closeIdx);
          input = input.slice(closeIdx + 8);
          this.insideThink = false;
          continue;
        }
        const partial = findPartialTagSuffix(input, '</think>');
        if (partial > 0) {
          reasoning += input.slice(0, input.length - partial);
          this.carry = input.slice(input.length - partial);
          break;
        }
        reasoning += input;
        break;
      }
    }

    return { content, reasoning };
  }

  flush(): { content: string; reasoning: string } {
    const rest = this.carry;
    this.carry = '';
    if (!rest) return { content: '', reasoning: '' };
    return this.insideThink
      ? { content: '', reasoning: rest }
      : { content: rest, reasoning: '' };
  }
}

function findPartialTagSuffix(text: string, tag: string): number {
  const maxCheck = Math.min(text.length, tag.length - 1);
  for (let len = maxCheck; len >= 1; len--) {
    if (text.endsWith(tag.slice(0, len))) {
      return len;
    }
  }
  return 0;
}

export interface LabRequestOptions {
  outputFormat: OutputFormatMode;
  schemaName?: string;
  jsonSchema?: Record<string, unknown>;
  tools?: OpenAIToolDefinition[];
}

export const DEFAULT_OPENROUTER_FREQUENCY_PENALTY = 0.3;

export interface StreamCompletionParams {
  provider: ProviderId;
  modelId: string;
  apiKey: string;
  useBuiltInGemini?: boolean;
  systemPrompt: string;
  messages: ChatMessage[];
  reasoningEffort: ReasoningEffort;
  frequencyPenalty?: number;
  verifiedLiveOpenRouterIds: Set<string>;
  verifiedLiveGeminiIds?: Set<string>;
  labOptions?: LabRequestOptions;
  signal: AbortSignal;
  onContentToken: (delta: string) => void;
  onReasoningToken: (delta: string) => void;
  onToolCallsUpdate?: (toolCalls: ToolCallItem[]) => void;
}

/**
 * Unified browser fetch SSE streaming adapter for OpenRouter (:free),
 * Google AI Studio built-in Gemini key (via server-side @google/genai),
 * and optional custom Gemini AIza/AQ override keys.
 */
export async function streamChatCompletion(
  params: StreamCompletionParams
): Promise<void> {
  const {
    provider,
    modelId,
    apiKey,
    useBuiltInGemini = false,
    systemPrompt,
    messages,
    reasoningEffort,
    frequencyPenalty,
    verifiedLiveOpenRouterIds,
    verifiedLiveGeminiIds,
    labOptions,
    signal,
    onContentToken,
    onReasoningToken,
    onToolCallsUpdate,
  } = params;

  // Enforce Strict Zero-Cost Lock prior to every network request
  const lockCheck = assertZeroCostAllowed(
    provider,
    modelId,
    verifiedLiveOpenRouterIds,
    verifiedLiveGeminiIds
  );
  if (!lockCheck.allowed) {
    throw new ApiRequestError({
      title: 'Zero-Cost Lock Triggered',
      detail: lockCheck.reason || 'Paid models are strictly blocked.',
    });
  }

  const trimmedKey = apiKey.trim();

  // Built-in Google AI Studio key path (server-side @google/genai SDK via /api/gemini/stream)
  if (provider === 'gemini' && !trimmedKey && useBuiltInGemini) {
    await streamBuiltInGeminiCompletion({
      modelId,
      systemPrompt,
      messages,
      labOptions,
      signal,
      onContentToken,
      onReasoningToken,
      onToolCallsUpdate,
    });
    return;
  }

  if (!trimmedKey) {
    throw new ApiRequestError({
      status: 401,
      title: '401 Missing API Key',
      detail: `No API key configured for ${provider === 'openrouter' ? 'OpenRouter' : 'Google Gemini'}.`,
    });
  }

  // Only route to aiplatform.googleapis.com if an AQ. key is explicitly entered
  if (provider === 'gemini' && detectGeminiKeyType(trimmedKey) === 'vertex_express') {
    await streamVertexExpressCompletion({
      modelId,
      apiKey: trimmedKey,
      systemPrompt,
      messages,
      labOptions,
      signal,
      onContentToken,
      onReasoningToken,
      onToolCallsUpdate,
    });
    return;
  }

  const endpoint =
    provider === 'openrouter' ? OPENROUTER_CHAT_ENDPOINT : GEMINI_CHAT_ENDPOINT;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${trimmedKey}`,
  };

  if (provider === 'openrouter') {
    headers['HTTP-Referer'] = window.location.origin;
    headers['X-Title'] = 'FreeFlow AI Studio';
  }

  const body: Record<string, unknown> = {
    model: modelId,
    messages: toOpenAIMessages(systemPrompt, messages),
    stream: true,
  };

  // Repetition guard on OpenRouter free MoE models unless explicitly overridden
  if (provider === 'openrouter') {
    body.frequency_penalty =
      typeof frequencyPenalty === 'number' && Number.isFinite(frequencyPenalty)
        ? frequencyPenalty
        : DEFAULT_OPENROUTER_FREQUENCY_PENALTY;
  }

  if (reasoningEffort !== 'off') {
    const effectiveEffort: Exclude<ReasoningEffort, 'off'> =
      reasoningEffort === 'low' ||
      reasoningEffort === 'medium' ||
      reasoningEffort === 'high'
        ? reasoningEffort
        : 'low';
    body.reasoning_effort = effectiveEffort;
    if (provider === 'openrouter') {
      body.reasoning = { effort: effectiveEffort };
    }
  }

  // Structured JSON & Tool-Calling Lab parameters
  const hasTools = Boolean(labOptions?.tools && labOptions.tools.length > 0);
  const outputFormat = labOptions?.outputFormat ?? 'text';

  if (outputFormat === 'json_object') {
    body.response_format = { type: 'json_object' };
  } else if (outputFormat === 'json_schema' && labOptions?.jsonSchema) {
    const safeName =
      (labOptions.schemaName || 'structured_response')
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 64) || 'structured_response';
    body.response_format = {
      type: 'json_schema',
      json_schema: {
        name: safeName,
        strict: true,
        schema: labOptions.jsonSchema,
      },
    };
  }

  if (hasTools && labOptions?.tools) {
    body.tools = labOptions.tools;
    body.tool_choice = 'auto';
  }

  // OpenRouter requirement: enforce require_parameters when JSON Schema or tools are active
  if (provider === 'openrouter' && (outputFormat === 'json_schema' || hasTools)) {
    body.provider = { require_parameters: true };
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal,
  });

  if (!res.ok) {
    const detail = await extractErrorDetail(res);
    throw new ApiRequestError({
      status: res.status,
      title: formatHttpErrorTitle(res.status),
      detail,
    });
  }

  if (!res.body) {
    throw new ApiRequestError({
      status: res.status,
      title: 'Empty Stream',
      detail: 'The provider response did not include a readable stream body.',
    });
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  const thinkSplitter = new ThinkTagSplitter();
  const toolCallsByIndex = new Map<number, ToolCallItem>();
  let buffer = '';

  const mergeToolCallDeltas = (rawCalls: unknown[]) => {
    let changed = false;
    rawCalls.forEach((rawItem, fallbackIdx) => {
      if (!rawItem || typeof rawItem !== 'object') return;
      const tc = rawItem as {
        index?: number;
        id?: string;
        type?: string;
        function?: { name?: string; arguments?: string };
      };
      const idx = typeof tc.index === 'number' ? tc.index : fallbackIdx;
      const existing = toolCallsByIndex.get(idx) ?? {
        id: tc.id || `call_${idx + 1}`,
        type: 'function' as const,
        function: { name: '', arguments: '' },
      };

      if (typeof tc.id === 'string' && tc.id) {
        existing.id = tc.id;
      }
      if (tc.function) {
        if (typeof tc.function.name === 'string' && tc.function.name) {
          existing.function.name = existing.function.name
            ? existing.function.name + tc.function.name
            : tc.function.name;
        }
        if (typeof tc.function.arguments === 'string') {
          existing.function.arguments += tc.function.arguments;
        }
      }

      toolCallsByIndex.set(idx, existing);
      changed = true;
    });

    if (changed && onToolCallsUpdate) {
      const ordered = Array.from(toolCallsByIndex.entries())
        .sort(([a], [b]) => a - b)
        .map(([, item]) => ({
          id: item.id,
          type: item.type,
          function: {
            name: item.function.name,
            arguments: item.function.arguments,
          },
        }));
      onToolCallsUpdate(ordered);
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || line.startsWith(':')) continue;
        if (!line.startsWith('data:')) continue;

        const payload = line.slice(5).trim();
        if (payload === '[DONE]') {
          const tail = thinkSplitter.flush();
          if (tail.reasoning) onReasoningToken(tail.reasoning);
          if (tail.content) onContentToken(tail.content);
          return;
        }

        let parsed: Record<string, unknown>;
        try {
          parsed = JSON.parse(payload) as Record<string, unknown>;
        } catch {
          continue;
        }

        // Handle in-stream error objects returned by OpenRouter / upstream providers
        if (parsed.error && typeof parsed.error === 'object') {
          const errObj = parsed.error as { code?: number; message?: string };
          const code = typeof errObj.code === 'number' ? errObj.code : undefined;
          throw new ApiRequestError({
            status: code,
            title: code ? formatHttpErrorTitle(code) : 'Stream Error',
            detail: errObj.message || 'The model stream terminated with an error.',
          });
        }

        const choices = Array.isArray(parsed.choices) ? parsed.choices : [];
        const firstChoice = choices[0] as
          | {
              delta?: Record<string, unknown>;
              message?: Record<string, unknown>;
            }
          | undefined;
        const delta = firstChoice?.delta;

        if (delta) {
          const reasoningPiece = extractDeltaReasoning(delta);
          if (reasoningPiece) {
            onReasoningToken(reasoningPiece);
          }

          if (Array.isArray(delta.tool_calls) && delta.tool_calls.length > 0) {
            mergeToolCallDeltas(delta.tool_calls);
          }

          if (typeof delta.content === 'string' && delta.content.length > 0) {
            const split = thinkSplitter.push(delta.content);
            if (split.reasoning) onReasoningToken(split.reasoning);
            if (split.content) onContentToken(split.content);
          }
        } else if (
          firstChoice?.message &&
          Array.isArray(firstChoice.message.tool_calls) &&
          firstChoice.message.tool_calls.length > 0
        ) {
          mergeToolCallDeltas(firstChoice.message.tool_calls);
        }
      }
    }

    const tail = thinkSplitter.flush();
    if (tail.reasoning) onReasoningToken(tail.reasoning);
    if (tail.content) onContentToken(tail.content);
  } finally {
    reader.releaseLock();
  }
}

interface VertexPart {
  text?: string;
  thought?: boolean;
  inlineData?: {
    mimeType: string;
    data: string;
  };
  functionCall?: {
    name: string;
    args?: Record<string, unknown>;
  };
  functionResponse?: {
    name: string;
    response: Record<string, unknown>;
  };
}

interface VertexContent {
  role: 'user' | 'model';
  parts: VertexPart[];
}

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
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

function sanitizeVertexSchema(node: unknown): unknown {
  if (Array.isArray(node)) {
    return node.map(sanitizeVertexSchema);
  }
  if (!node || typeof node !== 'object') {
    return node;
  }
  const obj = node as Record<string, unknown>;
  const cleaned: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (k === '$schema' || k === 'additionalProperties') continue;
    cleaned[k] = sanitizeVertexSchema(v);
  }
  return cleaned;
}

function toVertexContents(messages: ChatMessage[]): VertexContent[] {
  const contents: VertexContent[] = [];

  const pushTurn = (role: 'user' | 'model', parts: VertexPart[]) => {
    if (parts.length === 0) return;
    const prev = contents[contents.length - 1];
    if (prev && prev.role === role) {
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
            response: safeJsonObject(msg.content),
          },
        },
      ]);
      continue;
    }

    if (msg.role === 'assistant') {
      const parts: VertexPart[] = [];
      if (msg.content.trim()) {
        parts.push({ text: msg.content });
      }
      if (msg.toolCalls && msg.toolCalls.length > 0) {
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

    // User message (with optional base64 image attachments)
    const parts: VertexPart[] = [];
    if (msg.content.trim()) {
      parts.push({ text: msg.content });
    }
    if (msg.attachments && msg.attachments.length > 0) {
      for (const att of msg.attachments) {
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
    pushTurn('user', parts);
  }

  return contents;
}

interface VertexStreamParams {
  modelId: string;
  apiKey: string;
  systemPrompt: string;
  messages: ChatMessage[];
  labOptions?: LabRequestOptions;
  signal: AbortSignal;
  onContentToken: (delta: string) => void;
  onReasoningToken: (delta: string) => void;
  onToolCallsUpdate?: (toolCalls: ToolCallItem[]) => void;
}

/**
 * Native Google Vertex AI Express SSE streaming adapter for AQ.... keys:
 * POST https://aiplatform.googleapis.com/v1/publishers/google/models/${modelId}:streamGenerateContent?alt=sse with an x-goog-api-key header.
 */
async function streamVertexExpressCompletion(
  params: VertexStreamParams
): Promise<void> {
  const {
    modelId,
    apiKey,
    systemPrompt,
    messages,
    labOptions,
    signal,
    onContentToken,
    onReasoningToken,
    onToolCallsUpdate,
  } = params;

  const endpoint = `${VERTEX_EXPRESS_BASE_ENDPOINT}/${encodeURIComponent(modelId)}:streamGenerateContent?alt=sse`;

  const payload: Record<string, unknown> = {
    contents: toVertexContents(messages),
  };

  if (systemPrompt.trim()) {
    payload.systemInstruction = {
      parts: [{ text: systemPrompt.trim() }],
    };
  }

  const outputFormat = labOptions?.outputFormat ?? 'text';
  const generationConfig: Record<string, unknown> = {};
  if (outputFormat === 'json_object') {
    generationConfig.responseMimeType = 'application/json';
  } else if (outputFormat === 'json_schema' && labOptions?.jsonSchema) {
    generationConfig.responseMimeType = 'application/json';
    generationConfig.responseSchema = sanitizeVertexSchema(labOptions.jsonSchema);
  }
  if (Object.keys(generationConfig).length > 0) {
    payload.generationConfig = generationConfig;
  }

  if (labOptions?.tools && labOptions.tools.length > 0) {
    payload.tools = [
      {
        functionDeclarations: labOptions.tools.map((t) => ({
          name: t.function.name,
          description: t.function.description || '',
          ...(t.function.parameters
            ? { parameters: sanitizeVertexSchema(t.function.parameters) }
            : {}),
        })),
      },
    ];
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify(payload),
    signal,
  });

  if (!res.ok) {
    const detail = await extractErrorDetail(res);
    throw new ApiRequestError({
      status: res.status,
      title: formatHttpErrorTitle(res.status),
      detail,
    });
  }

  if (!res.body) {
    throw new ApiRequestError({
      status: res.status,
      title: 'Empty Stream',
      detail: 'Vertex AI Express did not return a readable SSE stream.',
    });
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  const thinkSplitter = new ThinkTagSplitter();
  const accumulatedToolCalls: ToolCallItem[] = [];
  let buffer = '';

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || line.startsWith(':')) continue;
        if (!line.startsWith('data:')) continue;

        const rawJson = line.slice(5).trim();
        if (!rawJson || rawJson === '[DONE]') continue;

        let parsed: Record<string, unknown>;
        try {
          parsed = JSON.parse(rawJson) as Record<string, unknown>;
        } catch {
          continue;
        }

        if (parsed.error && typeof parsed.error === 'object') {
          const errObj = parsed.error as { code?: number; message?: string };
          const code = typeof errObj.code === 'number' ? errObj.code : undefined;
          throw new ApiRequestError({
            status: code,
            title: code ? formatHttpErrorTitle(code) : 'Stream Error',
            detail: errObj.message || 'Vertex AI Express stream terminated with an error.',
          });
        }

        const candidates = Array.isArray(parsed.candidates) ? parsed.candidates : [];
        const firstCandidate = candidates[0] as
          | { content?: { parts?: VertexPart[] } }
          | undefined;
        const parts = Array.isArray(firstCandidate?.content?.parts)
          ? firstCandidate.content.parts
          : [];

        for (const part of parts) {
          if (!part || typeof part !== 'object') continue;

          if (part.thought === true && typeof part.text === 'string' && part.text.length > 0) {
            onReasoningToken(part.text);
            continue;
          }

          if (typeof part.text === 'string' && part.text.length > 0) {
            const split = thinkSplitter.push(part.text);
            if (split.reasoning) onReasoningToken(split.reasoning);
            if (split.content) onContentToken(split.content);
          }

          if (part.functionCall && typeof part.functionCall.name === 'string') {
            accumulatedToolCalls.push({
              id: `call_vertex_${accumulatedToolCalls.length + 1}`,
              type: 'function',
              function: {
                name: part.functionCall.name,
                arguments: JSON.stringify(part.functionCall.args ?? {}),
              },
            });
            if (onToolCallsUpdate) {
              onToolCallsUpdate([...accumulatedToolCalls]);
            }
          }
        }
      }
    }

    const tail = thinkSplitter.flush();
    if (tail.reasoning) onReasoningToken(tail.reasoning);
    if (tail.content) onContentToken(tail.content);
  } finally {
    reader.releaseLock();
  }
}

interface BuiltInGeminiStreamParams {
  modelId: string;
  systemPrompt: string;
  messages: ChatMessage[];
  labOptions?: LabRequestOptions;
  signal: AbortSignal;
  onContentToken: (delta: string) => void;
  onReasoningToken: (delta: string) => void;
  onToolCallsUpdate?: (toolCalls: ToolCallItem[]) => void;
}

/**
 * Streams Gemini responses via the server-side @google/genai route (/api/gemini/stream)
 * using Google AI Studio's built-in process.env.GEMINI_API_KEY.
 */
async function streamBuiltInGeminiCompletion(
  params: BuiltInGeminiStreamParams
): Promise<void> {
  const {
    modelId,
    systemPrompt,
    messages,
    labOptions,
    signal,
    onContentToken,
    onReasoningToken,
    onToolCallsUpdate,
  } = params;

  const res = await fetch('/api/gemini/stream', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    body: JSON.stringify({
      modelId,
      systemPrompt,
      messages,
      labOptions,
    }),
    signal,
  });

  if (!res.ok) {
    const detail = await extractErrorDetail(res);
    throw new ApiRequestError({
      status: res.status,
      title: formatHttpErrorTitle(res.status),
      detail,
    });
  }

  if (!res.body) {
    throw new ApiRequestError({
      status: res.status,
      title: 'Empty Stream',
      detail: 'The Gemini stream endpoint did not return a readable body.',
    });
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  const thinkSplitter = new ThinkTagSplitter();
  let buffer = '';

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || line.startsWith(':')) continue;
        if (!line.startsWith('data:')) continue;

        const payload = line.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;

        let parsed: {
          content?: string;
          reasoning?: string;
          toolCalls?: ToolCallItem[];
          error?: { status?: number; message?: string };
        };
        try {
          parsed = JSON.parse(payload);
        } catch {
          continue;
        }

        if (parsed.error) {
          const code =
            typeof parsed.error.status === 'number'
              ? parsed.error.status
              : undefined;
          throw new ApiRequestError({
            status: code,
            title: code ? formatHttpErrorTitle(code) : 'Stream Error',
            detail:
              parsed.error.message ||
              'Gemini stream terminated with an error.',
          });
        }

        if (typeof parsed.reasoning === 'string' && parsed.reasoning.length > 0) {
          onReasoningToken(parsed.reasoning);
        }

        if (typeof parsed.content === 'string' && parsed.content.length > 0) {
          const split = thinkSplitter.push(parsed.content);
          if (split.reasoning) onReasoningToken(split.reasoning);
          if (split.content) onContentToken(split.content);
        }

        if (
          Array.isArray(parsed.toolCalls) &&
          parsed.toolCalls.length > 0 &&
          onToolCallsUpdate
        ) {
          onToolCallsUpdate(parsed.toolCalls);
        }
      }
    }

    const tail = thinkSplitter.flush();
    if (tail.reasoning) onReasoningToken(tail.reasoning);
    if (tail.content) onContentToken(tail.content);
  } finally {
    reader.releaseLock();
  }
}
