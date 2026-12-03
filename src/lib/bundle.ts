import type {
  BundleImportMode,
  BundleSectionSelection,
  Conversation,
  SystemPromptPreset,
} from '../types/studio';
import {
  parseToolsDefinition,
  type OpenAIToolDefinition,
} from './labUtils';
import {
  createNewConversation,
  sanitizeConversations,
  sanitizeSystemPresets,
} from './storage';

export const BUNDLE_VERSION = 1;
export const BUNDLE_SCHEMA_ID = 'freeflow-ai-studio/bundle/v1';
export const MAX_BUNDLE_FILE_BYTES = 25 * 1024 * 1024;
const MAX_BUNDLE_IMAGES = 100;

export interface PortableStudioBundle {
  version: 1;
  schema: typeof BUNDLE_SCHEMA_ID;
  exportedAt: string;
  presets?: SystemPromptPreset[];
  customTools?: OpenAIToolDefinition[];
  conversations?: Conversation[];
}

export interface ParsedBundlePreview {
  version: string;
  exportedAt: string | null;
  isLegacyChatExport: boolean;
  hasPresetsField: boolean;
  hasToolsField: boolean;
  hasConversationsField: boolean;
  presets: SystemPromptPreset[];
  customTools: OpenAIToolDefinition[];
  conversations: Conversation[];
  totalMessages: number;
  totalImages: number;
  strippedSecretCount: number;
}

export interface BundleParseResult {
  ok: boolean;
  preview?: ParsedBundlePreview;
  error?: string;
}

export interface ExportBundleResult {
  json: string;
  filename: string;
  counts: {
    presets: number;
    customTools: number;
    conversations: number;
    images: number;
  };
}

const SECRET_KEY_PATTERN =
  /^(openrouter_?api_?key|gemini_?api_?key|api_?keys?|auth_?token|access_?token|refresh_?token|bearer_?token|authorization|secret|secrets|client_?secret|private_?key|password|credentials?|freeflow_api_keys_v1)$/i;

const SECRET_VALUE_PATTERN = /^(sk-or-v1-[A-Za-z0-9_-]{16,}|AIza[0-9A-Za-z_-]{20,})$/;

/**
 * Recursively strips any accidental API key / credential fields from parsed JSON.
 * Never logs or exposes removed secret values.
 */
function stripAccidentalSecrets(
  node: unknown,
  counter: { stripped: number },
  depth = 0
): unknown {
  if (depth > 25 || node === null || typeof node !== 'object') {
    return node;
  }

  if (Array.isArray(node)) {
    return node.map((item) => stripAccidentalSecrets(item, counter, depth + 1));
  }

  const record = node as Record<string, unknown>;
  const cleaned: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(record)) {
    if (SECRET_KEY_PATTERN.test(key)) {
      counter.stripped += 1;
      continue;
    }

    // Catch raw API keys accidentally placed under root-level provider names (e.g. { openrouter: "sk-or-v1-..." })
    if (
      depth <= 1 &&
      typeof value === 'string' &&
      SECRET_VALUE_PATTERN.test(value.trim())
    ) {
      counter.stripped += 1;
      continue;
    }

    cleaned[key] = stripAccidentalSecrets(value, counter, depth + 1);
  }

  return cleaned;
}

export function countConversationMedia(conversations: Conversation[]): {
  totalMessages: number;
  totalImages: number;
} {
  let totalMessages = 0;
  let totalImages = 0;
  for (const conv of conversations) {
    totalMessages += conv.messages.length;
    for (const msg of conv.messages) {
      if (msg.attachments && msg.attachments.length > 0) {
        totalImages += msg.attachments.length;
      }
    }
  }
  return { totalMessages, totalImages };
}

export function extractValidToolsFromJson(
  toolsJsonText: string
): OpenAIToolDefinition[] {
  const parsed = parseToolsDefinition(toolsJsonText);
  return parsed.ok && parsed.tools ? parsed.tools : [];
}

