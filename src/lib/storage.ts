import type {
  ApiKeys,
  ChatAttachment,
  ChatMessage,
  Conversation,
  LabConfig,
  OutputFormatMode,
  ProviderId,
  ReasoningEffort,
  StudioSettings,
  SystemPromptPreset,
  ToolCallItem,
} from '../types/studio';
import {
  assertZeroCostAllowed,
  DEFAULT_GEMINI_MODEL_ID,
  DEFAULT_MODEL_ID,
  DEFAULT_PROVIDER,
  getSafeDefaultModel,
  inferProviderForModelId,
  isNonChatModelId,
  MIGRATED_RETIRED_GEMINI_MODEL_ID,
} from './models';

const RETIRED_GEMINI_MODELS = new Set([
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.5-pro',
]);

function normalizeStoredModel(
  provider: ProviderId,
  modelId: string
): { provider: ProviderId; modelId: string } {
  if (isNonChatModelId(modelId)) {
    return { provider: DEFAULT_PROVIDER, modelId: DEFAULT_MODEL_ID };
  }
  if (provider === 'gemini') {
    const lower = modelId.trim().toLowerCase();
    if (
      RETIRED_GEMINI_MODELS.has(lower) ||
      lower.startsWith('gemini-2.5') ||
      lower.startsWith('gemini-2.0')
    ) {
      return { provider: 'gemini', modelId: MIGRATED_RETIRED_GEMINI_MODEL_ID };
    }
  }
  return { provider, modelId };
}
import { getDefaultLabConfig } from './labUtils';

const STORAGE_KEYS_VAULT = 'freeflow_api_keys_v1';
const STORAGE_CONVERSATIONS = 'freeflow_conversations_v1';
const STORAGE_SETTINGS = 'freeflow_settings_v1';
export const STORAGE_SYSTEM_PRESETS = 'freeflow_system_presets';
const STORAGE_LAB_CONFIG = 'freeflow_lab_config_v1';

export const DEFAULT_SYSTEM_PROMPT =
  'You are a concise, technically rigorous software engineering assistant. Provide accurate, well-structured Markdown responses with clean, runnable code examples.';

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createNewConversation(
  provider: ProviderId = DEFAULT_PROVIDER,
  modelId: string = DEFAULT_MODEL_ID,
  reasoningEffort: ReasoningEffort = 'low',
  systemPrompt: string = DEFAULT_SYSTEM_PROMPT
): Conversation {
  const now = Date.now();
  return {
    id: generateId(),
    title: 'New Session',
    createdAt: now,
    updatedAt: now,
    systemPrompt,
    provider,
    modelId,
    reasoningEffort,
    messages: [],
  };
}

export function loadApiKeys(): ApiKeys {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS_VAULT);
    if (!raw) return { openrouter: '', gemini: '' };
    const parsed = JSON.parse(raw) as Partial<ApiKeys>;
    return {
      openrouter: typeof parsed.openrouter === 'string' ? parsed.openrouter.trim() : '',
      gemini: typeof parsed.gemini === 'string' ? parsed.gemini.trim() : '',
    };
  } catch {
    return { openrouter: '', gemini: '' };
  }
}

export function saveApiKeys(keys: ApiKeys): boolean {
  try {
    const clean: ApiKeys = {
      openrouter: keys.openrouter.trim(),
      gemini: keys.gemini.trim(),
    };
    localStorage.setItem(STORAGE_KEYS_VAULT, JSON.stringify(clean));
    return true;
  } catch {
    return false;
  }
}

export function loadSettings(): StudioSettings {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS);
    if (!raw) return { autoFailover: true, trimOldTurns: true, replyInBurmese: false };
    const parsed = JSON.parse(raw) as Partial<StudioSettings>;
    return {
      autoFailover: typeof parsed.autoFailover === 'boolean' ? parsed.autoFailover : true,
      trimOldTurns: typeof parsed.trimOldTurns === 'boolean' ? parsed.trimOldTurns : true,
      replyInBurmese:
        typeof parsed.replyInBurmese === 'boolean' ? parsed.replyInBurmese : false,
    };
  } catch {
    return { autoFailover: true, trimOldTurns: true, replyInBurmese: false };
  }
}

