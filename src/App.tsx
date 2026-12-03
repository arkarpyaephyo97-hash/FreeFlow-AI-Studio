import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  ImagePlus,
  KeyRound,
  Keyboard,
  Languages,
  Lock,
  Menu,
  Package,
  Scissors,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Square,
  X,
  Info,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import type {
  ApiKeys,
  BundleImportMode,
  BundleSectionSelection,
  ChatAttachment,
  ChatMessage,
  Conversation,
  FreeModel,
  LabConfig,
  OpenRouterQuota,
  ProviderId,
  ReasoningEffort,
  StudioSettings,
  SystemPromptPreset,
  ToastNotification,
} from './types/studio';
import {
  assertZeroCostAllowed,
  DEFAULT_GEMINI_MODEL_ID,
  DEFAULT_MODEL_ID,
  findModelMetadata,
  formatContextLength,
  getFailoverCandidates,
  getSafeDefaultModel,
  inferProviderForModelId,
  isNonChatModelId,
  pickPreferredGeminiModel,
  VISION_PRIORITY_MODELS,
} from './lib/models';
import {
  createNewConversation,
  estimateConversationTokens,
  exportConversationMarkdown,
  generateId,
  getDefaultSystemPresets,
  loadApiKeys,
  loadConversations,
  loadLabConfig,
  loadSettings,
  loadSystemPresets,
  prepareMessagesWithTrimming,
  saveApiKeys,
  saveConversations,
  saveLabConfig,
  saveSettings,
  saveSystemPresets,
  triggerFileDownload,
} from './lib/storage';
import {
  mergeConversations,
  mergeCustomToolsJson,
  mergeSystemPresets,
  type ParsedBundlePreview,
} from './lib/bundle';
import {
  ApiRequestError,
  checkGeminiKeyFormat,
  fetchBuiltInGeminiModels,
  fetchBuiltInGeminiStatus,
  fetchGeminiLiveModels,
  fetchOpenRouterFreeModels,
  fetchOpenRouterQuota,
  streamChatCompletion,
  type LabRequestOptions,
} from './lib/aiClient';
import {
  parseJsonSchemaDefinition,
  parseToolsDefinition,
} from './lib/labUtils';
import { formatAssistantMessage } from './lib/textSanitizer';
import { useI18n } from './i18n/I18nContext';
import { BURMESE_REPLY_DIRECTIVE } from './i18n/translations';
import { StudioSidebar } from './components/StudioSidebar';
import { QuickPresetsBar } from './components/QuickPresetsBar';
import { ChatMessageItem } from './components/ChatMessageItem';
import { ApiKeyVaultModal } from './components/ApiKeyVaultModal';
import { ModelDirectoryModal } from './components/ModelDirectoryModal';
import { SystemPromptPanel } from './components/SystemPromptPanel';
import { LabModePanel } from './components/LabModePanel';
import {
  BundleTransferModal,
  type BundleModalTab,
} from './components/BundleTransferModal';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { ShortcutsHelpModal } from './components/ShortcutsHelpModal';
import { AboutArchitectureModal } from './components/AboutArchitectureModal';
import {
  getModKeyLabel,
  useKeyboardShortcuts,
} from './hooks/useKeyboardShortcuts';
import type { SubmittedToolResult } from './components/ToolCallsSandbox';

const ALLOWED_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_IMAGES_PER_MESSAGE = 4;
const PROVIDER_REQUEST_TIMEOUT_MS = 90_000;

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function buildEffectiveSystemPrompt(
  baseSystemPrompt: string,
  replyInBurmese: boolean
): string {
  const trimmed = baseSystemPrompt.trim();
  if (!replyInBurmese) return trimmed;
  if (!trimmed) return BURMESE_REPLY_DIRECTIVE;
  return `${trimmed}\n\n${BURMESE_REPLY_DIRECTIVE}`;
}