/**
 * Builds a strictly allowlisted portable JSON backup bundle.
 * Guaranteed to never include OPENROUTER_API_KEY, GEMINI_API_KEY, or any credentials.
 */
export function buildPortableBundleJson(params: {
  selection: BundleSectionSelection;
  presets: SystemPromptPreset[];
  toolsJsonText: string;
  conversations: Conversation[];
}): ExportBundleResult {
  const { selection, presets, toolsJsonText, conversations } = params;
  const exportedAt = new Date().toISOString();
  const dateStamp = exportedAt.slice(0, 10);

  const bundle: PortableStudioBundle = {
    version: BUNDLE_VERSION,
    schema: BUNDLE_SCHEMA_ID,
    exportedAt,
  };

  let exportedPresetsCount = 0;
  let exportedToolsCount = 0;
  let exportedConversationsCount = 0;
  let exportedImagesCount = 0;

  if (selection.presets) {
    bundle.presets = presets.map((p) => ({
      id: p.id,
      name: p.name,
      systemPrompt: p.systemPrompt,
      preferredModelId: p.preferredModelId,
      preferredProvider: p.preferredProvider,
      updatedAt: p.updatedAt,
    }));
    exportedPresetsCount = bundle.presets.length;
  }

  if (selection.customTools) {
    const cleanTools = extractValidToolsFromJson(toolsJsonText);
    bundle.customTools = cleanTools.map((tool) => ({
      type: 'function',
      function: {
        name: tool.function.name,
        description: tool.function.description,
        parameters: tool.function.parameters,
      },
    }));
    exportedToolsCount = bundle.customTools.length;
  }

  if (selection.conversations) {
    bundle.conversations = conversations.map((c) => ({
      id: c.id,
      title: c.title,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
      systemPrompt: c.systemPrompt,
      provider: c.provider,
      modelId: c.modelId,
      reasoningEffort: c.reasoningEffort,
      messages: c.messages.map((m) => {
        const cleanAttachments = m.attachments?.map((a) => ({
          id: a.id,
          name: a.name,
          mimeType: a.mimeType,
          dataUrl: a.dataUrl,
          sizeBytes: a.sizeBytes,
        }));
        if (cleanAttachments) {
          exportedImagesCount += cleanAttachments.length;
        }
        return {
          id: m.id,
          role: m.role,
          content: m.content,
          reasoning: m.reasoning,
          reasoningDurationMs: m.reasoningDurationMs,
          createdAt: m.createdAt,
          modelId: m.modelId,
          provider: m.provider,
          failoverFrom: m.failoverFrom,
          attachments: cleanAttachments,
          toolCalls: m.toolCalls?.map((tc) => ({
            id: tc.id,
            type: 'function' as const,
            function: {
              name: tc.function.name,
              arguments: tc.function.arguments,
            },
          })),
          toolCallId: m.toolCallId,
          toolName: m.toolName,
          outputFormatUsed: m.outputFormatUsed,
        };
      }),
    }));
    exportedConversationsCount = bundle.conversations.length;
  }

  return {
    json: JSON.stringify(bundle, null, 2),
    filename: `freeflow-studio-backup-${dateStamp}.json`,
    counts: {
      presets: exportedPresetsCount,
      customTools: exportedToolsCount,
      conversations: exportedConversationsCount,
      images: exportedImagesCount,
    },
  };
}

function isSupportedBundleVersion(rawVersion: unknown): boolean {
  return (
    rawVersion === 1 ||
    rawVersion === '1' ||
    rawVersion === '1.0' ||
    rawVersion === 'v1'
  );
}

/**
 * Validates and sanitizes an uploaded portable bundle JSON file without mutating app state.
 */