export function saveSettings(settings: StudioSettings): boolean {
  try {
    localStorage.setItem(STORAGE_SETTINGS, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}

export function getDefaultSystemPresets(): SystemPromptPreset[] {
  const now = Date.now();
  return [
    {
      id: 'preset-code-reviewer',
      name: 'Code Reviewer',
      systemPrompt:
        'You are a principal software engineer performing a thorough code review. Identify correctness bugs, edge cases, security risks, and performance bottlenecks first, followed by concise refactored code diffs.',
      preferredModelId: 'recursive/flint-v1.1:free',
      preferredProvider: 'openrouter',
      updatedAt: now,
    },
    {
      id: 'preset-burmese-translator',
      name: 'Burmese Translator',
      systemPrompt:
        'You are a precise bilingual English–Myanmar (Burmese) technical translator. Produce natural, idiomatic Burmese Unicode while preserving code blocks, model IDs, JSON keys, and technical terms accurately.',
      preferredModelId: DEFAULT_GEMINI_MODEL_ID,
      preferredProvider: 'gemini',
      updatedAt: now,
    },
    {
      id: 'preset-concise-assistant',
      name: 'Concise Assistant',
      systemPrompt:
        'Provide direct, high-signal answers with zero filler. Lead with the concrete solution or runnable snippet, then add brief bullet points only if trade-offs matter.',
      preferredModelId: 'openrouter/free',
      preferredProvider: 'openrouter',
      updatedAt: now,
    },
  ];
}

export function sanitizeSystemPresets(
  rawList: unknown[],
  verifiedLiveOpenRouterIds: Set<string> = new Set(),
  enforceZeroCost = false
): SystemPromptPreset[] {
  const clean: SystemPromptPreset[] = [];
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const name = typeof obj.name === 'string' ? obj.name.trim().slice(0, 64) : '';
    const systemPrompt = typeof obj.systemPrompt === 'string' ? obj.systemPrompt : '';
    if (!name) continue;
    let rawModelId =
      typeof obj.preferredModelId === 'string' && obj.preferredModelId.trim()
        ? obj.preferredModelId.trim()
        : undefined;
    let rawProvider: ProviderId | undefined =
      obj.preferredProvider === 'gemini' || obj.preferredProvider === 'openrouter'
        ? obj.preferredProvider
        : rawModelId
          ? inferProviderForModelId(rawModelId)
          : undefined;

    if (rawModelId && rawProvider) {
      const normalized = normalizeStoredModel(rawProvider, rawModelId);
      rawProvider = normalized.provider;
      rawModelId = normalized.modelId;
    }

    if (enforceZeroCost && rawModelId && rawProvider) {
      const check = assertZeroCostAllowed(
        rawProvider,
        rawModelId,
        verifiedLiveOpenRouterIds
      );
      if (!check.allowed) {
        rawModelId = undefined;
        rawProvider = undefined;
      }
    }

    clean.push({
      id: typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : generateId(),
      name,
      systemPrompt,
      preferredModelId: rawModelId,
      preferredProvider: rawProvider,
      updatedAt:
        typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt)
          ? obj.updatedAt
          : Date.now(),
    });
  }
  return clean;
}

export function loadSystemPresets(): SystemPromptPreset[] {
  try {
    const raw = localStorage.getItem(STORAGE_SYSTEM_PRESETS);
    if (!raw) {
      const defaults = getDefaultSystemPresets();
      saveSystemPresets(defaults);
      return defaults;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return getDefaultSystemPresets();
    }
    return sanitizeSystemPresets(parsed);
  } catch {
    return getDefaultSystemPresets();
  }
}

export function saveSystemPresets(presets: SystemPromptPreset[]): boolean {
  try {
    localStorage.setItem(STORAGE_SYSTEM_PRESETS, JSON.stringify(presets));
    return true;
  } catch {
    return false;
  }
}

export function loadLabConfig(): LabConfig {
  const defaults = getDefaultLabConfig();
  try {
    const raw = localStorage.getItem(STORAGE_LAB_CONFIG);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<LabConfig>;
    const outputFormat: OutputFormatMode =
      parsed.outputFormat === 'json_object' ||
      parsed.outputFormat === 'json_schema' ||
      parsed.outputFormat === 'text'
        ? parsed.outputFormat
        : defaults.outputFormat;
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : defaults.enabled,
      outputFormat,
      schemaName:
        typeof parsed.schemaName === 'string' && parsed.schemaName.trim()
          ? parsed.schemaName.trim().slice(0, 64)
          : defaults.schemaName,
      jsonSchemaText:
        typeof parsed.jsonSchemaText === 'string'
          ? parsed.jsonSchemaText
          : defaults.jsonSchemaText,
      toolsEnabled:
        typeof parsed.toolsEnabled === 'boolean'
          ? parsed.toolsEnabled
          : defaults.toolsEnabled,
      toolsJsonText:
        typeof parsed.toolsJsonText === 'string'
          ? parsed.toolsJsonText
          : defaults.toolsJsonText,
    };
  } catch {
    return defaults;
  }
}