export default function App() {
  const { lang, setLang, t } = useI18n();

  // Persisted state
  const [keys, setKeys] = useState<ApiKeys>(() => loadApiKeys());
  const [settings, setSettings] = useState<StudioSettings>(() => loadSettings());
  const [labConfig, setLabConfig] = useState<LabConfig>(() => loadLabConfig());
  const [systemPresets, setSystemPresets] = useState<SystemPromptPreset[]>(() =>
    loadSystemPresets()
  );
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>(() =>
    loadConversations(keys)
  );
  const [activeConversationId, setActiveConversationId] = useState<string>(
    () => conversations[0]?.id ?? ''
  );

  // Live OpenRouter & Gemini catalog state
  const [hasBuiltInGeminiKey, setHasBuiltInGeminiKey] = useState(false);
  const [liveOpenRouterModels, setLiveOpenRouterModels] = useState<FreeModel[]>([]);
  const [liveGeminiModels, setLiveGeminiModels] = useState<FreeModel[]>([]);
  const [isLoadingModels, setIsLoadingModels] = useState(false);
  const [modelsError, setModelsError] = useState<string | null>(null);

  // Quota & rolling RPM pace state
  const [quota, setQuota] = useState<OpenRouterQuota | null>(null);
  const [quotaError, setQuotaError] = useState<string | null>(null);
  const [isCheckingQuota, setIsCheckingQuota] = useState(false);
  const [openRouterTimestamps, setOpenRouterTimestamps] = useState<number[]>([]);

  // Composer & UI state
  const [promptText, setPromptText] = useState('');
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [attachmentAlert, setAttachmentAlert] = useState<string | null>(null);
  const [isDragOverComposer, setIsDragOverComposer] = useState(false);
  const [showSystemPrompt, setShowSystemPrompt] = useState(false);
  const [showLabPanel, setShowLabPanel] = useState(() => labConfig.enabled);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  const [isStreamingThinking, setIsStreamingThinking] = useState(false);

  // Modals & mobile drawer
  const [isSidebarOpenMobile, setIsSidebarOpenMobile] = useState(false);
  const [isVaultOpen, setIsVaultOpen] = useState(false);
  const [vaultFocusProvider, setVaultFocusProvider] = useState<ProviderId | null>(
    null
  );
  const [vaultPromptNotice, setVaultPromptNotice] = useState<string | null>(null);
  const [isDirectoryOpen, setIsDirectoryOpen] = useState(false);
  const [isBundleModalOpen, setIsBundleModalOpen] = useState(false);
  const [bundleModalTab, setBundleModalTab] = useState<BundleModalTab>('export');
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const modKeyLabel = useMemo(() => getModKeyLabel(), []);

  // Refs
  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const storageWarningShownRef = useRef(false);
  // Session-scoped set of providers/models that returned 403 (e.g., billing disabled)
  const sessionBlockedTargetsRef = useRef<Set<string>>(new Set());

  // Keep latest translations accessible inside async callbacks without triggering reloads
  const tRef = useRef(t);
  tRef.current = t;

  const activeConversation = useMemo(() => {
    const found = conversations.find((c) => c.id === activeConversationId);
    return found ?? conversations[0];
  }, [conversations, activeConversationId]);

  useEffect(() => {
    if (activeConversation && activeConversation.id !== activeConversationId) {
      setActiveConversationId(activeConversation.id);
    }
  }, [activeConversation, activeConversationId]);

  useEffect(() => {
    reportStorageWrite(saveConversations(conversations));
  }, [conversations]);

  useEffect(() => {
    reportStorageWrite(saveSettings(settings));
  }, [settings]);

  useEffect(() => {
    reportStorageWrite(saveSystemPresets(systemPresets));
  }, [systemPresets]);

  useEffect(() => {
    reportStorageWrite(saveLabConfig(labConfig));
  }, [labConfig]);

  // Prune OpenRouter RPM timestamps every 2 seconds
  useEffect(() => {
    const timer = window.setInterval(() => {
      const cutoff = Date.now() - 60_000;
      setOpenRouterTimestamps((prev) => {
        const next = prev.filter((ts) => ts > cutoff);
        return next.length === prev.length ? prev : next;
      });
    }, 2000);
    return () => window.clearInterval(timer);
  }, []);

  const openRouterRpm = useMemo(() => {
    const cutoff = Date.now() - 60_000;
    return openRouterTimestamps.filter((ts) => ts > cutoff).length;
  }, [openRouterTimestamps]);

  const recordOpenRouterCall = useCallback(() => {
    const now = Date.now();
    const cutoff = now - 60_000;
    setOpenRouterTimestamps((prev) => [...prev.filter((t) => t > cutoff), now]);
  }, []);

  const pushToast = useCallback(
    (type: ToastNotification['type'], title: string, message: string) => {
      const id = generateId();
      setToasts((prev) => [...prev.slice(-3), { id, type, title, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const reportStorageWrite = useCallback((saved: boolean) => {
    if (saved) {
      storageWarningShownRef.current = false;
      return;
    }
    if (storageWarningShownRef.current) return;
    storageWarningShownRef.current = true;
    pushToast(
      'error',
      tRef.current.toasts.storageFailedTitle,
      tRef.current.toasts.storageFailedMsg
    );
  }, [pushToast]);

  const verifiedLiveOpenRouterIds = useMemo(
    () => new Set(liveOpenRouterModels.map((m) => m.id)),
    [liveOpenRouterModels]
  );

  const verifiedLiveGeminiIds = useMemo(
    () => new Set(liveGeminiModels.map((m) => m.id)),
    [liveGeminiModels]
  );

  const activeModel = useMemo(
    () =>
      findModelMetadata(
        activeConversation.provider,
        activeConversation.modelId,
        liveOpenRouterModels,
        liveGeminiModels
      ),
    [
      activeConversation.provider,
      activeConversation.modelId,
      liveOpenRouterModels,
      liveGeminiModels,
    ]
  );

  const handleApplyLiveGeminiModels = useCallback((models: FreeModel[]) => {
    setLiveGeminiModels(models);
    if (models.length === 0) return;

    const liveIds = new Set(models.map((m) => m.id));
    const preferredModelId = pickPreferredGeminiModel(models);
    setConversations((prev) => {
      let changed = false;
      const next = prev.map((c) => {
        if (c.provider === 'gemini' && !liveIds.has(c.modelId)) {
          changed = true;
          return { ...c, modelId: preferredModelId };
        }
        return c;
      });
      return changed ? next : prev;
    });
  }, []);

  const syncLiveGeminiModels = useCallback(
    async (geminiKey: string, allowBuiltInFallback = false) => {
      const trimmed = geminiKey.trim();
      if (trimmed) {
        if (!checkGeminiKeyFormat(trimmed).valid) {
          return;
        }
        try {
          const models = await fetchGeminiLiveModels(trimmed);
          if (models.length > 0) {
            handleApplyLiveGeminiModels(models);
          }
        } catch {
          // Silently ignore background Gemini catalog refresh errors;
          // explicit diagnostics are shown inside the API Key Vault test flow.
        }
        return;
      }

      if (allowBuiltInFallback) {
        try {
          const models = await fetchBuiltInGeminiModels();
          if (models.length > 0) {
            handleApplyLiveGeminiModels(models);
          }
        } catch {
          // Fallback to GEMINI_FREE_WHITELIST_MODELS cleanly
        }
      }
    },
    [handleApplyLiveGeminiModels]
  );

  const handleRefreshModels = useCallback(
    async (silent = false) => {
      setIsLoadingModels(true);
      setModelsError(null);
      try {
        const [orResult] = await Promise.allSettled([
          fetchOpenRouterFreeModels(),
          syncLiveGeminiModels(keys.gemini, hasBuiltInGeminiKey),
        ]);
        if (orResult.status === 'fulfilled') {
          const models = orResult.value;
          setLiveOpenRouterModels(models);
          if (!silent) {
            pushToast(
              'success',
              tRef.current.toasts.catalogSyncedTitle,
              tRef.current.toasts.catalogSyncedMsg(models.length)
            );
          }
        } else {
          throw orResult.reason;
        }
      } catch (err) {
        const msg =
          err instanceof ApiRequestError
            ? `${err.title}: ${err.detail}`
            : err instanceof Error
              ? err.message
              : 'Failed to reach OpenRouter models endpoint.';
        setModelsError(msg);
        if (!silent) {
          pushToast('warning', tRef.current.toasts.catalogFailedTitle, msg);
        }
      } finally {
        setIsLoadingModels(false);
      }
    },
    [hasBuiltInGeminiKey, keys.gemini, pushToast, syncLiveGeminiModels]
  );

  useEffect(() => {
    let active = true;
    const initCatalog = async () => {
      if (!navigator.onLine) return;
      const builtInAvailable = await fetchBuiltInGeminiStatus();
      if (!active) return;
      setHasBuiltInGeminiKey(builtInAvailable);

      if (builtInAvailable && !keys.openrouter.trim() && !keys.gemini.trim()) {
        setConversations((prev) =>
          prev.map((c, idx) =>
            idx === 0 &&
            c.messages.length === 0 &&
            c.provider === 'openrouter' &&
            (c.modelId === DEFAULT_MODEL_ID || c.modelId === 'openrouter/free')
              ? {
                  ...c,
                  provider: 'gemini',
                  modelId: DEFAULT_GEMINI_MODEL_ID,
                }
              : c
          )
        );
      }

      await Promise.allSettled([
        handleRefreshModels(true),
        builtInAvailable && !keys.gemini.trim()
          ? syncLiveGeminiModels('', true)
          : Promise.resolve(),
      ]);
    };

    const retryCatalogWhenOnline = () => {
      void initCatalog();
    };
    window.addEventListener('online', retryCatalogWhenOnline);
    void initCatalog();
    return () => {
      active = false;
      window.removeEventListener('online', retryCatalogWhenOnline);
    };
    // Run initial catalog & built-in key check once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeConversation.messages.length, isStreaming]);

  const updateConversation = useCallback(
    (convId: string, updater: (conv: Conversation) => Conversation) => {
      setConversations((prev) =>
        prev.map((c) => (c.id === convId ? updater(c) : c))
      );
    },
    []
  );

  const openVault = useCallback(
    (focusProvider: ProviderId | null = null, notice: string | null = null) => {
      setVaultFocusProvider(focusProvider);
      setVaultPromptNotice(notice);
      setIsVaultOpen(true);
    },
    []
  );

  const handleSaveKeys = useCallback(
    (nextKeys: ApiKeys) => {
      setKeys(nextKeys);
      const saved = saveApiKeys(nextKeys);
      reportStorageWrite(saved);
      sessionBlockedTargetsRef.current.clear();
      setVaultPromptNotice(null);
      if (!nextKeys.openrouter) {
        setQuota(null);
        setQuotaError(null);
      }
      if (!nextKeys.gemini.trim()) {
        if (hasBuiltInGeminiKey) {
          void syncLiveGeminiModels('', true);
        } else {
          setLiveGeminiModels([]);
        }
      } else {
        void syncLiveGeminiModels(nextKeys.gemini, false);
        // If only a Gemini key is configured and the active session is still empty on the OpenRouter default,
        // automatically switch it to gemini-2.5-flash so chat works immediately.
        if (!nextKeys.openrouter.trim()) {
          setConversations((prev) =>
            prev.map((c) =>
              c.id === activeConversationId &&
              c.messages.length === 0 &&
              c.provider === 'openrouter' &&
              (c.modelId === DEFAULT_MODEL_ID || c.modelId === 'openrouter/free')
                ? {
                    ...c,
                    provider: 'gemini',
                    modelId: DEFAULT_GEMINI_MODEL_ID,
                    updatedAt: Date.now(),
                  }
                : c
            )
          );
        }
      }
      return saved;
    },
    [activeConversationId, hasBuiltInGeminiKey, reportStorageWrite, syncLiveGeminiModels]
  );

  const handleCheckQuota = useCallback(async () => {
    if (!keys.openrouter.trim()) {
      openVault('openrouter', tRef.current.vault.promptQuotaNeedsKey);
      return;
    }
    setIsCheckingQuota(true);
    setQuotaError(null);
    try {
      const result = await fetchOpenRouterQuota(keys.openrouter);
      setQuota(result);
    } catch (err) {
      const msg =
        err instanceof ApiRequestError
          ? `${err.title}: ${err.detail}`
          : err instanceof Error
            ? err.message
            : 'Unable to fetch OpenRouter quota.';
      setQuotaError(msg);
    } finally {
      setIsCheckingQuota(false);
    }
  }, [keys.openrouter, openVault]);

  const handleSelectModel = useCallback(
    (provider: ProviderId, modelId: string) => {
      const lock = assertZeroCostAllowed(
        provider,
        modelId,
        verifiedLiveOpenRouterIds,
        verifiedLiveGeminiIds
      );
      if (!lock.allowed) {
        pushToast(
          'error',
          tRef.current.toasts.zeroCostLockTitle,
          lock.reason || tRef.current.toasts.zeroCostLockFallback
        );
        return;
      }
      updateConversation(activeConversation.id, (c) => ({
        ...c,
        provider,
        modelId,
        updatedAt: Date.now(),
      }));
    },
    [
      activeConversation.id,
      pushToast,
      updateConversation,
      verifiedLiveGeminiIds,
      verifiedLiveOpenRouterIds,
    ]
  );

  const handleNewChat = useCallback(() => {
    if (isStreaming) {
      abortControllerRef.current?.abort();
    }
    const fallbackDefault = getSafeDefaultModel(keys, hasBuiltInGeminiKey);
    const nextProvider = isNonChatModelId(activeConversation.modelId)
      ? fallbackDefault.provider
      : activeConversation.provider;
    const nextModelId = isNonChatModelId(activeConversation.modelId)
      ? fallbackDefault.modelId
      : activeConversation.modelId;

    const next = createNewConversation(
      nextProvider,
      nextModelId,
      activeConversation.reasoningEffort,
      activeConversation.systemPrompt
    );
    setConversations((prev) => [next, ...prev]);
    setActiveConversationId(next.id);
    setPromptText('');
    setAttachments([]);
    setIsSidebarOpenMobile(false);
  }, [activeConversation, hasBuiltInGeminiKey, isStreaming, keys]);

  const handleDeleteConversation = useCallback(
    (id: string) => {
      if (isStreaming && id === activeConversation.id) {
        abortControllerRef.current?.abort();
      }
      setConversations((prev) => {
        const remaining = prev.filter((c) => c.id !== id);
        if (remaining.length === 0) {
          const def = getSafeDefaultModel(keys, hasBuiltInGeminiKey);
          const fresh = createNewConversation(def.provider, def.modelId);
          setActiveConversationId(fresh.id);
          return [fresh];
        }
        if (id === activeConversationId) {
          setActiveConversationId(remaining[0].id);
        }
        return remaining;
      });
    },
    [
      activeConversation.id,
      activeConversationId,
      hasBuiltInGeminiKey,
      isStreaming,
      keys,
    ]
  );

  const openBundleModal = useCallback((tab: BundleModalTab) => {
    setBundleModalTab(tab);
    setIsBundleModalOpen(true);
  }, []);

  const handleExportMarkdown = useCallback(() => {
    const md = exportConversationMarkdown(activeConversation);
    const safeSlug =
      activeConversation.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 40) || 'session';
    triggerFileDownload(
      `freeflow-${safeSlug}.md`,
      md,
      'text/markdown;charset=utf-8'
    );
    pushToast(
      'success',
      tRef.current.toasts.exportedMdTitle,
      tRef.current.toasts.exportedMdMsg(activeConversation.title)
    );
  }, [activeConversation, pushToast]);

  const handleApplyBundleImport = useCallback(
    ({
      preview,
      selection,
      mode,
    }: {
      preview: ParsedBundlePreview;
      selection: BundleSectionSelection;
      mode: BundleImportMode;
    }) => {
      let importedPresetsCount = 0;
      let importedToolsCount = 0;
      let importedChatsCount = 0;

      if (selection.presets && preview.hasPresetsField) {
        importedPresetsCount = preview.presets.length;
        setSystemPresets((prev) =>
          mergeSystemPresets(prev, preview.presets, mode)
        );
        if (mode === 'replace') {
          setSelectedPresetId(null);
        }
      }

      if (selection.customTools && preview.hasToolsField) {
        importedToolsCount = preview.customTools.length;
        setLabConfig((prev) => {
          const merged = mergeCustomToolsJson(
            prev.toolsJsonText,
            preview.customTools,
            mode
          );
          return {
            ...prev,
            toolsJsonText: merged.toolsJsonText,
          };
        });
      }

      if (selection.conversations && preview.hasConversationsField) {
        if (isStreaming) {
          abortControllerRef.current?.abort();
        }
        importedChatsCount = preview.conversations.length;
        setConversations((prev) => {
          const next = mergeConversations(prev, preview.conversations, mode);
          if (preview.conversations.length > 0) {
            setActiveConversationId(preview.conversations[0].id);
          } else if (next.length > 0) {
            setActiveConversationId(next[0].id);
          }
          return next;
        });
      }

      pushToast(
        'success',
        tRef.current.bundle.toastImportTitle,
        tRef.current.bundle.toastImportMsg(
          mode,
          importedPresetsCount,
          importedToolsCount,
          importedChatsCount
        )
      );
    },
    [isStreaming, pushToast]
  );

  // System Prompt Preset handlers
  const handleLoadSystemPreset = useCallback(
    (preset: SystemPromptPreset) => {
      setSelectedPresetId(preset.id);
      updateConversation(activeConversation.id, (c) => {
        let nextProvider = c.provider;
        let nextModelId = c.modelId;

        if (preset.preferredModelId) {
          const candidateProvider =
            preset.preferredProvider ?? inferProviderForModelId(preset.preferredModelId);
          const resolvedModelId =
            candidateProvider === 'gemini' &&
            liveGeminiModels.length > 0 &&
            !verifiedLiveGeminiIds.has(preset.preferredModelId)
              ? pickPreferredGeminiModel(liveGeminiModels)
              : preset.preferredModelId;
          const lock = assertZeroCostAllowed(
            candidateProvider,
            resolvedModelId,
            verifiedLiveOpenRouterIds,
            verifiedLiveGeminiIds
          );
          if (lock.allowed) {
            nextProvider = candidateProvider;
            nextModelId = resolvedModelId;
          }
        }

        return {
          ...c,
          systemPrompt: preset.systemPrompt,
          provider: nextProvider,
          modelId: nextModelId,
          updatedAt: Date.now(),
        };
      });

      const resolvedCandidateModel =
        preset.preferredModelId &&
        (preset.preferredProvider ?? inferProviderForModelId(preset.preferredModelId)) ===
          'gemini' &&
        liveGeminiModels.length > 0 &&
        !verifiedLiveGeminiIds.has(preset.preferredModelId)
          ? pickPreferredGeminiModel(liveGeminiModels)
          : preset.preferredModelId;

      const appliedModel =
        resolvedCandidateModel &&
        assertZeroCostAllowed(
          preset.preferredProvider ?? inferProviderForModelId(resolvedCandidateModel),
          resolvedCandidateModel,
          verifiedLiveOpenRouterIds,
          verifiedLiveGeminiIds
        ).allowed
          ? resolvedCandidateModel
          : undefined;

      pushToast(
        'info',
        tRef.current.toasts.presetLoadedTitle,
        tRef.current.toasts.presetLoadedMsg(preset.name, appliedModel)
      );
    },
    [
      activeConversation.id,
      liveGeminiModels,
      pushToast,
      updateConversation,
      verifiedLiveGeminiIds,
      verifiedLiveOpenRouterIds,
    ]
  );

  const handleSaveNewSystemPreset = useCallback(
    (name: string, systemPromptValue: string, linkCurrentModel: boolean) => {
      const created: SystemPromptPreset = {
        id: generateId(),
        name: name.trim().slice(0, 64),
        systemPrompt: systemPromptValue,
        preferredModelId: linkCurrentModel ? activeConversation.modelId : undefined,
        preferredProvider: linkCurrentModel ? activeConversation.provider : undefined,
        updatedAt: Date.now(),
      };
      setSystemPresets((prev) => [created, ...prev]);
      setSelectedPresetId(created.id);
      pushToast(
        'success',
        tRef.current.toasts.presetSavedTitle,
        tRef.current.toasts.presetSavedMsg(created.name)
      );
    },
    [activeConversation.modelId, activeConversation.provider, pushToast]
  );

  const handleUpdateSystemPreset = useCallback(
    (
      presetId: string,
      name: string,
      systemPromptValue: string,
      keepModelLink: boolean
    ) => {
      setSystemPresets((prev) =>
        prev.map((p) =>
          p.id === presetId
            ? {
                ...p,
                name,
                systemPrompt: systemPromptValue,
                preferredModelId: keepModelLink ? activeConversation.modelId : p.preferredModelId,
                preferredProvider: keepModelLink
                  ? activeConversation.provider
                  : p.preferredProvider,
                updatedAt: Date.now(),
              }
            : p
        )
      );
      pushToast(
        'success',
        tRef.current.toasts.presetUpdatedTitle,
        tRef.current.toasts.presetUpdatedMsg(name)
      );
    },
    [activeConversation.modelId, activeConversation.provider, pushToast]
  );

  const handleDeleteSystemPreset = useCallback(
    (preset: SystemPromptPreset) => {
      setSystemPresets((prev) => prev.filter((p) => p.id !== preset.id));
      if (selectedPresetId === preset.id) {
        setSelectedPresetId(null);
      }
      pushToast(
        'info',
        tRef.current.toasts.presetDeletedTitle,
        tRef.current.toasts.presetDeletedMsg(preset.name)
      );
    },
    [pushToast, selectedPresetId]
  );

  const handleRestoreDefaultPresets = useCallback(() => {
    const defaults = getDefaultSystemPresets();
    setSystemPresets(defaults);
    setSelectedPresetId(null);
  }, []);

  const handleImageFilesSelected = useCallback(
    (files: FileList | File[] | null) => {
      if (!files || files.length === 0) return;
      const fileArray = Array.from(files);
      const alerts: string[] = [];

      const remainingSlots = MAX_IMAGES_PER_MESSAGE - attachments.length;
      if (remainingSlots <= 0) {
        setAttachmentAlert(
          tRef.current.composer.maxImagesExceeded(MAX_IMAGES_PER_MESSAGE)
        );
        return;
      }

      const acceptedFiles: File[] = [];
      for (const file of fileArray) {
        if (!ALLOWED_IMAGE_MIMES.has(file.type)) {
          alerts.push(tRef.current.composer.unsupportedImageInline(file.name));
          continue;
        }
        if (file.size > MAX_IMAGE_BYTES) {
          alerts.push(tRef.current.composer.imageTooLargeInline(file.name));
          continue;
        }
        if (acceptedFiles.length >= remainingSlots) {
          alerts.push(
            tRef.current.composer.maxImagesExceeded(MAX_IMAGES_PER_MESSAGE)
          );
          break;
        }
        acceptedFiles.push(file);
      }

      acceptedFiles.forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            const dataUrl = reader.result;
            setAttachments((prev) => {
              if (prev.length >= MAX_IMAGES_PER_MESSAGE) return prev;
              return [
                ...prev,
                {
                  id: generateId(),
                  name: file.name || `image-${prev.length + 1}.png`,
                  mimeType: file.type,
                  dataUrl,
                  sizeBytes: file.size,
                },
              ];
            });
          }
        };
        reader.readAsDataURL(file);
      });

      if (alerts.length > 0) {
        setAttachmentAlert(alerts[0]);
      } else {
        setAttachmentAlert(null);
      }
    },
    [attachments.length]
  );

  const handleComposerPaste = useCallback(
    (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const imageFiles: File[] = [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const f = item.getAsFile();
          if (f) imageFiles.push(f);
        }
      }
      if (imageFiles.length > 0) {
        e.preventDefault();
        handleImageFilesSelected(imageFiles);
      }
    },
    [handleImageFilesSelected]
  );

  const handleComposerDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOverComposer(false);
      if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
        handleImageFilesSelected(e.dataTransfer.files);
      }
    },
    [handleImageFilesSelected]
  );

  const executeCompletion = useCallback(
    async (
      convId: string,
      historyMessages: ChatMessage[],
      provider: ProviderId,
      modelId: string,
      rawSystemPrompt: string,
      reasoningEffort: ReasoningEffort
    ) => {
      const hasProviderAuth =
        provider === 'openrouter'
          ? Boolean(keys.openrouter.trim())
          : Boolean(keys.gemini.trim()) || hasBuiltInGeminiKey;
      if (!hasProviderAuth) {
        openVault(
          provider,
          tRef.current.vault.promptMissingKey(
            provider === 'openrouter' ? 'OpenRouter' : 'Google Gemini',
            modelId
          )
        );
        return false;
      }

      const lock = assertZeroCostAllowed(
        provider,
        modelId,
        verifiedLiveOpenRouterIds,
        verifiedLiveGeminiIds
      );
      if (!lock.allowed) {
        pushToast(
          'error',
          tRef.current.toasts.zeroCostLockTitle,
          lock.reason || tRef.current.toasts.zeroCostLockFallback
        );
        return false;
      }

      // Validate Lab Mode structured JSON / tools payload before firing request
      let labOptions: LabRequestOptions | undefined;
      if (labConfig.outputFormat !== 'text' || labConfig.toolsEnabled) {
        let parsedSchema: Record<string, unknown> | undefined;
        if (labConfig.outputFormat === 'json_schema') {
          const check = parseJsonSchemaDefinition(labConfig.jsonSchemaText);
          if (!check.ok || !check.schema) {
            setShowLabPanel(true);
            pushToast(
              'error',
              tRef.current.lab.tabJson,
              check.error || tRef.current.lab.invalidLabConfigAlert
            );
            return false;
          }
          parsedSchema = check.schema;
        }

        let parsedTools = undefined;
        if (labConfig.toolsEnabled) {
          const check = parseToolsDefinition(labConfig.toolsJsonText);
          if (!check.ok || !check.tools) {
            setShowLabPanel(true);
            pushToast(
              'error',
              tRef.current.lab.tabTools,
              check.error || tRef.current.lab.invalidLabConfigAlert
            );
            return false;
          }
          parsedTools = check.tools;
        }

        labOptions = {
          outputFormat: labConfig.outputFormat,
          schemaName: labConfig.schemaName,
          jsonSchema: parsedSchema,
          tools: parsedTools,
        };
      }

      // Append Burmese reply directive dynamically without modifying saved custom System Prompt
      const effectiveSystemPrompt = buildEffectiveSystemPrompt(
        rawSystemPrompt,
        settings.replyInBurmese
      );

      const modelMeta = findModelMetadata(
        provider,
        modelId,
        liveOpenRouterModels,
        liveGeminiModels
      );
      const { messagesToSend, trimmedCount } = prepareMessagesWithTrimming(
        effectiveSystemPrompt,
        historyMessages,
        modelMeta.contextLength,
        settings.trimOldTurns
      );

      if (trimmedCount > 0) {
        pushToast(
          'info',
          tRef.current.toasts.contextTrimmedTitle,
          tRef.current.toasts.contextTrimmedMsg(
            trimmedCount,
            formatContextLength(modelMeta.contextLength)
          )
        );
      }

      const assistantMsgId = generateId();
      const assistantPlaceholder: ChatMessage = {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        reasoning: '',
        createdAt: Date.now(),
        modelId,
        provider,
        outputFormatUsed:
          labOptions && labOptions.outputFormat !== 'text'
            ? labOptions.outputFormat
            : undefined,
      };

      updateConversation(convId, (c) => ({
        ...c,
        updatedAt: Date.now(),
        messages: [...historyMessages, assistantPlaceholder],
      }));

      const controller = new AbortController();
      abortControllerRef.current = controller;
      setIsStreaming(true);
      setStreamingMessageId(assistantMsgId);
      setIsStreamingThinking(false);

      const runSingleAttempt = async (
        attemptProvider: ProviderId,
        attemptModelId: string,
        failoverFrom?: string
      ) => {
        const attemptKey =
          attemptProvider === 'openrouter'
            ? keys.openrouter.trim()
            : keys.gemini.trim();

        if (attemptProvider === 'openrouter') {
          recordOpenRouterCall();
        }

        if (failoverFrom) {
          updateConversation(convId, (c) => ({
            ...c,
            messages: c.messages.map((m) =>
              m.id === assistantMsgId
                ? {
                    ...m,
                    modelId: attemptModelId,
                    provider: attemptProvider,
                    failoverFrom,
                    content: '',
                    reasoning: '',
                    toolCalls: undefined,
                    error: undefined,
                  }
                : m
            ),
          }));
        }

        let accContent = '';
        let accReasoning = '';
        let thinkingStartedAt: number | null = null;
        let thinkingDurationMs: number | undefined;

        const attemptController = new AbortController();
        const abortAttempt = () => attemptController.abort(controller.signal.reason);
        if (controller.signal.aborted) {
          abortAttempt();
        } else {
          controller.signal.addEventListener('abort', abortAttempt, { once: true });
        }
        const timeoutId = window.setTimeout(
          () => attemptController.abort(new DOMException('Provider request timed out.', 'TimeoutError')),
          PROVIDER_REQUEST_TIMEOUT_MS
        );

        try {
        await streamChatCompletion({
          provider: attemptProvider,
          modelId: attemptModelId,
          apiKey: attemptKey,
          useBuiltInGemini: hasBuiltInGeminiKey,
          systemPrompt: effectiveSystemPrompt,
          messages: messagesToSend,
          reasoningEffort,
          verifiedLiveOpenRouterIds,
          verifiedLiveGeminiIds,
          labOptions,
          signal: attemptController.signal,
          onReasoningToken: (delta) => {
            if (thinkingStartedAt === null) {
              thinkingStartedAt = Date.now();
              setIsStreamingThinking(true);
            }
            accReasoning += delta;
            thinkingDurationMs = Date.now() - thinkingStartedAt;
            updateConversation(convId, (c) => ({
              ...c,
              messages: c.messages.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      reasoning: accReasoning,
                      reasoningDurationMs: thinkingDurationMs,
                    }
                  : m
              ),
            }));
          },
          onContentToken: (delta) => {
            accContent += delta;
            const shouldSanitizeText =
              !labOptions || labOptions.outputFormat === 'text';

            if (shouldSanitizeText) {
              const formatted = formatAssistantMessage(accContent, accReasoning, {
                isStreaming: true,
              });
              const isOnlyLeakedMonologue =
                Boolean(formatted.extractedMonologue) &&
                !formatted.visibleContent;

              if (isOnlyLeakedMonologue) {
                if (thinkingStartedAt === null) {
                  thinkingStartedAt = Date.now();
                }
                thinkingDurationMs = Date.now() - thinkingStartedAt;
                setIsStreamingThinking(true);
              } else {
                if (
                  thinkingStartedAt !== null &&
                  thinkingDurationMs === undefined
                ) {
                  thinkingDurationMs = Date.now() - thinkingStartedAt;
                }
                setIsStreamingThinking(false);
              }

              updateConversation(convId, (c) => ({
                ...c,
                messages: c.messages.map((m) =>
                  m.id === assistantMsgId
                    ? {
                        ...m,
                        content: formatted.visibleContent,
                        reasoning: formatted.reasoning || undefined,
                        reasoningDurationMs: thinkingDurationMs,
                      }
                    : m
                ),
              }));
              return;
            }

            if (thinkingStartedAt !== null && thinkingDurationMs === undefined) {
              thinkingDurationMs = Date.now() - thinkingStartedAt;
            }
            setIsStreamingThinking(false);
            updateConversation(convId, (c) => ({
              ...c,
              messages: c.messages.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      content: accContent,
                      reasoningDurationMs: thinkingDurationMs,
                    }
                  : m
              ),
            }));
          },
          onToolCallsUpdate: (toolCalls) => {
            setIsStreamingThinking(false);
            updateConversation(convId, (c) => ({
              ...c,
              messages: c.messages.map((m) =>
                m.id === assistantMsgId ? { ...m, toolCalls } : m
              ),
            }));
          },
        });
        } catch (attemptError) {
          if (
            attemptController.signal.reason instanceof DOMException &&
            attemptController.signal.reason.name === 'TimeoutError'
          ) {
            throw new ApiRequestError({
              status: 408,
              title: '408 Request Timeout',
              detail: 'The provider did not complete within 90 seconds. Automatic failover may try another configured provider.',
            });
          }
          throw attemptError;
        } finally {
          window.clearTimeout(timeoutId);
          controller.signal.removeEventListener('abort', abortAttempt);
        }

        const shouldSanitizeText =
          !labOptions || labOptions.outputFormat === 'text';
        const finalFormatted =
          shouldSanitizeText && accContent
            ? formatAssistantMessage(accContent, accReasoning, {
                isStreaming: false,
              })
            : null;

        if (thinkingStartedAt !== null) {
          thinkingDurationMs = Date.now() - thinkingStartedAt;
        }

        if (thinkingStartedAt !== null || finalFormatted) {
          updateConversation(convId, (c) => ({
            ...c,
            messages: c.messages.map((m) =>
              m.id === assistantMsgId
                ? {
                    ...m,
                    ...(finalFormatted
                      ? {
                          content: finalFormatted.visibleContent,
                          reasoning: finalFormatted.reasoning || undefined,
                        }
                      : {}),
                    ...(thinkingStartedAt !== null
                      ? { reasoningDurationMs: thinkingDurationMs }
                      : {}),
                  }
                : m
            ),
          }));
        }
      };

      try {
        await runSingleAttempt(provider, modelId);
      } catch (err) {
        if (controller.signal.aborted) {
          return true;
        }

        const apiErr =
          err instanceof ApiRequestError
            ? err
            : new ApiRequestError({
                title: 'Network Error',
                detail:
                  err instanceof Error
                    ? err.message
                    : 'Request failed unexpectedly.',
              });

        // Remember billing-blocked primary targets for this session so future auto-failovers skip them
        if (apiErr.status === 403) {
          sessionBlockedTargetsRef.current.add(`${provider}:${modelId}`);
          if (apiErr.isBillingForbidden || provider === 'gemini') {
            sessionBlockedTargetsRef.current.add(`provider:${provider}`);
          }
        }

        if (settings.autoFailover && apiErr.isFailoverEligible) {
          const requiresVision = messagesToSend.some(
            (m) => m.attachments && m.attachments.length > 0
          );
          const candidates = getFailoverCandidates(
            provider,
            modelId,
            keys,
            liveOpenRouterModels,
            requiresVision,
            liveGeminiModels,
            hasBuiltInGeminiKey,
            sessionBlockedTargetsRef.current
          );

          if (candidates.length > 0) {
            let lastFailoverErr: ApiRequestError | null = null;
            let attemptedCount = 0;

            for (const candidate of candidates.slice(0, 6)) {
              const providerBlockKey = `provider:${candidate.provider}`;
              const modelBlockKey = `${candidate.provider}:${candidate.modelId}`;
              if (
                sessionBlockedTargetsRef.current.has(providerBlockKey) ||
                sessionBlockedTargetsRef.current.has(modelBlockKey)
              ) {
                continue;
              }

              attemptedCount += 1;
              pushToast(
                'warning',
                tRef.current.toasts.autoFailoverTitle(apiErr.status),
                tRef.current.toasts.autoFailoverMsg(
                  modelId,
                  apiErr.status,
                  candidate.modelId,
                  candidate.provider === 'gemini'
                    ? 'Gemini Free'
                    : 'OpenRouter :free'
                )
              );
              if (requiresVision && !candidate.supportsVision) {
                pushToast(
                  'warning',
                  tRef.current.composer.visionWarningTitle,
                  tRef.current.toasts.autoFailoverTextOnlyWarning(
                    candidate.modelId
                  )
                );
              }

              try {
                await runSingleAttempt(
                  candidate.provider,
                  candidate.modelId,
                  modelId
                );
                return true;
              } catch (retryErr) {
                if (controller.signal.aborted) return true;
                const finalErr =
                  retryErr instanceof ApiRequestError
                    ? retryErr
                    : new ApiRequestError({
                        title: 'Failover Failed',
                        detail:
                          retryErr instanceof Error
                            ? retryErr.message
                            : 'Fallback model also failed.',
                      });

                if (finalErr.status === 403) {
                  // Treat 403 (e.g., billing required) as unavailable for this session and try the next candidate
                  sessionBlockedTargetsRef.current.add(modelBlockKey);
                  if (
                    finalErr.isBillingForbidden ||
                    candidate.provider === 'gemini'
                  ) {
                    sessionBlockedTargetsRef.current.add(providerBlockKey);
                  }
                  lastFailoverErr = finalErr;
                  continue;
                }

                if (finalErr.isFailoverEligible) {
                  lastFailoverErr = finalErr;
                  continue;
                }

                lastFailoverErr = finalErr;
                break;
              }
            }

            if (attemptedCount > 0 && lastFailoverErr) {
              const displayedErr = lastFailoverErr;
              updateConversation(convId, (c) => ({
                ...c,
                messages: c.messages.map((m) =>
                  m.id === assistantMsgId
                    ? {
                        ...m,
                        error: {
                          status: displayedErr.status,
                          title: `${displayedErr.title} (after failover)`,
                          detail: displayedErr.detail,
                        },
                      }
                    : m
                ),
              }));
              return true;
            }
          }
        }

        updateConversation(convId, (c) => ({
          ...c,
          messages: c.messages.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  error: {
                    status: apiErr.status,
                    title: apiErr.title,
                    detail: apiErr.detail,
                  },
                }
              : m
          ),
        }));
      } finally {
        setIsStreaming(false);
        setStreamingMessageId(null);
        setIsStreamingThinking(false);
        abortControllerRef.current = null;
      }

      return true;
    },
    [
      hasBuiltInGeminiKey,
      keys,
      labConfig,
      liveGeminiModels,
      liveOpenRouterModels,
      openVault,
      pushToast,
      recordOpenRouterCall,
      settings.autoFailover,
      settings.replyInBurmese,
      settings.trimOldTurns,
      updateConversation,
      verifiedLiveGeminiIds,
      verifiedLiveOpenRouterIds,
    ]
  );

  // Multi-turn tool execution follow-up handler (appends role: "tool" results and calls model)
  const handleSubmitToolResults = useCallback(
    async (assistantMsgId: string, results: SubmittedToolResult[]) => {
      if (isStreaming || results.length === 0) return;

      const idx = activeConversation.messages.findIndex(
        (m) => m.id === assistantMsgId
      );
      if (idx === -1) return;

      const baseHistory = activeConversation.messages.slice(0, idx + 1);
      const toolMessages: ChatMessage[] = results.map((res) => ({
        id: generateId(),
        role: 'tool',
        toolCallId: res.toolCallId,
        toolName: res.toolName,
        content: res.content,
        createdAt: Date.now(),
      }));

      const nextHistory = [...baseHistory, ...toolMessages];
      updateConversation(activeConversation.id, (c) => ({
        ...c,
        updatedAt: Date.now(),
        messages: nextHistory,
      }));

      await executeCompletion(
        activeConversation.id,
        nextHistory,
        activeConversation.provider,
        activeConversation.modelId,
        activeConversation.systemPrompt,
        activeConversation.reasoningEffort
      );
    },
    [activeConversation, executeCompletion, isStreaming, updateConversation]
  );

  const handleSend = useCallback(async () => {
    const trimmed = promptText.trim();
    if ((!trimmed && attachments.length === 0) || isStreaming) return;

    const provider = activeConversation.provider;
    const hasProviderAuth =
      provider === 'openrouter'
        ? Boolean(keys.openrouter.trim())
        : Boolean(keys.gemini.trim()) || hasBuiltInGeminiKey;
    if (!hasProviderAuth) {
      openVault(
        provider,
        tRef.current.vault.promptMissingKey(
          provider === 'openrouter' ? 'OpenRouter' : 'Google Gemini',
          activeConversation.modelId
        )
      );
      return;
    }

    const userMessage: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: trimmed,
      createdAt: Date.now(),
      attachments: attachments.length > 0 ? [...attachments] : undefined,
    };

    const nextHistory = [...activeConversation.messages, userMessage];
    const shouldRename =
      activeConversation.messages.length === 0 &&
      activeConversation.title === 'New Session';
    const nextTitle = shouldRename
      ? (trimmed || 'Image Analysis').slice(0, 48) +
        ((trimmed || '').length > 48 ? '...' : '')
      : activeConversation.title;

    updateConversation(activeConversation.id, (c) => ({
      ...c,
      title: nextTitle,
      updatedAt: Date.now(),
      messages: nextHistory,
    }));

    setPromptText('');
    setAttachments([]);

    await executeCompletion(
      activeConversation.id,
      nextHistory,
      activeConversation.provider,
      activeConversation.modelId,
      activeConversation.systemPrompt,
      activeConversation.reasoningEffort
    );
  }, [
    activeConversation,
    attachments,
    executeCompletion,
    hasBuiltInGeminiKey,
    isStreaming,
    keys.gemini,
    keys.openrouter,
    openVault,
    promptText,
    updateConversation,
  ]);

  const handleRegenerate = useCallback(async () => {
    if (isStreaming) return;
    const msgs = activeConversation.messages;
    if (msgs.length === 0) return;

    let cutIdx = msgs.length - 1;
    while (cutIdx >= 0 && msgs[cutIdx].role === 'assistant') {
      cutIdx--;
    }
    if (cutIdx < 0) return;

    const historyUpToUser = msgs.slice(0, cutIdx + 1);
    await executeCompletion(
      activeConversation.id,
      historyUpToUser,
      activeConversation.provider,
      activeConversation.modelId,
      activeConversation.systemPrompt,
      activeConversation.reasoningEffort
    );
  }, [activeConversation, executeCompletion, isStreaming]);

  const handleStopGeneration = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  const hasOpenModal =
    isCommandPaletteOpen ||
    isShortcutsOpen ||
    isAboutOpen ||
    isBundleModalOpen ||
    isVaultOpen ||
    isDirectoryOpen ||
    isSidebarOpenMobile;

  const handleEscapeShortcut = useCallback(() => {
    if (isCommandPaletteOpen) {
      setIsCommandPaletteOpen(false);
      return;
    }
    if (isShortcutsOpen) {
      setIsShortcutsOpen(false);
      return;
    }
    if (isAboutOpen) {
      setIsAboutOpen(false);
      return;
    }
    if (isBundleModalOpen) {
      setIsBundleModalOpen(false);
      return;
    }
    if (isVaultOpen) {
      setIsVaultOpen(false);
      setVaultPromptNotice(null);
      return;
    }
    if (isDirectoryOpen) {
      setIsDirectoryOpen(false);
      return;
    }
    if (isSidebarOpenMobile) {
      setIsSidebarOpenMobile(false);
      return;
    }
    if (isStreaming) {
      handleStopGeneration();
    }
  }, [
    handleStopGeneration,
    isAboutOpen,
    isBundleModalOpen,
    isCommandPaletteOpen,
    isDirectoryOpen,
    isShortcutsOpen,
    isSidebarOpenMobile,
    isStreaming,
    isVaultOpen,
  ]);

  useKeyboardShortcuts({
    hasOpenModal,
    isStreaming,
    onToggleCommandPalette: () => {
      setIsCommandPaletteOpen((prev) => {
        const next = !prev;
        if (next) setIsShortcutsOpen(false);
        return next;
      });
    },
    onNewChat: handleNewChat,
    onToggleShortcutsHelp: () => {
      setIsShortcutsOpen((prev) => {
        const next = !prev;
        if (next) setIsCommandPaletteOpen(false);
        return next;
      });
    },
    onEscapeAction: handleEscapeShortcut,
  });

  const handleSwitchStandardChat = useCallback(() => {
    setShowLabPanel(false);
    setLabConfig((prev) => ({
      ...prev,
      enabled: false,
      outputFormat: 'text',
      toolsEnabled: false,
    }));
  }, []);

  const handleOpenLabMode = useCallback(() => {
    setShowLabPanel(true);
    setLabConfig((prev) => ({ ...prev, enabled: true }));
  }, []);

  const effectiveSystemPromptForEstimate = useMemo(
    () =>
      buildEffectiveSystemPrompt(
        activeConversation.systemPrompt,
        settings.replyInBurmese
      ),
    [activeConversation.systemPrompt, settings.replyInBurmese]
  );

  const estimatedTokens = useMemo(
    () =>
      estimateConversationTokens(
        effectiveSystemPromptForEstimate,
        activeConversation.messages,
        promptText,
        attachments
      ),
    [
      activeConversation.messages,
      attachments,
      effectiveSystemPromptForEstimate,
      promptText,
    ]
  );

  const contextUsagePct = Math.min(
    100,
    Math.round((estimatedTokens / Math.max(1, activeModel.contextLength)) * 100)
  );

  const hasOpenRouterKey = Boolean(keys.openrouter.trim());
  const hasGeminiKey = Boolean(keys.gemini.trim()) || hasBuiltInGeminiKey;

  const lastAssistantId = useMemo(() => {
    for (let i = activeConversation.messages.length - 1; i >= 0; i--) {
      if (activeConversation.messages[i].role === 'assistant') {
        return activeConversation.messages[i].id;
      }
    }
    return null;
  }, [activeConversation.messages]);

  const reasoningOptions: Array<{ value: ReasoningEffort; label: string }> = [
    { value: 'off', label: t.composer.reasoningOff },
    { value: 'low', label: t.composer.reasoningLow },
    { value: 'medium', label: t.composer.reasoningMed },
    { value: 'high', label: t.composer.reasoningHigh },
  ];

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#090D16] text-slate-100">
      {/* Left Sidebar */}
      <StudioSidebar
        isOpenMobile={isSidebarOpenMobile}
        onCloseMobile={() => setIsSidebarOpenMobile(false)}
        conversations={conversations}
        activeConversationId={activeConversation.id}
        activeModel={activeModel}
        liveOpenRouterCount={liveOpenRouterModels.length}
        isLoadingModels={isLoadingModels}
        hasOpenRouterKey={hasOpenRouterKey}
        settings={settings}
        openRouterRpm={openRouterRpm}
        quota={quota}
        quotaError={quotaError}
        isCheckingQuota={isCheckingQuota}
        onNewChat={handleNewChat}
        onSelectConversation={(id) => {
          if (isStreaming) abortControllerRef.current?.abort();
          setActiveConversationId(id);
        }}
        onDeleteConversation={handleDeleteConversation}
        onOpenModelDirectory={() => setIsDirectoryOpen(true)}
        onRefreshModels={() => void handleRefreshModels(false)}
        onToggleAutoFailover={() =>
          setSettings((s) => ({ ...s, autoFailover: !s.autoFailover }))
        }
        onCheckQuota={() => void handleCheckQuota()}
        onOpenExportBundle={() => openBundleModal('export')}
        onExportMarkdown={handleExportMarkdown}
        onOpenImportBundle={() => openBundleModal('import')}
      />

      {/* Main Studio Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Studio Header Bar */}
        <header className="flex items-center justify-between gap-2 border-b border-slate-800/90 bg-[#0B101B] px-3 py-2.5 sm:gap-3 sm:px-4">
          {/* Left: Mobile Menu + Active Model Breadcrumb & Privacy / Zero-Cost Info */}
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setIsSidebarOpenMobile(true)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
              aria-label={t.header.openSidebar}
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm leading-relaxed">
                <button
                  type="button"
                  onClick={() => setIsDirectoryOpen(true)}
                  className="font-display font-semibold text-white hover:text-sky-300 transition-colors truncate max-w-[200px] sm:max-w-xs text-left"
                  title={t.header.changeFreeModel}
                >
                  {activeModel.name}
                </button>
                <span className="hidden sm:inline text-slate-600" aria-hidden="true">
                  /
                </span>
                <span className="hidden sm:inline font-mono text-xs text-slate-400 truncate max-w-[200px]">
                  {activeModel.id}
                </span>
                <span className="hidden md:inline text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span
                  className="hidden md:inline-flex items-center gap-1 text-xs leading-relaxed text-emerald-400 whitespace-nowrap shrink-0"
                  title={t.header.zeroCostLock}
                >
                  <Lock className="h-3 w-3 shrink-0" />
                  <span>{t.header.zeroCostLockShort}</span>
                </span>
              </div>

              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] leading-relaxed text-slate-400 truncate">
                {activeModel.privacyTier === 'zdr' ? (
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                ) : activeModel.privacyTier === 'no-training' ? (
                  <Info className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400/90" />
                )}
                <span
                  className={`truncate ${
                    activeModel.privacyTier === 'zdr'
                      ? 'text-emerald-300/90'
                      : activeModel.privacyTier === 'no-training'
                        ? 'text-sky-300/90'
                        : 'text-amber-300/85'
                  }`}
                >
                  {t.privacy[activeModel.privacyTier]}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Command Palette + Shortcuts + Bundle + Language + API Keys */}
          <div className="flex items-center gap-1 shrink-0 sm:gap-2">
            <button
              type="button"
              onClick={() => setIsCommandPaletteOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-700/90 bg-[#0F1623] px-2 py-1.5 text-xs leading-relaxed font-medium text-slate-300 transition-colors hover:border-sky-500/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 whitespace-nowrap shrink-0 sm:gap-2 sm:px-3"
              title={t.header.commandPaletteTitle}
            >
              <Search className="h-3.5 w-3.5 text-sky-400 shrink-0" />
              <span className="hidden xl:inline">{t.header.commandPalette}</span>
              <kbd className="hidden sm:inline rounded border border-slate-700 bg-[#090D16] px-1.5 py-0.5 font-mono text-[10px] leading-none text-slate-400">
                {modKeyLabel}K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setIsShortcutsOpen(true)}
              className="hidden sm:inline-flex items-center justify-center rounded-full border border-slate-700/90 bg-[#0F1623] p-1.5 text-slate-300 transition-colors hover:border-sky-500/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 shrink-0"
              title={t.header.shortcutsTitle}
              aria-label={t.header.shortcutsTitle}
            >
              <Keyboard className="h-3.5 w-3.5 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => setIsAboutOpen(true)}
              className="inline-flex items-center justify-center rounded-full border border-slate-700/90 bg-[#0F1623] p-1.5 text-slate-300 transition-colors hover:border-sky-500/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 shrink-0"
              title={t.header.aboutTitle}
              aria-label={t.header.aboutTitle}
            >
              <Info className="h-3.5 w-3.5 text-sky-400" />
            </button>

            <button
              type="button"
              onClick={() => openBundleModal('export')}
              className="hidden items-center gap-1.5 rounded-full border border-slate-700/90 bg-[#0F1623] px-3 py-1.5 text-xs leading-relaxed font-medium text-slate-200 transition-colors hover:border-sky-500/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 whitespace-nowrap sm:inline-flex sm:shrink-0"
              title={t.header.backupBundleTitle}
            >
              <Package className="h-3.5 w-3.5 text-sky-400 shrink-0" />
              <span className="hidden md:inline">{t.header.backupBundle}</span>
            </button>

            <div
              className="inline-flex items-center rounded-full border border-slate-700/90 bg-[#090D16] p-0.5"
              role="group"
              aria-label={t.header.languageLabel}
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                aria-pressed={lang === 'en'}
                className={`rounded-full px-2 py-1 text-xs leading-relaxed font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 sm:px-2.5 ${
                  lang === 'en'
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('my')}
                aria-pressed={lang === 'my'}
                className={`font-myanmar rounded-full px-2 py-1 text-xs leading-relaxed font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 sm:px-2.5 ${
                  lang === 'my'
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                မြန်မာ
              </button>
            </div>

            <button
              type="button"
              onClick={() => openVault(null, null)}
              className="inline-flex items-center gap-1 rounded-full border border-slate-700/90 bg-[#0F1623] px-2 py-1.5 text-xs leading-relaxed font-medium text-slate-200 transition-colors hover:border-sky-500/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 whitespace-nowrap shrink-0 sm:gap-2.5 sm:px-3.5"
              title={t.header.manageApiKeysTitle}
            >
              <KeyRound className="h-3.5 w-3.5 text-sky-400 shrink-0" />
              <span className="hidden sm:inline">{t.header.apiKeys}</span>
              <span className="hidden sm:inline h-3 w-px bg-slate-700" aria-hidden="true" />
              <span className="hidden items-center gap-1.5 sm:inline-flex">
                <span
                  className={`h-2 w-2 rounded-full ${
                    hasOpenRouterKey ? 'bg-emerald-400' : 'bg-slate-600'
                  }`}
                  aria-hidden="true"
                />
                <span className={hasOpenRouterKey ? 'text-slate-200' : 'text-slate-500'}>
                  OR
                </span>
              </span>
              <span className="hidden items-center gap-1.5 sm:inline-flex">
                <span
                  className={`h-2 w-2 rounded-full ${
                    hasGeminiKey ? 'bg-emerald-400' : 'bg-slate-600'
                  }`}
                  aria-hidden="true"
                />
                <span className={hasGeminiKey ? 'text-slate-200' : 'text-slate-500'}>
                  Gemini
                </span>
              </span>
            </button>
          </div>
        </header>

        {/* Pinned Quick-Select Presets Bar */}
        <QuickPresetsBar
          activeProvider={activeConversation.provider}
          activeModelId={activeConversation.modelId}
          liveGeminiModels={liveGeminiModels}
          onSelectPreset={handleSelectModel}
        />

        {/* Chat Stream Viewport */}
        <main className="flex-1 overflow-y-auto">
          {activeConversation.messages.length === 0 ? (
            <div className="mx-auto flex h-full max-w-3xl flex-col justify-center px-6 py-10">
              <div className="space-y-3">
                <h1 className="font-display text-2xl sm:text-3xl leading-snug font-semibold tracking-tight text-white [text-wrap:balance]">
                  {t.chat.emptyHeadline}
                </h1>
                <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
                  {t.chat.emptySubheadPrefix}{' '}
                  <code className="font-mono text-slate-300">:free</code>{' '}
                  {t.chat.emptySubheadSuffix}
                </p>
              </div>

              {/* Active Model Summary Strip */}
              <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-slate-800/80 py-3 text-xs leading-relaxed text-slate-400">
                <span>
                  {t.chat.activeLabel}:{' '}
                  <strong className="font-mono font-medium text-slate-200">
                    {activeModel.id}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {formatContextLength(activeModel.contextLength)}{' '}
                  {t.chat.contextLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {activeModel.supportsVision
                    ? t.chat.textAndVision
                    : t.chat.textAndCode}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {t.chat.failoverLabel}:{' '}
                  {settings.autoFailover ? t.chat.enabled : t.chat.disabled}
                </span>
              </div>

              {/* Missing Key Quick Action */}
              {!hasOpenRouterKey && !hasGeminiKey && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-xs leading-relaxed text-sky-100">
                  <span>{t.chat.noKeysBanner}</span>
                  <button
                    type="button"
                    onClick={() => openVault(activeConversation.provider, null)}
                    className="rounded-md bg-sky-500 px-3 py-1.5 text-xs leading-relaxed font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
                  >
                    {t.chat.configureVaultCta}
                  </button>
                </div>
              )}

              {/* Developer Starter Prompts */}
              <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {t.chat.starters.map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => {
                      setPromptText(item.prompt);
                      textareaRef.current?.focus();
                    }}
                    className="rounded-lg border border-slate-800 bg-[#0D1422] p-3.5 text-left transition-colors hover:border-slate-700 hover:bg-[#11192A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                  >
                    <div className="text-xs leading-relaxed font-semibold text-slate-100">
                      {item.title}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-400">
                      {item.prompt}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="pb-6">
              {activeConversation.messages.map((msg, msgIdx) => {
                const toolCallIds = new Set(
                  (msg.toolCalls ?? []).map((tc) => tc.id)
                );
                const toolResultsAlreadySubmitted =
                  toolCallIds.size > 0 &&
                  activeConversation.messages
                    .slice(msgIdx + 1)
                    .some(
                      (later) =>
                        later.role === 'tool' &&
                        Boolean(later.toolCallId && toolCallIds.has(later.toolCallId))
                    );

                return (
                  <ChatMessageItem
                    key={msg.id}
                    message={msg}
                    isStreaming={isStreaming && msg.id === streamingMessageId}
                    isStreamingThinking={
                      isStreamingThinking && msg.id === streamingMessageId
                    }
                    isLastAssistant={msg.id === lastAssistantId}
                    activeSchemaText={labConfig.jsonSchemaText}
                    activeToolsJsonText={labConfig.toolsJsonText}
                    toolResultsAlreadySubmitted={toolResultsAlreadySubmitted}
                    onOpenVault={() =>
                      openVault(activeConversation.provider, null)
                    }
                    onSwitchToOpenRouterFree={() => {
                      handleSelectModel('openrouter', DEFAULT_MODEL_ID);
                      if (!keys.openrouter.trim()) {
                        openVault(
                          'openrouter',
                          tRef.current.vault.promptMissingKey(
                            'OpenRouter',
                            DEFAULT_MODEL_ID
                          )
                        );
                      }
                    }}
                    onRegenerate={() => void handleRegenerate()}
                    onSubmitToolResults={(results) =>
                      void handleSubmitToolResults(msg.id, results)
                    }
                  />
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          )}
        </main>

        {/* Bottom Prompt Composer */}
        <footer className="border-t border-slate-800/90 bg-[#0B101B] px-4 py-3">
          <div className="mx-auto max-w-4xl space-y-2.5">
            {/* Collapsible Structured JSON & Tool-Calling Lab Panel */}
            {showLabPanel && (
              <LabModePanel
                config={labConfig}
                activeProvider={activeConversation.provider}
                onChange={(next) => setLabConfig({ ...next, enabled: true })}
                onClose={() => {
                  setShowLabPanel(false);
                  setLabConfig((prev) => ({ ...prev, enabled: false }));
                }}
              />
            )}

            {/* Collapsible System Prompt Drawer with Saveable Presets */}
            {showSystemPrompt && (
              <SystemPromptPanel
                systemPrompt={activeConversation.systemPrompt}
                activeModelId={activeConversation.modelId}
                activeProvider={activeConversation.provider}
                replyInBurmese={settings.replyInBurmese}
                presets={systemPresets}
                selectedPresetId={selectedPresetId}
                onChangeSystemPrompt={(val) =>
                  updateConversation(activeConversation.id, (c) => ({
                    ...c,
                    systemPrompt: val,
                  }))
                }
                onLoadPreset={handleLoadSystemPreset}
                onSaveNewPreset={handleSaveNewSystemPreset}
                onUpdatePreset={handleUpdateSystemPreset}
                onDeletePreset={handleDeleteSystemPreset}
                onRestoreDefaults={handleRestoreDefaultPresets}
                onClose={() => setShowSystemPrompt(false)}
              />
            )}

            {/* Non-blocking Image Upload Rejection Alert Banner */}
            {attachmentAlert && (
              <div
                role="alert"
                className="flex items-start justify-between gap-2.5 rounded-lg border border-red-500/35 bg-red-950/40 px-3.5 py-2.5 text-xs leading-relaxed text-red-200"
              >
                <div className="flex items-start gap-2 min-w-0">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  <span>{attachmentAlert}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setAttachmentAlert(null)}
                  className="rounded p-0.5 text-red-300 hover:bg-red-900/50 hover:text-white shrink-0"
                  aria-label={t.vault.close}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Text-Only Model Vision Warning + One-Click Vision Free Model Switcher */}
            {attachments.length > 0 && !activeModel.supportsVision && (
              <div className="rounded-lg border border-amber-500/35 bg-amber-950/30 px-3.5 py-2.5 text-xs leading-relaxed space-y-2">
                <div className="flex items-start gap-2 text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <div className="min-w-0">
                    <div className="font-semibold text-amber-100">
                      {t.composer.visionWarningTitle}
                    </div>
                    <p className="text-amber-200/90">
                      {t.composer.visionWarningBody}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 pl-6">
                  {VISION_PRIORITY_MODELS.map((vm) => (
                    <button
                      key={`${vm.provider}:${vm.modelId}`}
                      type="button"
                      onClick={() => handleSelectModel(vm.provider, vm.modelId)}
                      className="rounded-md border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[11px] leading-relaxed font-medium text-amber-100 transition-colors hover:bg-amber-500/25 whitespace-nowrap"
                      title={vm.modelId}
                    >
                      {vm.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Pending Image Attachments Thumbnail Previews */}
            {attachments.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="relative flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0F1623] p-1.5 pr-7"
                  >
                    <img
                      src={att.dataUrl}
                      alt={att.name}
                      referrerPolicy="no-referrer"
                      className="h-11 w-11 rounded object-cover border border-slate-800"
                    />
                    <div className="min-w-0 max-w-[140px]">
                      <div className="truncate text-xs text-slate-200">
                        {att.name}
                      </div>
                      {att.sizeBytes ? (
                        <div className="font-mono text-[10px] text-slate-400 tabular-nums">
                          {formatFileSize(att.sizeBytes)}
                        </div>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAttachments((prev) =>
                          prev.filter((item) => item.id !== att.id)
                        );
                        setAttachmentAlert(null);
                      }}
                      className="absolute top-1 right-1 rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                      aria-label={`Remove attachment ${att.name}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Main Textarea + Drag-and-Drop / Paste Zone + Controls Bar */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                if (!isDragOverComposer) setIsDragOverComposer(true);
              }}
              onDragLeave={(e) => {
                if (e.currentTarget === e.target) {
                  setIsDragOverComposer(false);
                }
              }}
              onDrop={handleComposerDrop}
              className={`relative rounded-xl border bg-[#0F1623] transition-colors ${
                isDragOverComposer
                  ? 'border-sky-400 bg-sky-950/25 ring-2 ring-sky-400/40'
                  : 'border-slate-700/80 focus-within:border-sky-500/70'
              }`}
            >
              {isDragOverComposer && (
                <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-sky-950/80 backdrop-blur-[1px]">
                  <div className="flex items-center gap-2 text-xs leading-relaxed font-medium text-sky-200">
                    <ImagePlus className="h-4 w-4 text-sky-400" />
                    <span>{t.composer.dropImagesHint}</span>
                  </div>
                </div>
              )}

              <textarea
                ref={textareaRef}
                rows={2}
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                onPaste={handleComposerPaste}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSend();
                  }
                }}
                placeholder={t.composer.messagePlaceholder(activeModel.name)}
                className="w-full resize-none bg-transparent px-4 pt-3 pb-2 text-sm leading-relaxed text-slate-100 placeholder-slate-500 focus:outline-none max-h-48"
              />

              {/* Composer Controls Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 px-3 py-2">
                <div className="flex flex-wrap items-center gap-2">
                  {/* System Prompt & Presets Toggle */}
                  <button
                    type="button"
                    onClick={() => setShowSystemPrompt((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs leading-relaxed font-medium transition-colors whitespace-nowrap ${
                      showSystemPrompt
                        ? 'bg-slate-800 text-sky-300'
                        : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                    }`}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
                    <span>{t.composer.systemPromptShort}</span>
                    {showSystemPrompt ? (
                      <ChevronUp className="h-3 w-3 shrink-0" />
                    ) : (
                      <ChevronDown className="h-3 w-3 shrink-0" />
                    )}
                  </button>

                  {/* Structured JSON & Tool-Calling Lab Mode Toggle */}
                  <button
                    type="button"
                    onClick={() => {
                      const nextOpen = !showLabPanel;
                      setShowLabPanel(nextOpen);
                      setLabConfig((prev) => ({ ...prev, enabled: nextOpen }));
                    }}
                    title={t.lab.labButtonTooltip}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs leading-relaxed font-medium transition-colors whitespace-nowrap ${
                      showLabPanel ||
                      labConfig.outputFormat !== 'text' ||
                      labConfig.toolsEnabled
                        ? 'border-sky-500/45 bg-sky-500/12 text-sky-300'
                        : 'border-slate-800 bg-[#090D16] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <FlaskConical className="h-3.5 w-3.5 shrink-0" />
                    <span>{t.lab.labButtonLabel}</span>
                    {(labConfig.outputFormat !== 'text' ||
                      labConfig.toolsEnabled) && (
                      <span className="font-mono text-[10px] text-emerald-400">
                        {[
                          labConfig.outputFormat !== 'text'
                            ? labConfig.outputFormat
                            : null,
                          labConfig.toolsEnabled ? 'tools' : null,
                        ]
                          .filter(Boolean)
                          .join('+')}
                      </span>
                    )}
                  </button>

                  {/* Image Upload for Vision Models */}
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    disabled={attachments.length >= MAX_IMAGES_PER_MESSAGE}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs leading-relaxed font-medium text-slate-400 transition-colors hover:bg-slate-800/70 hover:text-slate-200 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                    title={t.composer.attachImageTitle}
                  >
                    <ImagePlus className="h-3.5 w-3.5 shrink-0" />
                    <span className="hidden sm:inline">
                      {t.composer.attachImage}
                    </span>
                    {attachments.length > 0 && (
                      <span className="font-mono text-[10px] text-sky-300 tabular-nums">
                        {attachments.length}/{MAX_IMAGES_PER_MESSAGE}
                      </span>
                    )}
                  </button>
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      handleImageFilesSelected(e.target.files);
                      e.target.value = '';
                    }}
                  />

                  <span className="hidden sm:inline h-3.5 w-px bg-slate-800" />

                  {/* Reasoning Effort Segmented Selector */}
                  <div
                    className="inline-flex items-center gap-1.5"
                    title={`${t.composer.reasoningEffort} (reasoning_effort / reasoning.effort)`}
                  >
                    <span className="hidden md:inline text-[11px] leading-relaxed text-slate-500">
                      {t.composer.reasoningEffort}:
                    </span>
                    <div className="flex items-center rounded-md border border-slate-800 bg-[#090D16] p-0.5">
                      {reasoningOptions.map((opt) => {
                        const active =
                          activeConversation.reasoningEffort === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() =>
                              updateConversation(activeConversation.id, (c) => ({
                                ...c,
                                reasoningEffort: opt.value,
                              }))
                            }
                            className={`rounded px-2 py-1 text-[11px] leading-relaxed font-medium transition-colors whitespace-nowrap ${
                              active
                                ? 'bg-slate-800 text-sky-300'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Trim Old Turns Toggle */}
                  <button
                    type="button"
                    onClick={() =>
                      setSettings((s) => ({
                        ...s,
                        trimOldTurns: !s.trimOldTurns,
                      }))
                    }
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] leading-relaxed font-medium transition-colors whitespace-nowrap ${
                      settings.trimOldTurns
                        ? 'border-sky-500/40 bg-sky-500/10 text-sky-300'
                        : 'border-slate-800 bg-[#090D16] text-slate-400 hover:text-slate-200'
                    }`}
                    title={t.composer.trimOldTurnsTooltip}
                  >
                    <Scissors className="h-3 w-3 shrink-0" />
                    <span>{t.composer.trimOldTurns}</span>
                  </button>

                  {/* Optional "Always reply in Burmese" Quick-Toggle */}
                  <label
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] leading-relaxed font-medium transition-colors whitespace-nowrap select-none ${
                      settings.replyInBurmese
                        ? 'border-emerald-500/45 bg-emerald-500/12 text-emerald-300'
                        : 'border-slate-800 bg-[#090D16] text-slate-400 hover:text-slate-200'
                    }`}
                    title={t.composer.replyInBurmeseTooltip}
                  >
                    <input
                      type="checkbox"
                      checked={settings.replyInBurmese}
                      onChange={() =>
                        setSettings((s) => ({
                          ...s,
                          replyInBurmese: !s.replyInBurmese,
                        }))
                      }
                      className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-900 accent-emerald-500 cursor-pointer"
                    />
                    <Languages className="h-3 w-3 shrink-0" />
                    <span>{t.composer.replyInBurmese}</span>
                  </label>
                </div>

                {/* Right: Context Token Estimator + Primary Send / Stop Button */}
                <div className="flex items-center gap-3 ml-auto">
                  <div
                    className="flex items-center gap-2 text-[11px] text-slate-400"
                    title={t.composer.tokenEstimatorTooltip}
                  >
                    <span className="font-mono tabular-nums whitespace-nowrap">
                      ~{estimatedTokens.toLocaleString()} /{' '}
                      {formatContextLength(activeModel.contextLength)}
                    </span>
                    <div className="hidden sm:block h-1.5 w-14 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full ${
                          contextUsagePct >= 85
                            ? 'bg-red-500'
                            : contextUsagePct >= 65
                              ? 'bg-amber-500'
                              : 'bg-sky-500'
                        }`}
                        style={{ width: `${contextUsagePct}%` }}
                      />
                    </div>
                  </div>

                  {isStreaming ? (
                    <button
                      type="button"
                      onClick={handleStopGeneration}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-red-500/90 px-3.5 py-1.5 text-xs leading-relaxed font-semibold text-white transition-colors hover:bg-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 whitespace-nowrap"
                    >
                      <Square className="h-3.5 w-3.5 fill-current shrink-0" />
                      <span>{t.composer.stopGenerating}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleSend()}
                      disabled={!promptText.trim() && attachments.length === 0}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs leading-relaxed font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 whitespace-nowrap"
                    >
                      <span>{t.composer.send}</span>
                      <ArrowUp className="h-3.5 w-3.5 shrink-0" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </footer>
      </div>

      {/* API Key Vault Modal */}
      <ApiKeyVaultModal
        isOpen={isVaultOpen}
        initialFocusProvider={vaultFocusProvider}
        promptNotice={vaultPromptNotice}
        keys={keys}
        hasBuiltInGeminiKey={hasBuiltInGeminiKey}
        onSaveKeys={handleSaveKeys}
        onOpenRouterQuotaUpdated={(q) => {
          setQuota(q);
          setQuotaError(null);
        }}
        onGeminiModelsUpdated={handleApplyLiveGeminiModels}
        onClose={() => {
          setIsVaultOpen(false);
          setVaultPromptNotice(null);
        }}
      />

      {/* Searchable Zero-Cost Model Directory Modal */}
      <ModelDirectoryModal
        isOpen={isDirectoryOpen}
        activeProvider={activeConversation.provider}
        activeModelId={activeConversation.modelId}
        liveOpenRouterModels={liveOpenRouterModels}
        liveGeminiModels={liveGeminiModels}
        isLoadingModels={isLoadingModels}
        modelsError={modelsError}
        onRefreshModels={() => void handleRefreshModels(false)}
        onSelectModel={handleSelectModel}
        onClose={() => setIsDirectoryOpen(false)}
      />

      {/* Portable Backup Bundle Export / Import Modal */}
      <BundleTransferModal
        isOpen={isBundleModalOpen}
        initialTab={bundleModalTab}
        presets={systemPresets}
        toolsJsonText={labConfig.toolsJsonText}
        conversations={conversations}
        verifiedLiveOpenRouterIds={verifiedLiveOpenRouterIds}
        onExportComplete={({ presets: p, customTools: tools, conversations: chats }) => {
          pushToast(
            'success',
            tRef.current.bundle.toastExportTitle,
            tRef.current.bundle.toastExportMsg(p, tools, chats)
          );
        }}
        onApplyImport={handleApplyBundleImport}
        onClose={() => setIsBundleModalOpen(false)}
      />

      {/* Keyboard Shortcuts Cheatsheet Modal (Ctrl/Cmd+/) */}
      <ShortcutsHelpModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
      />

      {/* About & Free-Tier Architecture Info Modal */}
      <AboutArchitectureModal
        isOpen={isAboutOpen}
        hasOpenRouterKey={hasOpenRouterKey}
        hasGeminiKey={hasGeminiKey}
        liveOpenRouterCount={liveOpenRouterModels.length}
        liveGeminiCount={liveGeminiModels.length}
        presetsCount={systemPresets.length}
        conversationsCount={conversations.length}
        onOpenVault={() => openVault(null, null)}
        onClose={() => setIsAboutOpen(false)}
      />

      {/* Searchable Command Palette Modal (Ctrl/Cmd+K) */}
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        activeProvider={activeConversation.provider}
        activeModelId={activeConversation.modelId}
        liveOpenRouterModels={liveOpenRouterModels}
        liveGeminiModels={liveGeminiModels}
        systemPresets={systemPresets}
        selectedPresetId={selectedPresetId}
        isLabModeActive={
          showLabPanel ||
          labConfig.outputFormat !== 'text' ||
          labConfig.toolsEnabled
        }
        onSelectModel={handleSelectModel}
        onLoadPreset={handleLoadSystemPreset}
        onSwitchStandardChat={handleSwitchStandardChat}
        onOpenLabMode={handleOpenLabMode}
        onToggleSystemPrompt={() => setShowSystemPrompt((v) => !v)}
        onNewChat={handleNewChat}
        onOpenApiVault={() => openVault(null, null)}
        onOpenExportBundle={() => openBundleModal('export')}
        onOpenImportBundle={() => openBundleModal('import')}
        onOpenModelDirectory={() => setIsDirectoryOpen(true)}
        onRefreshModels={() => void handleRefreshModels(false)}
        onToggleLanguage={() => setLang(lang === 'en' ? 'my' : 'en')}
        onOpenShortcutsHelp={() => setIsShortcutsOpen(true)}
        onOpenAboutInfo={() => setIsAboutOpen(true)}
        onClose={() => setIsCommandPaletteOpen(false)}
      />

      {/* Toast Notification Stack */}
      {toasts.length > 0 && (
        <div
          className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2"
          aria-live="polite"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="pointer-events-auto flex items-start gap-2.5 rounded-lg border border-slate-700 bg-[#0F1623] p-3.5 shadow-xl"
            >
              {toast.type === 'success' && (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              )}
              {toast.type === 'warning' && (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              )}
              {toast.type === 'error' && (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              )}
              {toast.type === 'info' && (
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
              )}
              <div className="min-w-0 flex-1">
                <div className="text-xs leading-relaxed font-semibold text-slate-100">
                  {toast.title}
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                  {toast.message}
                </p>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-slate-200"
                aria-label={t.vault.close}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