export function parseAndValidateBundleJson(
  rawText: string,
  verifiedLiveOpenRouterIds: Set<string>
): BundleParseResult {
  if (!rawText || !rawText.trim()) {
    return {
      ok: false,
      error: 'The selected file is empty. Choose a valid FreeFlow JSON bundle.',
    };
  }
  if (rawText.length > MAX_BUNDLE_FILE_BYTES) {
    return {
      ok: false,
      error: 'The selected backup exceeds the 25 MiB import limit.',
    };
  }

  let parsedRaw: unknown;
  try {
    parsedRaw = JSON.parse(rawText) as unknown;
  } catch {
    return {
      ok: false,
      error: 'Invalid JSON syntax. Please select a valid .json backup file.',
    };
  }

  if (!parsedRaw || typeof parsedRaw !== 'object' || Array.isArray(parsedRaw)) {
    return {
      ok: false,
      error:
        'Unexpected JSON root structure. Expected a FreeFlow bundle object containing version, presets, customTools, or conversations.',
    };
  }

  const secretCounter = { stripped: 0 };
  const sanitizedRoot = stripAccidentalSecrets(parsedRaw, secretCounter) as Record<
    string,
    unknown
  >;

  const hasVersion = 'version' in sanitizedRoot;
  const isLegacyChatExport =
    !hasVersion &&
    sanitizedRoot.schema === 'freeflow-ai-studio/export/v1' &&
    Array.isArray(sanitizedRoot.conversations);

  if (hasVersion && !isSupportedBundleVersion(sanitizedRoot.version)) {
    return {
      ok: false,
      error: `Unsupported bundle version "${String(sanitizedRoot.version)}". This version of FreeFlow AI Studio supports bundle v1.`,
    };
  }

  const hasPresetsField = 'presets' in sanitizedRoot;
  const hasToolsField = 'customTools' in sanitizedRoot;
  const hasConversationsField = 'conversations' in sanitizedRoot;

  if (!hasPresetsField && !hasToolsField && !hasConversationsField) {
    return {
      ok: false,
      error:
        'Unrecognized bundle structure. Missing expected fields (presets, customTools, or conversations).',
    };
  }

  // Validate section types before importing
  if (hasPresetsField && !Array.isArray(sanitizedRoot.presets)) {
    return {
      ok: false,
      error: 'Invalid "presets" field: expected an array of system prompt presets.',
    };
  }
  if (hasToolsField && !Array.isArray(sanitizedRoot.customTools)) {
    return {
      ok: false,
      error: 'Invalid "customTools" field: expected an array of tool definitions.',
    };
  }
  if (hasConversationsField && !Array.isArray(sanitizedRoot.conversations)) {
    return {
      ok: false,
      error: 'Invalid "conversations" field: expected an array of conversations.',
    };
  }

  const presets: SystemPromptPreset[] = hasPresetsField
    ? sanitizeSystemPresets(
        sanitizedRoot.presets as unknown[],
        verifiedLiveOpenRouterIds,
        true
      )
    : [];

  let customTools: OpenAIToolDefinition[] = [];
  if (hasToolsField) {
    const toolsCheck = parseToolsDefinition(
      JSON.stringify(sanitizedRoot.customTools)
    );
    if (!toolsCheck.ok || !toolsCheck.tools) {
      return {
        ok: false,
        error: `Invalid "customTools" definition: ${toolsCheck.error || 'malformed function tool entry.'}`,
      };
    }
    customTools = toolsCheck.tools;
  }

  const conversations: Conversation[] = hasConversationsField
    ? sanitizeConversations(
        sanitizedRoot.conversations as unknown[],
        verifiedLiveOpenRouterIds
      )
    : [];

  const { totalMessages, totalImages } = countConversationMedia(conversations);
  if (totalImages > MAX_BUNDLE_IMAGES) {
    return {
      ok: false,
      error: `The backup contains more than ${MAX_BUNDLE_IMAGES} images; reduce the image count and try again.`,
    };
  }
  const encodedImageChars = conversations.reduce(
    (total, conversation) =>
      total + conversation.messages.reduce(
        (messageTotal, message) =>
          messageTotal + (message.attachments ?? []).reduce(
            (attachmentTotal, attachment) => attachmentTotal + attachment.dataUrl.length,
            0
          ),
        0
      ),
    0
  );
  if (encodedImageChars > MAX_BUNDLE_FILE_BYTES) {
    return {
      ok: false,
      error: 'The image payload exceeds the 25 MiB import budget.',
    };
  }

  const exportedAt =
    typeof sanitizedRoot.exportedAt === 'string' && sanitizedRoot.exportedAt.trim()
      ? sanitizedRoot.exportedAt.trim()
      : null;

  return {
    ok: true,
    preview: {
      version: hasVersion ? String(sanitizedRoot.version) : isLegacyChatExport ? '1 (legacy chats)' : '1',
      exportedAt,
      isLegacyChatExport,
      hasPresetsField,
      hasToolsField,
      hasConversationsField,
      presets,
      customTools,
      conversations,
      totalMessages,
      totalImages,
      strippedSecretCount: secretCounter.stripped,
    },
  };
}