export function saveLabConfig(config: LabConfig): boolean {
  try {
    localStorage.setItem(STORAGE_LAB_CONFIG, JSON.stringify(config));
    return true;
  } catch {
    return false;
  }
}

export function loadConversations(keys?: ApiKeys): Conversation[] {
  const createDefault = () => {
    const def = getSafeDefaultModel(keys ?? loadApiKeys());
    return [createNewConversation(def.provider, def.modelId)];
  };

  try {
    const raw = localStorage.getItem(STORAGE_CONVERSATIONS);
    if (!raw) return createDefault();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return createDefault();
    }
    const valid = sanitizeConversations(parsed, new Set());
    return valid.length > 0 ? valid : createDefault();
  } catch {
    return createDefault();
  }
}

export function saveConversations(conversations: Conversation[]): boolean {
  try {
    localStorage.setItem(STORAGE_CONVERSATIONS, JSON.stringify(conversations));
    return true;
  } catch {
    return false;
  }
}

/**
 * Heuristic client-side token estimator (~4 chars per token + framing overhead).
 */
export function estimateTextTokens(text: string): number {
  if (!text) return 0;
  return Math.ceil(text.length / 4);
}

export function estimateMessageTokens(msg: {
  content: string;
  attachments?: ChatAttachment[];
}): number {
  const textTokens = estimateTextTokens(msg.content);
  const imageTokens = (msg.attachments?.length || 0) * 258;
  return textTokens + imageTokens + 6;
}

export function estimateConversationTokens(
  systemPrompt: string,
  messages: ChatMessage[],
  draftPrompt = '',
  draftAttachments: ChatAttachment[] = []
): number {
  let total = systemPrompt.trim() ? estimateTextTokens(systemPrompt) + 8 : 0;
  for (const msg of messages) {
    if (msg.error && !msg.content) continue;
    total += estimateMessageTokens(msg);
  }
  if (draftPrompt.trim() || draftAttachments.length > 0) {
    total += estimateMessageTokens({
      content: draftPrompt,
      attachments: draftAttachments,
    });
  }
  return total;
}

/**
 * Optionally trims oldest turns when approaching context limit, always retaining
 * the system prompt and the latest user message.
 */
export function prepareMessagesWithTrimming(
  systemPrompt: string,
  messages: ChatMessage[],
  contextLength: number,
  trimOldTurns: boolean
): { messagesToSend: ChatMessage[]; trimmedCount: number } {
  const usable = messages.filter((m) => !(m.error && !m.content.trim()));
  if (!trimOldTurns || usable.length <= 1) {
    return { messagesToSend: usable, trimmedCount: 0 };
  }

  // Reserve 20% of context window for completion output
  const budget = Math.max(2048, Math.floor(contextLength * 0.8));
  const systemTokens = systemPrompt.trim() ? estimateTextTokens(systemPrompt) + 8 : 0;

  let running = systemTokens;
  const keptReversed: ChatMessage[] = [];

  for (let i = usable.length - 1; i >= 0; i--) {
    const msg = usable[i];
    const cost = estimateMessageTokens(msg);
    if (keptReversed.length === 0 || running + cost <= budget) {
      keptReversed.push(msg);
      running += cost;
    } else {
      break;
    }
  }

  const kept = keptReversed.reverse();
  // Avoid starting trimmed history with an orphaned assistant or tool turn
  while (
    kept.length > 1 &&
    (kept[0].role === 'assistant' || kept[0].role === 'tool')
  ) {
    kept.shift();
  }

  return {
    messagesToSend: kept,
    trimmedCount: usable.length - kept.length,
  };
}

/**
 * Explicitly strips any unexpected fields and guarantees API keys are never included.
 */
export function exportConversationsJson(conversations: Conversation[]): string {
  const payload = {
    schema: 'freeflow-ai-studio/export/v1',
    exportedAt: new Date().toISOString(),
    conversations: conversations.map((c) => ({
      id: c.id,
      title: c.title,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
      systemPrompt: c.systemPrompt,
      provider: c.provider,
      modelId: c.modelId,
      reasoningEffort: c.reasoningEffort,
      messages: c.messages.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        reasoning: m.reasoning,
        reasoningDurationMs: m.reasoningDurationMs,
        createdAt: m.createdAt,
        modelId: m.modelId,
        provider: m.provider,
        failoverFrom: m.failoverFrom,
        attachments: m.attachments?.map((a) => ({
          id: a.id,
          name: a.name,
          mimeType: a.mimeType,
          dataUrl: a.dataUrl,
          sizeBytes: a.sizeBytes,
        })),
        toolCalls: m.toolCalls,
        toolCallId: m.toolCallId,
        toolName: m.toolName,
        outputFormatUsed: m.outputFormatUsed,
      })),
    })),
  };
  return JSON.stringify(payload, null, 2);
}

