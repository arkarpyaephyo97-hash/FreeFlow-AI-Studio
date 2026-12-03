import type { ApiKeys, FreeModel, PrivacyTier, ProviderId } from '../types/studio';

export const PRIVACY_LABELS: Record<PrivacyTier, string> = {
  zdr: 'Zero Data Retention (ZDR) / No Training',
  'no-training': 'Prompts may be retained, but not used for training',
  'free-logging': 'Free Tier — Provider may log prompts for model improvement',
};

const ZDR_OPENROUTER_PREFIXES = [
  'perplexity/',
  'baseten/',
  'google-vertex/',
  'vertex/',
];

const NO_TRAINING_OPENROUTER_PREFIXES = [
  'recursive/',
  'baidu/',
  'ant-digital/',
  'antdigital/',
  'antgroup/',
  'ant/',
  'fishaudio/',
  'fish-audio/',
];

export function classifyPrivacy(
  provider: ProviderId,
  modelId: string,
  options?: { isVertex?: boolean }
): {
  privacyTier: PrivacyTier;
  privacyLabel: string;
} {
  if (provider === 'gemini') {
    const privacyTier: PrivacyTier = options?.isVertex ? 'zdr' : 'free-logging';
    return {
      privacyTier,
      privacyLabel: PRIVACY_LABELS[privacyTier],
    };
  }

  const normalized = modelId.toLowerCase();
  let privacyTier: PrivacyTier = 'free-logging';

  if (ZDR_OPENROUTER_PREFIXES.some((prefix) => normalized.startsWith(prefix))) {
    privacyTier = 'zdr';
  } else if (
    NO_TRAINING_OPENROUTER_PREFIXES.some((prefix) =>
      normalized.startsWith(prefix)
    )
  ) {
    privacyTier = 'no-training';
  }

  return {
    privacyTier,
    privacyLabel: PRIVACY_LABELS[privacyTier],
  };
}

export const DEFAULT_GEMINI_MODEL_ID = 'gemini-4-hydrogen';
export const MIGRATED_RETIRED_GEMINI_MODEL_ID = 'gemini-3.8-flash';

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

/**
 * Strictly allows only current Free-Tier-eligible Gemini & Gemma 4 chat models,
 * excluding retired 2.5/2.0 slugs, paid-only models, and non-chat endpoints.
 */
