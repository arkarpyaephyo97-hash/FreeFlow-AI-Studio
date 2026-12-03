export type ProviderId = 'openrouter' | 'gemini';

export type ReasoningEffort = 'off' | 'low' | 'medium' | 'high';

export type PrivacyTier = 'zdr' | 'no-training' | 'free-logging';

export type PresetCategory = 'coding' | 'vision' | 'gemini';

export interface FreeModel {
  id: string;
  name: string;
  provider: ProviderId;
  contextLength: number;
  supportsVision: boolean;
  supportsReasoning: boolean;
  privacyTier: PrivacyTier;
  privacyLabel: string;
  presetCategory?: PresetCategory;
  description?: string;
  isLiveVerified?: boolean;
}

export interface ChatAttachment {
  id: string;
  name: string;
  mimeType: string;
  dataUrl: string;
  sizeBytes?: number;
}

export interface SystemPromptPreset {
  id: string;
  name: string;
  systemPrompt: string;
  preferredModelId?: string;
  preferredProvider?: ProviderId;
  updatedAt: number;
}

export type OutputFormatMode = 'text' | 'json_object' | 'json_schema';

export interface ToolCallItem {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

export interface LabConfig {
  enabled: boolean;
  outputFormat: OutputFormatMode;
  schemaName: string;
  jsonSchemaText: string;
  toolsEnabled: boolean;
  toolsJsonText: string;
}

export interface MessageErrorInfo {
  status?: number;
  title: string;
  detail: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'tool';
  content: string;
  reasoning?: string;
  reasoningDurationMs?: number;
  createdAt: number;
  modelId?: string;
  provider?: ProviderId;
  failoverFrom?: string;
  attachments?: ChatAttachment[];
  toolCalls?: ToolCallItem[];
  toolCallId?: string;
  toolName?: string;
  outputFormatUsed?: OutputFormatMode;
  error?: MessageErrorInfo;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  systemPrompt: string;
  provider: ProviderId;
  modelId: string;
  reasoningEffort: ReasoningEffort;
  messages: ChatMessage[];
}

export interface ApiKeys {
  openrouter: string;
  gemini: string;
}

export interface StudioSettings {
  autoFailover: boolean;
  trimOldTurns: boolean;
  replyInBurmese: boolean;
}

export interface OpenRouterQuota {
  checkedAt: number;
  freeDailyUsed: number | null;
  freeDailyLimit: number | null;
  freeDailyRemaining: number | null;
  isFreeTier: boolean | null;
  label: string | null;
  rateLimitRequests: number | null;
  rateLimitInterval: string | null;
  usageDailyUsd: number | null;
  limitRemainingUsd: number | null;
}

export interface ToastNotification {
  id: string;
  type: 'info' | 'warning' | 'success' | 'error';
  title: string;
  message: string;
}

export interface BundleSectionSelection {
  presets: boolean;
  customTools: boolean;
  conversations: boolean;
}

export type BundleImportMode = 'merge' | 'replace';