export function exportConversationMarkdown(conv: Conversation): string {
  const lines: string[] = [
    `# ${conv.title}`,
    '',
    `- **Provider:** ${conv.provider === 'gemini' ? 'Google Gemini Free Tier' : 'OpenRouter (:free)'}`,
    `- **Model:** \`${conv.modelId}\``,
    `- **Exported:** ${new Date().toISOString()}`,
    '',
  ];

  if (conv.systemPrompt.trim()) {
    lines.push('## System Prompt', '', conv.systemPrompt.trim(), '');
  }

  lines.push('---', '');

  for (const msg of conv.messages) {
    const heading =
      msg.role === 'user'
        ? '### User'
        : msg.role === 'tool'
          ? `### Tool Result (\`${msg.toolName || msg.toolCallId || 'tool'}\`)`
          : `### Assistant${msg.modelId ? ` (\`${msg.modelId}\`)` : ''}`;
    lines.push(heading, '');
    if (msg.reasoning && msg.reasoning.trim()) {
      lines.push(
        '<details>',
        '<summary>Thinking Process</summary>',
        '',
        msg.reasoning.trim(),
        '',
        '</details>',
        ''
      );
    }
    if (msg.toolCalls && msg.toolCalls.length > 0) {
      lines.push('```json', JSON.stringify(msg.toolCalls, null, 2), '```', '');
    }
    lines.push(
      msg.content ||
        (msg.error ? `> Error: ${msg.error.title} — ${msg.error.detail}` : ''),
      ''
    );
  }

  return lines.join('\n');
}

const VALID_IMAGE_DATA_URL = /^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/]+={0,2})$/;
const MAX_RESTORED_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_ATTACHMENTS_PER_MESSAGE = 4;

function sanitizeAttachments(raw: unknown): ChatAttachment[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const clean: ChatAttachment[] = [];
  for (const item of raw) {
    if (clean.length >= MAX_ATTACHMENTS_PER_MESSAGE) break;
    if (
      item &&
      typeof item === 'object' &&
      typeof (item as ChatAttachment).dataUrl === 'string' &&
      VALID_IMAGE_DATA_URL.test((item as ChatAttachment).dataUrl)
    ) {
      const a = item as ChatAttachment;
      const data = a.dataUrl.slice(a.dataUrl.indexOf(',') + 1);
      const decodedBytes =
        Math.floor((data.length * 3) / 4) -
        (data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0);
      if (decodedBytes <= 0 || decodedBytes > MAX_RESTORED_IMAGE_BYTES) continue;
      clean.push({
        id: typeof a.id === 'string' ? a.id : generateId(),
        name: typeof a.name === 'string' ? a.name.slice(0, 120) : 'image',
        mimeType: typeof a.mimeType === 'string' ? a.mimeType : 'image/png',
        dataUrl: a.dataUrl,
        sizeBytes: decodedBytes,
      });
    }
  }
  return clean.length > 0 ? clean : undefined;
}

export function sanitizeConversations(
  rawList: unknown[],
  verifiedLiveOpenRouterIds: Set<string>
): Conversation[] {
  const out: Conversation[] = [];

  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const c = item as Record<string, unknown>;
    const rawProvider: ProviderId =
      c.provider === 'gemini' || c.provider === 'openrouter'
        ? c.provider
        : DEFAULT_PROVIDER;
    const normalized = normalizeStoredModel(
      rawProvider,
      typeof c.modelId === 'string' ? c.modelId.trim() : DEFAULT_MODEL_ID
    );
    const zeroCostCheck = assertZeroCostAllowed(
      normalized.provider,
      normalized.modelId,
      verifiedLiveOpenRouterIds
    );

    const safeProvider = zeroCostCheck.allowed ? normalized.provider : DEFAULT_PROVIDER;
    const safeModelId = zeroCostCheck.allowed ? normalized.modelId : DEFAULT_MODEL_ID;

    const reasoningEffort: ReasoningEffort =
      c.reasoningEffort === 'off' ||
      c.reasoningEffort === 'low' ||
      c.reasoningEffort === 'medium' ||
      c.reasoningEffort === 'high'
        ? c.reasoningEffort
        : 'low';

    const rawMessages = Array.isArray(c.messages) ? c.messages : [];
    const messages: ChatMessage[] = [];
    for (const mItem of rawMessages) {
      if (!mItem || typeof mItem !== 'object') continue;
      const m = mItem as Record<string, unknown>;
      if (m.role !== 'user' && m.role !== 'assistant' && m.role !== 'tool') {
        continue;
      }
      const rawToolCalls = Array.isArray(m.toolCalls) ? m.toolCalls : undefined;
      const toolCalls: ToolCallItem[] | undefined = rawToolCalls
        ? rawToolCalls
            .filter(
              (tc): tc is ToolCallItem =>
                Boolean(tc) &&
                typeof tc === 'object' &&
                typeof (tc as ToolCallItem).id === 'string' &&
                Boolean((tc as ToolCallItem).function) &&
                typeof (tc as ToolCallItem).function.name === 'string'
            )
            .map((tc) => ({
              id: tc.id,
              type: 'function',
              function: {
                name: tc.function.name,
                arguments:
                  typeof tc.function.arguments === 'string'
                    ? tc.function.arguments
                    : JSON.stringify(tc.function.arguments ?? {}),
              },
            }))
        : undefined;

      const outputFormatUsed: OutputFormatMode | undefined =
        m.outputFormatUsed === 'text' ||
        m.outputFormatUsed === 'json_object' ||
        m.outputFormatUsed === 'json_schema'
          ? m.outputFormatUsed
          : undefined;

      messages.push({
        id: typeof m.id === 'string' && m.id ? m.id : generateId(),
        role: m.role,
        content: typeof m.content === 'string' ? m.content : '',
        reasoning: typeof m.reasoning === 'string' ? m.reasoning : undefined,
        reasoningDurationMs:
          typeof m.reasoningDurationMs === 'number' ? m.reasoningDurationMs : undefined,
        createdAt: typeof m.createdAt === 'number' ? m.createdAt : Date.now(),
        modelId: typeof m.modelId === 'string' ? m.modelId : undefined,
        provider:
          m.provider === 'gemini' || m.provider === 'openrouter' ? m.provider : undefined,
        failoverFrom: typeof m.failoverFrom === 'string' ? m.failoverFrom : undefined,
        attachments: sanitizeAttachments(m.attachments),
        toolCalls: toolCalls && toolCalls.length > 0 ? toolCalls : undefined,
        toolCallId: typeof m.toolCallId === 'string' ? m.toolCallId : undefined,
        toolName: typeof m.toolName === 'string' ? m.toolName : undefined,
        outputFormatUsed,
      });
    }

    out.push({
      id: typeof c.id === 'string' && c.id ? c.id : generateId(),
      title:
        typeof c.title === 'string' && c.title.trim()
          ? c.title.trim().slice(0, 100)
          : 'Imported Session',
      createdAt: typeof c.createdAt === 'number' ? c.createdAt : Date.now(),
      updatedAt: typeof c.updatedAt === 'number' ? c.updatedAt : Date.now(),
      systemPrompt:
        typeof c.systemPrompt === 'string' ? c.systemPrompt : DEFAULT_SYSTEM_PROMPT,
      provider: safeProvider,
      modelId: safeModelId,
      reasoningEffort,
      messages,
    });
  }

  return out;
}

export function parseImportedConversationsJson(
  rawText: string,
  verifiedLiveOpenRouterIds: Set<string>
): { conversations: Conversation[]; error?: string } {
  try {
    const parsed = JSON.parse(rawText) as unknown;
    let rawList: unknown[] = [];

    if (Array.isArray(parsed)) {
      rawList = parsed;
    } else if (
      parsed &&
      typeof parsed === 'object' &&
      Array.isArray((parsed as { conversations?: unknown }).conversations)
    ) {
      rawList = (parsed as { conversations: unknown[] }).conversations;
    } else {
      return {
        conversations: [],
        error: 'Invalid JSON format. Expected a FreeFlow export object or conversations array.',
      };
    }

    const sanitized = sanitizeConversations(rawList, verifiedLiveOpenRouterIds);
    if (sanitized.length === 0) {
      return {
        conversations: [],
        error: 'No valid conversations were found in the imported file.',
      };
    }
    return { conversations: sanitized };
  } catch {
    return {
      conversations: [],
      error: 'Failed to parse JSON file. Please verify the file is valid JSON.',
    };
  }
}

export function triggerFileDownload(
  filename: string,
  content: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