export function mergeSystemPresets(
  existing: SystemPromptPreset[],
  incoming: SystemPromptPreset[],
  mode: BundleImportMode
): SystemPromptPreset[] {
  if (mode === 'replace') {
    return incoming;
  }

  const result = existing.map((p) => ({ ...p }));
  for (const inc of incoming) {
    const normName = inc.name.trim().toLowerCase();
    const matchIdx = result.findIndex(
      (p) => p.id === inc.id || p.name.trim().toLowerCase() === normName
    );
    if (matchIdx >= 0) {
      result[matchIdx] = {
        ...inc,
        id: result[matchIdx].id,
      };
    } else {
      result.unshift(inc);
    }
  }
  return result;
}

export function mergeCustomToolsJson(
  currentToolsJsonText: string,
  incomingTools: OpenAIToolDefinition[],
  mode: BundleImportMode
): { toolsJsonText: string; totalCount: number } {
  if (mode === 'replace') {
    return {
      toolsJsonText: JSON.stringify(incomingTools, null, 2),
      totalCount: incomingTools.length,
    };
  }

  const existing = extractValidToolsFromJson(currentToolsJsonText);
  const merged = existing.map((t) => ({
    type: 'function' as const,
    function: { ...t.function },
  }));

  for (const inc of incomingTools) {
    const normName = inc.function.name.trim().toLowerCase();
    const matchIdx = merged.findIndex(
      (t) => t.function.name.trim().toLowerCase() === normName
    );
    if (matchIdx >= 0) {
      merged[matchIdx] = {
        type: 'function',
        function: {
          name: inc.function.name,
          description: inc.function.description,
          parameters: inc.function.parameters,
        },
      };
    } else {
      merged.push({
        type: 'function',
        function: {
          name: inc.function.name,
          description: inc.function.description,
          parameters: inc.function.parameters,
        },
      });
    }
  }

  return {
    toolsJsonText: JSON.stringify(merged, null, 2),
    totalCount: merged.length,
  };
}

export function mergeConversations(
  existing: Conversation[],
  incoming: Conversation[],
  mode: BundleImportMode
): Conversation[] {
  if (mode === 'replace') {
    return incoming.length > 0 ? incoming : [createNewConversation()];
  }

  const byId = new Map<string, Conversation>();
  for (const conv of existing) {
    byId.set(conv.id, conv);
  }

  for (const inc of incoming) {
    const current = byId.get(inc.id);
    if (!current) {
      byId.set(inc.id, inc);
    } else {
      // Update matched ID with imported conversation if it has more messages or newer timestamp
      if (
        inc.updatedAt >= current.updatedAt ||
        inc.messages.length > current.messages.length
      ) {
        byId.set(inc.id, inc);
      }
    }
  }

  const combined = Array.from(byId.values()).sort(
    (a, b) => b.updatedAt - a.updatedAt
  );
  return combined.length > 0 ? combined : [createNewConversation()];
}