export function isFreeEligibleGeminiModel(modelId: string): boolean {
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

export const GEMINI_FREE_WHITELIST_MODELS: FreeModel[] = [
  {
    id: 'gemini-4-hydrogen',
    name: 'Gemini 4 Hydrogen',
    provider: 'gemini',
    contextLength: 1048576,
    supportsVision: true,
    supportsReasoning: true,
    privacyTier: 'free-logging',
    privacyLabel: PRIVACY_LABELS['free-logging'],
    presetCategory: 'gemini',
    description: 'Primary fast multimodal model on Google Gemini API Free Tier.',
  },
  {
    id: 'gemini-3.8-flash',
    name: 'Gemini 3.8 Flash',
    provider: 'gemini',
    contextLength: 1048576,
    supportsVision: true,
    supportsReasoning: true,
    privacyTier: 'free-logging',
    privacyLabel: PRIVACY_LABELS['free-logging'],
    presetCategory: 'gemini',
    description: 'High-speed multimodal reasoning Flash model on Gemini Free Tier.',
  },
  {
    id: 'gemini-3.5-flash-lite',
    name: 'Gemini 3.5 Flash-Lite',
    provider: 'gemini',
    contextLength: 1048576,
    supportsVision: true,
    supportsReasoning: true,
    privacyTier: 'free-logging',
    privacyLabel: PRIVACY_LABELS['free-logging'],
    presetCategory: 'gemini',
    description: 'High-throughput lightweight multimodal model on Gemini Free Tier.',
  },
  {
    id: 'gemini-3.6-flash',
    name: 'Gemini 3.6 Flash',
    provider: 'gemini',
    contextLength: 1048576,
    supportsVision: true,
    supportsReasoning: true,
    privacyTier: 'free-logging',
    privacyLabel: PRIVACY_LABELS['free-logging'],
    presetCategory: 'gemini',
    description: 'Balanced multimodal Flash model on Gemini Free Tier.',
  },
  {
    id: 'gemini-3.1-flash-lite',
    name: 'Gemini 3.1 Flash-Lite',
    provider: 'gemini',
    contextLength: 1048576,
    supportsVision: true,
    supportsReasoning: true,
    privacyTier: 'free-logging',
    privacyLabel: PRIVACY_LABELS['free-logging'],
    presetCategory: 'gemini',
    description: 'Lightweight low-latency Flash-Lite model on Gemini Free Tier.',
  },
  {
    id: 'gemini-decision-1',
    name: 'Gemini Decision 1',
    provider: 'gemini',
    contextLength: 1048576,
    supportsVision: true,
    supportsReasoning: true,
    privacyTier: 'free-logging',
    privacyLabel: PRIVACY_LABELS['free-logging'],
    presetCategory: 'gemini',
    description: 'Structured classification and decision model on Gemini Free Tier.',
  },
  {
    id: 'gemma-4-31b-it',
    name: 'Gemma 4 31B IT',
    provider: 'gemini',
    contextLength: 131072,
    supportsVision: true,
    supportsReasoning: true,
    privacyTier: 'free-logging',
    privacyLabel: PRIVACY_LABELS['free-logging'],
    presetCategory: 'gemini',
    description: 'Multimodal open-weights Gemma 4 31B instruction-tuned via Gemini API.',
  },
];

export const VERTEX_EXPRESS_PUBLISHER_MODELS: FreeModel[] = [
  {
    id: 'gemini-4-hydrogen',
    name: 'Gemini 4 Hydrogen',
    provider: 'gemini',
    contextLength: 1048576,
    supportsVision: true,
    supportsReasoning: true,
    privacyTier: 'zdr',
    privacyLabel: PRIVACY_LABELS.zdr,
    presetCategory: 'gemini',
    description: 'Primary multimodal model via Google Vertex AI Express.',
    isLiveVerified: true,
  },
  {
    id: 'gemini-3.8-flash',
    name: 'Gemini 3.8 Flash',
    provider: 'gemini',
    contextLength: 1048576,
    supportsVision: true,
    supportsReasoning: true,
    privacyTier: 'zdr',
    privacyLabel: PRIVACY_LABELS.zdr,
    presetCategory: 'gemini',
    description: 'Fast multimodal reasoning model via Google Vertex AI Express.',
    isLiveVerified: true,
  },
  {
    id: 'gemini-3.5-flash-lite',
    name: 'Gemini 3.5 Flash-Lite',
    provider: 'gemini',
    contextLength: 1048576,
    supportsVision: true,
    supportsReasoning: true,
    privacyTier: 'zdr',
    privacyLabel: PRIVACY_LABELS.zdr,
    presetCategory: 'gemini',
    description: 'High-throughput lightweight multimodal model via Vertex AI Express.',
    isLiveVerified: true,
  },
];

export const GEMINI_FREE_WHITELIST_IDS = new Set([
  ...GEMINI_FREE_WHITELIST_MODELS.map((m) => m.id),
  ...VERTEX_EXPRESS_PUBLISHER_MODELS.map((m) => m.id),
]);

/**
 * Picks the best verified live Gemini Free Tier model from /v1beta/models,
 * falling back to gemini-4-hydrogen.
 */
export function pickPreferredGeminiModel(liveGeminiModels: FreeModel[]): string {
  if (liveGeminiModels.length === 0) {
    return DEFAULT_GEMINI_MODEL_ID;
  }
  const preferredOrder = [
    'gemini-4-hydrogen',
    'gemini-3.8-flash',
    'gemini-3.5-flash-lite',
    'gemini-3.6-flash',
    'gemini-3.1-flash-lite',
    'gemini-decision-1',
    'gemma-4-31b-it',
  ];
  for (const id of preferredOrder) {
    if (liveGeminiModels.some((m) => m.id === id)) {
      return id;
    }
  }
  const anyFlash = liveGeminiModels.find((m) =>
    m.id.toLowerCase().includes('flash')
  );
  return anyFlash?.id ?? liveGeminiModels[0].id;
}

export const OPENROUTER_PRESET_MODELS: FreeModel[] = [
  {
    id: 'recursive/flint-v1.1:free',
    name: 'Flint v1.1 (Free)',
    provider: 'openrouter',
    contextLength: 131072,
    supportsVision: false,
    supportsReasoning: true,
    ...classifyPrivacy('openrouter', 'recursive/flint-v1.1:free'),
    presetCategory: 'coding',
    description: 'Coding and agentic reasoning specialist (no training policy).',
  },
  {
    id: 'nvidia/nemotron-3-ultra:free',
    name: 'Nemotron 3 Ultra (Free)',
    provider: 'openrouter',
    contextLength: 131072,
    supportsVision: false,
    supportsReasoning: true,
    ...classifyPrivacy('openrouter', 'nvidia/nemotron-3-ultra:free'),
    presetCategory: 'coding',
    description: 'High-capacity NVIDIA coding and reasoning model on :free tier.',
  },
  {
    id: 'baidu/ernie-5.5-flash-preview:free',
    name: 'ERNIE 5.5 Flash Preview (Free)',
    provider: 'openrouter',
    contextLength: 128000,
    supportsVision: false,
    supportsReasoning: true,
    ...classifyPrivacy('openrouter', 'baidu/ernie-5.5-flash-preview:free'),
    presetCategory: 'coding',
    description: 'Fast agentic coding and multilingual reasoning preview.',
  },
  {
    id: 'openrouter/free',
    name: 'OpenRouter Auto Free Router',
    provider: 'openrouter',
    contextLength: 128000,
    supportsVision: false,
    supportsReasoning: true,
    ...classifyPrivacy('openrouter', 'openrouter/free'),
    presetCategory: 'coding',
    description: 'Automatically routes across available zero-cost OpenRouter models.',
  },
  {
    id: 'nvidia/nemotron-3.5-super-vl:free',
    name: 'Nemotron 3.5 Super VL (Free)',
    provider: 'openrouter',
    contextLength: 131072,
    supportsVision: true,
    supportsReasoning: true,
    ...classifyPrivacy('openrouter', 'nvidia/nemotron-3.5-super-vl:free'),
    presetCategory: 'vision',
    description: 'Multimodal vision-language model on OpenRouter :free tier.',
  },
  {
    id: 'google/gemma-4-31b-it:free',
    name: 'Gemma 4 31B IT (Free)',
    provider: 'openrouter',
    contextLength: 131072,
    supportsVision: true,
    supportsReasoning: true,
    ...classifyPrivacy('openrouter', 'google/gemma-4-31b-it:free'),
    presetCategory: 'vision',
    description: 'Multimodal open-weights Gemma 4 31B served via OpenRouter :free.',
  },
];

export const ALL_PRESET_MODELS: FreeModel[] = [
  ...OPENROUTER_PRESET_MODELS,
  ...GEMINI_FREE_WHITELIST_MODELS,
];

export const DEFAULT_PROVIDER: ProviderId = 'openrouter';
export const DEFAULT_MODEL_ID = 'recursive/flint-v1.1:free';

const NON_CHAT_MODEL_PATTERNS = [
  'transcribe',
  'tts',
  'whisper',
  'speech-to-text',
];

/**
 * Identifies non-chat audio/transcription/TTS model slugs that fail on /chat/completions.
 */
export function isNonChatModelId(modelId: string): boolean {
  const lower = modelId.trim().toLowerCase();
  if (!lower) return false;
  return NON_CHAT_MODEL_PATTERNS.some((pattern) => lower.includes(pattern));
}

/**
 * Picks a safe default chat model: gemini-4-hydrogen when only a Gemini key is configured,
 * otherwise recursive/flint-v1.1:free.
 */
export function getSafeDefaultModel(
  keys?: ApiKeys,
  hasBuiltInGeminiKey = false
): {
  provider: ProviderId;
  modelId: string;
} {
  const hasOpenRouter = Boolean(keys?.openrouter?.trim());
  const hasGemini = Boolean(keys?.gemini?.trim()) || hasBuiltInGeminiKey;
  if (!hasOpenRouter && hasGemini) {
    return { provider: 'gemini', modelId: DEFAULT_GEMINI_MODEL_ID };
  }
  return { provider: DEFAULT_PROVIDER, modelId: DEFAULT_MODEL_ID };
}

export interface ZeroCostCheckResult {
  allowed: boolean;
  reason?: string;
}

/**
 * Strict Zero-Cost Lock: prevents any paid model or non-chat audio/TTS endpoint from being triggered.
 */
export function assertZeroCostAllowed(
  provider: ProviderId,
  modelId: string,
  verifiedLiveOpenRouterIds: Set<string>,
  verifiedLiveGeminiIds?: Set<string>
): ZeroCostCheckResult {
  const trimmed = modelId.trim();
  if (!trimmed) {
    return { allowed: false, reason: 'No model selected.' };
  }

  if (isNonChatModelId(trimmed)) {
    return {
      allowed: false,
      reason: `"${trimmed}" is an audio/transcription/TTS model and does not support text chat completions.`,
    };
  }

  if (provider === 'gemini') {
    const isLiveVerifiedGemini = verifiedLiveGeminiIds?.has(trimmed) ?? false;
    const isFallbackWhitelist = GEMINI_FREE_WHITELIST_IDS.has(trimmed);
    const isEligibleFree = isFreeEligibleGeminiModel(trimmed);

    if (!isEligibleFree || (!isLiveVerifiedGemini && !isFallbackWhitelist && !isEligibleFree)) {
      return {
        allowed: false,
        reason: `Zero-Cost Lock blocked "${trimmed}": not a Free-Tier-eligible Google Gemini/Gemma chat model.`,
      };
    }
    return { allowed: true };
  }

  if (provider === 'openrouter') {
    const isPresetFree = OPENROUTER_PRESET_MODELS.some((m) => m.id === trimmed);
    const isFreeSuffix = trimmed.endsWith(':free') || trimmed === 'openrouter/free';
    const isVerifiedFree = verifiedLiveOpenRouterIds.has(trimmed);

    if (!isFreeSuffix && !isVerifiedFree && !isPresetFree) {
      return {
        allowed: false,
        reason: `Zero-Cost Lock blocked "${trimmed}": only verified $0.00 OpenRouter :free models are permitted.`,
      };
    }
    return { allowed: true };
  }

  return { allowed: false, reason: `Unsupported provider "${provider}".` };
}

export function findModelMetadata(
  provider: ProviderId,
  modelId: string,
  liveOpenRouterModels: FreeModel[],
  liveGeminiModels: FreeModel[] = []
): FreeModel {
  if (provider === 'gemini') {
    const liveMatch = liveGeminiModels.find((m) => m.id === modelId);
    if (liveMatch) return liveMatch;
    const found =
      GEMINI_FREE_WHITELIST_MODELS.find((m) => m.id === modelId) ??
      VERTEX_EXPRESS_PUBLISHER_MODELS.find((m) => m.id === modelId);
    if (found) return found;
  } else {
    const liveMatch = liveOpenRouterModels.find((m) => m.id === modelId);
    const presetMatch = OPENROUTER_PRESET_MODELS.find((m) => m.id === modelId);
    if (liveMatch && presetMatch) {
      return {
        ...presetMatch,
        contextLength: liveMatch.contextLength || presetMatch.contextLength,
        supportsVision: liveMatch.supportsVision || presetMatch.supportsVision,
        isLiveVerified: true,
      };
    }
    if (liveMatch) return liveMatch;
    if (presetMatch) return presetMatch;
  }

  const privacy = classifyPrivacy(provider, modelId);
  return {
    id: modelId,
    name: modelId,
    provider,
    contextLength: provider === 'gemini' ? 1048576 : 128000,
    supportsVision: provider === 'gemini',
    supportsReasoning: true,
    ...privacy,
  };
}

export const VISION_PRIORITY_MODELS: Array<{
  provider: ProviderId;
  modelId: string;
  label: string;
}> = [
  {
    provider: 'openrouter',
    modelId: 'nvidia/nemotron-3.5-super-vl:free',
    label: 'Nemotron 3.5 Super VL',
  },
  {
    provider: 'openrouter',
    modelId: 'google/gemma-4-31b-it:free',
    label: 'Gemma 4 31B IT (:free)',
  },
  {
    provider: 'gemini',
    modelId: 'gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen',
  },
  {
    provider: 'gemini',
    modelId: 'gemini-3.8-flash',
    label: 'Gemini 3.8 Flash',
  },
];

export interface FailoverCandidate {
  provider: ProviderId;
  modelId: string;
  supportsVision: boolean;
}

/**
 * Returns an ordered list of configured free fallback models when the active model
 * fails with 429, 502, 503, or 504.
 * Always prioritizes other configured OpenRouter :free models
 * (recursive/flint-v1.1:free, nvidia/nemotron-3-ultra:free, baidu/ernie-5.5-flash-preview:free)
 * before falling back to Gemini, while skipping session-blocked (e.g. 403 billing) targets.
 */
export function getFailoverCandidates(
  activeProvider: ProviderId,
  activeModelId: string,
  keys: ApiKeys,
  liveOpenRouterModels: FreeModel[],
  requiresVision = false,
  liveGeminiModels: FreeModel[] = [],
  hasBuiltInGeminiKey = false,
  blockedTargets?: ReadonlySet<string>
): FailoverCandidate[] {
  const hasOpenRouter = Boolean(keys.openrouter.trim());
  const hasGemini = Boolean(keys.gemini.trim()) || hasBuiltInGeminiKey;

  const effectiveGeminiPool =
    liveGeminiModels.length > 0 ? liveGeminiModels : GEMINI_FREE_WHITELIST_MODELS;

  const openRouterVisionCandidates: Array<{ provider: ProviderId; modelId: string }> = [];
  const openRouterTextCandidates: Array<{ provider: ProviderId; modelId: string }> = [];
  const geminiCandidates: Array<{ provider: ProviderId; modelId: string }> = [];

  if (hasOpenRouter) {
    const liveVisionOpenRouter = liveOpenRouterModels
      .filter((m) => m.supportsVision && !isNonChatModelId(m.id))
      .slice(0, 6)
      .map((m) => ({ provider: 'openrouter' as const, modelId: m.id }));

    openRouterVisionCandidates.push(
      { provider: 'openrouter', modelId: 'nvidia/nemotron-3.5-super-vl:free' },
      { provider: 'openrouter', modelId: 'google/gemma-4-31b-it:free' },
      ...liveVisionOpenRouter
    );

    openRouterTextCandidates.push(
      { provider: 'openrouter', modelId: 'recursive/flint-v1.1:free' },
      { provider: 'openrouter', modelId: 'nvidia/nemotron-3-ultra:free' },
      { provider: 'openrouter', modelId: 'baidu/ernie-5.5-flash-preview:free' },
      { provider: 'openrouter', modelId: 'openrouter/free' }
    );
    for (const live of liveOpenRouterModels) {
      if (isNonChatModelId(live.id)) continue;
      openRouterTextCandidates.push({ provider: 'openrouter', modelId: live.id });
      if (openRouterTextCandidates.length >= 10) break;
    }
  }

  if (hasGemini) {
    for (const g of effectiveGeminiPool.slice(0, 6)) {
      if (isNonChatModelId(g.id)) continue;
      geminiCandidates.push({ provider: 'gemini', modelId: g.id });
    }
  }

  // Always try other configured OpenRouter :free models before falling back to Gemini
  const ordered = requiresVision
    ? [
        ...openRouterVisionCandidates,
        ...geminiCandidates,
        ...openRouterTextCandidates,
      ]
    : [
        ...openRouterTextCandidates,
        ...openRouterVisionCandidates,
        ...geminiCandidates,
      ];

  const results: FailoverCandidate[] = [];
  const seen = new Set<string>();

  for (const candidate of ordered) {
    if (
      candidate.provider === activeProvider &&
      candidate.modelId === activeModelId
    ) {
      continue;
    }
    if (isNonChatModelId(candidate.modelId)) continue;

    const providerKey = `provider:${candidate.provider}`;
    const targetKey = `${candidate.provider}:${candidate.modelId}`;
    if (
      blockedTargets &&
      (blockedTargets.has(providerKey) || blockedTargets.has(targetKey))
    ) {
      continue;
    }
    if (seen.has(targetKey)) continue;
    seen.add(targetKey);

    const meta = findModelMetadata(
      candidate.provider,
      candidate.modelId,
      liveOpenRouterModels,
      liveGeminiModels
    );
    results.push({
      provider: candidate.provider,
      modelId: candidate.modelId,
      supportsVision: meta.supportsVision,
    });
  }

  return results;
}

export function getFailoverCandidate(
  activeProvider: ProviderId,
  activeModelId: string,
  keys: ApiKeys,
  liveOpenRouterModels: FreeModel[],
  requiresVision = false,
  liveGeminiModels: FreeModel[] = [],
  hasBuiltInGeminiKey = false,
  blockedTargets?: ReadonlySet<string>
): FailoverCandidate | null {
  return (
    getFailoverCandidates(
      activeProvider,
      activeModelId,
      keys,
      liveOpenRouterModels,
      requiresVision,
      liveGeminiModels,
      hasBuiltInGeminiKey,
      blockedTargets
    )[0] ?? null
  );
}

export function inferProviderForModelId(modelId: string): ProviderId {
  const trimmed = modelId.trim();
  if (
    GEMINI_FREE_WHITELIST_IDS.has(trimmed) ||
    (!trimmed.includes('/') && /^(gemini|gemma)-/i.test(trimmed))
  ) {
    return 'gemini';
  }
  return 'openrouter';
}

export function formatContextLength(tokens: number): string {
  if (!tokens || tokens <= 0) return '128K';
  if (tokens >= 1000000) {
    const m = tokens / 1048576;
    return `${m % 1 === 0 ? m.toFixed(0) : m.toFixed(1)}M`;
  }
  return `${Math.round(tokens / 1000)}K`;
}
