import type { PrivacyTier } from '../types/studio';

export type UiLanguage = 'en' | 'my';

export const UI_LANG_STORAGE_KEY = 'freeflow_ui_lang';

export const BURMESE_REPLY_DIRECTIVE =
  'Always respond clearly in natural Myanmar (Burmese) Unicode. Keep code blocks, technical identifiers, model slugs, JSON keys, and API endpoint URLs accurate and untranslated.';

export interface TranslationDictionary {
  sidebar: {
    newChat: string;
    newChatTitle: string;
    conversations: string;
    deleteConversation: string;
    exportChat: string;
    exportJsonTitle: string;
    exportMdTitle: string;
    import: string;
    importTitle: string;
    provider: string;
    model: string;
    refreshModels: string;
    syncing: string;
    liveFreeSuffix: string;
    autoFailoverMode: string;
    autoFailoverTooltip: string;
    quotaStatus: string;
    checkQuota: string;
    openRouterPace: string;
    paceCritical: string;
    paceWarning: string;
    freeDailyReqs: string;
    leftSuffix: string;
    keyTier: string;
    freeTierActive: string;
    verifiedKey: string;
    keyRateLimit: string;
    openRouterResetNote: string;
    checkQuotaHintKeySet: string;
    checkQuotaHintNoKey: string;
    geminiResetNote: string;
  };
  header: {
    openSidebar: string;
    changeFreeModel: string;
    zeroCostLockShort: string;
    zeroCostLock: string;
    backupBundle: string;
    backupBundleTitle: string;
    commandPalette: string;
    commandPaletteTitle: string;
    shortcutsTitle: string;
    aboutTitle: string;
    apiKeys: string;
    manageApiKeysTitle: string;
    languageLabel: string;
  };
  presets: {
    codingAgents: string;
    multimodal: string;
    geminiFree: string;
  };
  vault: {
    title: string;
    closeLabel: string;
    openRouterKeyLabel: string;
    getOpenRouterKey: string;
    geminiKeyLabel: string;
    getGeminiKey: string;
    connected: string;
    connectedVertexExpress: string;
    builtInGeminiActive: string;
    builtInGeminiBanner: string;
    geminiOverridePlaceholder: string;
    notSet: string;
    testConnection: string;
    clearKey: string;
    saveKeys: string;
    close: string;
    savedLocally: string;
    showKey: string;
    hideKey: string;
    securityNoteBeforeLocal: string;
    securityNoteMiddle: string;
    securityNoteOr: string;
    securityNoteAfter: string;
    securityNoteStorageWarning: string;
    promptMissingKey: (providerName: string, modelId: string) => string;
    promptQuotaNeedsKey: string;
    geminiKeyHintNonAiza: string;
    geminiKeyHintVertex: string;
  };
  directory: {
    title: string;
    subtitle: string;
    refreshModels: string;
    searchPlaceholder: string;
    filterAll: (count: number) => string;
    filterOpenRouter: string;
    filterGemini: string;
    filterVision: string;
    filterZdr: string;
    zeroCostLock: string;
    catalogErrorPrefix: string;
    catalogErrorFallback: string;
    emptyState: string;
    visionTag: string;
    liveVerified: string;
    ctxSuffix: string;
  };
  privacy: Record<PrivacyTier, string>;
  composer: {
    systemPrompt: string;
    systemPromptShort: string;
    hide: string;
    systemPromptPlaceholder: string;
    attachImage: string;
    attachImageTitle: string;
    dropImagesHint: string;
    visionWarningTitle: string;
    visionWarningBody: string;
    switchVisionLabel: string;
    maxImagesExceeded: (max: number) => string;
    imageTooLargeInline: (name: string) => string;
    unsupportedImageInline: (name: string) => string;
    messagePlaceholder: (modelName: string) => string;
    reasoningEffort: string;
    reasoningOff: string;
    reasoningLow: string;
    reasoningMed: string;
    reasoningHigh: string;
    trimOldTurns: string;
    trimOldTurnsTooltip: string;
    replyInBurmese: string;
    replyInBurmeseTooltip: string;
    replyInBurmeseActiveNote: string;
    tokenEstimatorTooltip: string;
    stopGenerating: string;
    send: string;
  };
  chat: {
    you: string;
    assistant: string;
    thinkingProcess: string;
    thinkingStreaming: string;
    tokensLabel: string;
    awaitingReasoning: string;
    streamingResponse: string;
    failoverFrom: (modelId: string) => string;
    copyCode: string;
    copied: string;
    copyResponse: string;
    copiedResponse: string;
    regenerate: string;
    retry: string;
    openVault: string;
    switchToOpenRouterFree: string;
    emptyHeadline: string;
    emptySubheadPrefix: string;
    emptySubheadSuffix: string;
    activeLabel: string;
    contextLabel: string;
    textAndVision: string;
    textAndCode: string;
    failoverLabel: string;
    enabled: string;
    disabled: string;
    noKeysBanner: string;
    configureVaultCta: string;
    starters: Array<{ title: string; prompt: string }>;
  };
  errors: {
    hint401: string;
    hint402: string;
    hint403: string;
    hint429: string;
    hint5xx: string;
  };
  toasts: {
    catalogSyncedTitle: string;
    catalogSyncedMsg: (count: number) => string;
    catalogFailedTitle: string;
    storageFailedTitle: string;
    storageFailedMsg: string;
    zeroCostLockTitle: string;
    zeroCostLockFallback: string;
    exportedJsonTitle: string;
    exportedJsonMsg: string;
    exportedMdTitle: string;
    exportedMdMsg: (title: string) => string;
    importFailedTitle: string;
    importReadError: string;
    importSuccessTitle: string;
    importSuccessMsg: (count: number) => string;
    unsupportedImageTitle: string;
    unsupportedImageMsg: (name: string) => string;
    imageTooLargeTitle: string;
    imageTooLargeMsg: (name: string) => string;
    contextTrimmedTitle: string;
    contextTrimmedMsg: (count: number, contextLabel: string) => string;
    autoFailoverTitle: (status?: number) => string;
    autoFailoverMsg: (
      fromModel: string,
      status: number | undefined,
      toModel: string,
      toProviderLabel: string
    ) => string;
    autoFailoverTextOnlyWarning: (toModel: string) => string;
    presetSavedTitle: string;
    presetSavedMsg: (name: string) => string;
    presetUpdatedTitle: string;
    presetUpdatedMsg: (name: string) => string;
    presetDeletedTitle: string;
    presetDeletedMsg: (name: string) => string;
    presetLoadedTitle: string;
    presetLoadedMsg: (name: string, modelId?: string) => string;
  };
  presetsPanel: {
    savedPresets: string;
    loadPresetHint: string;
    saveAsPreset: string;
    presetNamePlaceholder: string;
    linkCurrentModel: (modelId: string) => string;
    save: string;
    update: string;
    cancel: string;
    deletePreset: string;
    restoreDefaults: string;
    emptyPresets: string;
    editingPreset: (name: string) => string;
  };
  lab: {
    labButtonLabel: string;
    labButtonTooltip: string;
    tabJson: string;
    tabTools: string;
    outputFormatLabel: string;
    formatText: string;
    formatJsonObject: string;
    formatJsonSchema: string;
    schemaNameLabel: string;
    schemaEditorLabel: string;
    formatJsonBtn: string;
    resetSampleSchema: string;
    validSchema: string;
    jsonObjectNote: string;
    jsonSchemaNote: string;
    requireParamsActive: string;
    enableToolsLabel: string;
    toolsEditorLabel: string;
    loadBothStarters: string;
    addTimeTool: string;
    addQuotaTool: string;
    toolsReadyCount: (count: number) => string;
    toolsOpenRouterNote: string;
    inspectorTitle: string;
    validJson: string;
    invalidJson: string;
    schemaPassed: string;
    schemaFailed: (count: number) => string;
    extractedFenceNote: string;
    copyJson: string;
    copiedJson: string;
    downloadJson: string;
    toolCallsTitle: (count: number) => string;
    parsedArgs: string;
    rawArgs: string;
    malformedArgsWarning: string;
    invalidToolSchemaWarning: string;
    mockResultLabel: string;
    runSampleMock: string;
    sendToolResults: string;
    toolResultsSubmitted: string;
    toolRoleLabel: string;
    invalidLabConfigAlert: string;
  };
  bundle: {
    modalTitle: string;
    closeLabel: string;
    tabExport: string;
    tabImport: string;
    secretGuardNote: string;
    exportIntro: string;
    selectSectionsLabel: string;
    sectionPresets: string;
    sectionPresetsDesc: string;
    sectionTools: string;
    sectionToolsDesc: string;
    sectionChats: string;
    sectionChatsDesc: string;
    countPresets: (count: number) => string;
    countTools: (count: number) => string;
    countChats: (chats: number, messages: number, images: number) => string;
    toolsSyntaxWarning: string;
    exportButton: string;
    exportFilenameHint: (filename: string) => string;
    importIntro: string;
    fileTooLarge: string;
    chooseFileButton: string;
    dropFileHint: string;
    selectedFileLabel: string;
    changeFileButton: string;
    detectedSummaryTitle: string;
    bundleVersionLabel: string;
    exportedAtLabel: string;
    notInBundle: string;
    strippedSecretsNotice: (count: number) => string;
    importModeLabel: string;
    modeMergeTitle: string;
    modeMergeDesc: string;
    modeReplaceTitle: string;
    modeReplaceDesc: string;
    replaceWarning: string;
    applyImportButton: string;
    cancelButton: string;
    toastExportTitle: string;
    toastExportMsg: (presets: number, tools: number, chats: number) => string;
    toastImportTitle: string;
    toastImportMsg: (
      mode: 'merge' | 'replace',
      presets: number,
      tools: number,
      chats: number
    ) => string;
    sidebarBackupButton: string;
    sidebarBackupTitle: string;
  };
  commandPalette: {
    placeholder: string;
    ariaLabel: string;
    noResults: string;
    groupActions: string;
    groupPresets: string;
    groupModels: string;
    activeBadge: string;
    visionBadge: string;
    footerNavigate: string;
    footerSelect: string;
    footerClose: string;
    actionStandardChat: string;
    actionStandardChatDesc: string;
    actionOpenLab: string;
    actionOpenLabDesc: string;
    actionSystemPrompt: string;
    actionSystemPromptDesc: string;
    actionNewChat: string;
    actionNewChatDesc: string;
    actionApiVault: string;
    actionApiVaultDesc: string;
    actionExportBundle: string;
    actionExportBundleDesc: string;
    actionImportBundle: string;
    actionImportBundleDesc: string;
    actionToggleLanguage: string;
    actionToggleLanguageDesc: (targetLabel: string) => string;
    actionModelDirectory: string;
    actionModelDirectoryDesc: string;
    actionRefreshModels: string;
    actionRefreshModelsDesc: string;
    actionShortcutsHelp: string;
    actionShortcutsHelpDesc: string;
    actionAboutInfo: string;
    actionAboutInfoDesc: string;
  };
  shortcuts: {
    modalTitle: string;
    closeLabel: string;
    subtitle: string;
    sectionGlobal: string;
    sectionComposer: string;
    openPalette: string;
    newChat: string;
    toggleHelp: string;
    escapeAction: string;
    sendMessage: string;
    insertNewline: string;
    pasteImage: string;
    inputSafetyNote: string;
    close: string;
  };
  about: {
    modalTitle: string;
    closeLabel: string;
    subtitle: string;
    sectionLiveCounts: string;
    configuredKeysLabel: string;
    configuredKeysNone: string;
    loadedFreeModelsLabel: string;
    loadedFreeModelsSub: (liveCount: number, geminiCount: number) => string;
    savedPresetsLabel: string;
    savedPresetsSub: (chatsCount: number) => string;
    sectionProviderRules: string;
    openRouterTitle: string;
    openRouterResetBadge: string;
    openRouterBulletRpm: string;
    openRouterBulletDaily: string;
    openRouterBulletCaveat: string;
    geminiTitle: string;
    geminiResetBadge: string;
    geminiBulletReset: string;
    geminiBulletModels: string;
    sectionPrivacy: string;
    privacyZeroCostTitle: string;
    privacyZeroCostBody: string;
    privacyByokTitle: string;
    privacyByokBody: string;
    privacyUpstreamTitle: string;
    privacyUpstreamBody: string;
    sectionShortcuts: string;
    openVaultCta: string;
    close: string;
  };
}

export const TRANSLATIONS: Record<UiLanguage, TranslationDictionary> = {
  en: {
    sidebar: {
      newChat: 'New Chat',
      newChatTitle: 'Start a new conversation',
      conversations: 'Conversations',
      deleteConversation: 'Delete conversation',
      exportChat: 'Export Chat',
      exportJsonTitle: 'Export all conversations as JSON (excludes API keys)',
      exportMdTitle: 'Export active chat as Markdown',
      import: 'Import',
      importTitle: 'Import conversations from JSON',
      provider: 'Provider',
      model: 'Select Model',
      refreshModels: 'Refresh Models',
      syncing: 'Syncing...',
      liveFreeSuffix: 'live :free',
      autoFailoverMode: 'Auto-Failover Mode',
      autoFailoverTooltip:
        'Automatically retry once with another free model on HTTP 429, 502, 503, or 504',
      quotaStatus: 'Quota Status',
      checkQuota: 'Check Quota',
      openRouterPace: 'OpenRouter Pace',
      paceCritical: 'At 20 RPM ceiling — pace requests',
      paceWarning: 'Approaching 20 RPM OpenRouter limit',
      freeDailyReqs: 'Free Daily Reqs',
      leftSuffix: 'left',
      keyTier: 'Key Tier',
      freeTierActive: 'Free Tier Active',
      verifiedKey: 'Verified Key',
      keyRateLimit: 'Key Rate Limit',
      openRouterResetNote: 'OpenRouter resets at 00:00 UTC',
      checkQuotaHintKeySet:
        'Click Check Quota to query live OpenRouter daily free limits (resets 00:00 UTC).',
      checkQuotaHintNoKey: 'OpenRouter free daily limits reset at 00:00 UTC.',
      geminiResetNote: 'Gemini Free Tier resets at Midnight Pacific Time (PT).',
    },
    header: {
      openSidebar: 'Open sidebar',
      changeFreeModel: 'Change free model',
      zeroCostLockShort: '$0.00 Locked',
      zeroCostLock: 'Zero-Cost Lock',
      backupBundle: 'Export / Import',
      backupBundleTitle: 'Export or import portable JSON backup bundle (presets, tools, chats)',
      commandPalette: 'Commands',
      commandPaletteTitle: 'Open Command Palette (Ctrl/Cmd+K)',
      shortcutsTitle: 'Keyboard Shortcuts (Ctrl/Cmd+/)',
      aboutTitle: 'About & Free-Tier Architecture Info',
      apiKeys: 'API Keys',
      manageApiKeysTitle: 'Manage OpenRouter and Google Gemini API keys',
      languageLabel: 'UI Language',
    },
    presets: {
      codingAgents: 'Coding / Agents',
      multimodal: 'Multimodal',
      geminiFree: 'Gemini Free',
    },
    vault: {
      title: 'API Key Vault (BYOK)',
      closeLabel: 'Close API Key Vault',
      openRouterKeyLabel: 'OpenRouter API Key',
      getOpenRouterKey: 'Get key at openrouter.ai',
      geminiKeyLabel: 'Google Gemini API Key',
      getGeminiKey: 'Get key in AI Studio',
      connected: 'Connected',
      connectedVertexExpress: 'Connected — Vertex Express',
      builtInGeminiActive: 'Built-in AI Studio Key Active',
      builtInGeminiBanner:
        'Google AI Studio’s built-in Gemini key is active automatically. Leave the optional override field below empty to use it, or paste a custom key to override.',
      geminiOverridePlaceholder: 'Optional custom override (AIza... or AQ....)',
      notSet: 'Not Set',
      testConnection: 'Test Connection',
      clearKey: 'Clear Key',
      saveKeys: 'Save Keys',
      close: 'Close',
      savedLocally: 'API keys saved locally.',
      showKey: 'Show API key',
      hideKey: 'Hide API key',
      securityNoteBeforeLocal: 'Keys stay strictly in this browser’s',
      securityNoteMiddle: ', are sent directly to',
      securityNoteOr: 'or',
      securityNoteAfter:
        ', are never logged to the console, and are automatically excluded from all chat exports.',
      securityNoteStorageWarning:
        'Keys are stored as plaintext in localStorage, not encrypted. Anyone with access to this browser profile or its developer tools can read them.',
      promptMissingKey: (providerName, modelId) =>
        `Enter and save your ${providerName} API key to run ${modelId}.`,
      promptQuotaNeedsKey:
        'Save an OpenRouter API key to check your live daily free-tier request quota.',
      geminiKeyHintNonAiza:
        'Hint: Supported Google keys start with "AIza..." (Google AI Studio) or "AQ...." (Vertex AI Express). Verify your copied key prefix.',
      geminiKeyHintVertex:
        'Vertex AI Express key (AQ....) detected — automatically routes via aiplatform.googleapis.com with verified publisher models (gemini-2.5-flash, gemini-2.5-flash-lite, gemini-2.5-pro).',
    },
    directory: {
      title: 'Zero-Cost Model Directory',
      subtitle:
        'Strictly locked to $0.00 OpenRouter :free endpoints and Google Gemini Free Tier whitelist.',
      refreshModels: 'Refresh Models',
      searchPlaceholder: 'Filter by model ID, name, or capability...',
      filterAll: (count) => `All (${count})`,
      filterOpenRouter: 'OpenRouter :free',
      filterGemini: 'Gemini Free',
      filterVision: 'Vision',
      filterZdr: 'ZDR Only',
      zeroCostLock: 'Zero-Cost Lock',
      catalogErrorPrefix: 'Live OpenRouter catalog fetch returned an error:',
      catalogErrorFallback:
        'Curated :free presets and Gemini whitelist remain available.',
      emptyState: 'No free models match your current filter.',
      visionTag: 'Vision',
      liveVerified: 'Live $0.00 Verified',
      ctxSuffix: 'ctx',
    },
    privacy: {
      zdr: 'Zero Data Retention (ZDR) / No Training',
      'no-training': 'Prompts may be retained, but not used for training',
      'free-logging': 'Free Tier — Provider may log prompts for model improvement',
    },
    composer: {
      systemPrompt: 'System Prompt',
      systemPromptShort: 'System Prompt',
      hide: 'Hide',
      systemPromptPlaceholder:
        'Optional instructions prepended as the system role...',
      attachImage: 'Image',
      attachImageTitle:
        'Attach up to 4 images (PNG, JPEG, WebP, GIF, max 4 MB each) — or paste / drag & drop',
      dropImagesHint: 'Drop images to attach (max 4 images, 4 MB each)',
      visionWarningTitle: 'Text-only model selected with images attached',
      visionWarningBody:
        'This model may ignore or reject image inputs. Switch to a free vision-capable model:',
      switchVisionLabel: 'Switch to Vision Model:',
      maxImagesExceeded: (max) =>
        `Maximum ${max} images allowed per message. Remove an image to attach another.`,
      imageTooLargeInline: (name) =>
        `"${name}" exceeds the 4 MB per-image limit and was skipped.`,
      unsupportedImageInline: (name) =>
        `"${name}" is not a supported image format (use PNG, JPEG, WebP, or GIF).`,
      messagePlaceholder: (modelName) =>
        `Message ${modelName}... (Paste/drop images, Enter to send, Shift+Enter for newline)`,
      reasoningEffort: 'Reasoning Effort',
      reasoningOff: 'Off',
      reasoningLow: 'Low',
      reasoningMed: 'Med',
      reasoningHigh: 'High',
      trimOldTurns: 'Trim Old Turns',
      trimOldTurnsTooltip:
        'Automatically trim oldest turns when approaching 80% of the model context window',
      replyInBurmese: 'Always reply in Burmese',
      replyInBurmeseTooltip:
        'Appends a Burmese response directive to the active System Prompt without altering your saved custom text',
      replyInBurmeseActiveNote:
        'Burmese reply directive active (appended automatically on send).',
      tokenEstimatorTooltip:
        'Estimated prompt + history tokens vs model context length',
      stopGenerating: 'Stop Generating',
      send: 'Send',
    },
    chat: {
      you: 'You',
      assistant: 'Assistant',
      thinkingProcess: 'Thinking Process',
      thinkingStreaming: 'Thinking Process (Streaming)',
      tokensLabel: 'tokens',
      awaitingReasoning: 'Awaiting reasoning tokens...',
      streamingResponse: 'Streaming response...',
      failoverFrom: (modelId) => `Failover from ${modelId}`,
      copyCode: 'Copy Code',
      copied: 'Copied',
      copyResponse: 'Copy Response',
      copiedResponse: 'Copied Response',
      regenerate: 'Regenerate',
      retry: 'Retry',
      openVault: 'API Key Vault',
      switchToOpenRouterFree: 'Switch to OpenRouter :free',
      emptyHeadline: 'Zero-cost AI engineering workspace',
      emptySubheadPrefix: "Stream directly from OpenRouter's verified",
      emptySubheadSuffix:
        "models and Google Gemini's free tier using your own browser-stored API keys—with automatic failover, thinking process inspection, and strict zero-cost protection.",
      activeLabel: 'Active',
      contextLabel: 'context',
      textAndVision: 'Text + Vision',
      textAndCode: 'Text & Code',
      failoverLabel: 'Failover',
      enabled: 'Enabled',
      disabled: 'Disabled',
      noKeysBanner:
        'Add an OpenRouter or Google Gemini API key to begin live streaming.',
      configureVaultCta: 'Configure API Key Vault',
      starters: [
        {
          title: 'TypeScript SSE parser',
          prompt:
            'Write a clean, zero-dependency TypeScript async generator that parses Server-Sent Events (SSE) across chunk boundaries using fetch() and ReadableStream, including AbortSignal cancellation.',
        },
        {
          title: 'SQL query optimization',
          prompt:
            'Explain how to diagnose and optimize a slow PostgreSQL pagination query over a 10M-row events table using keyset pagination and composite indexes. Include concrete SQL examples.',
        },
        {
          title: 'React render diagnostics',
          prompt:
            'Compare useMemo, useCallback, and React.memo in React 19. When do they measurably improve performance, and when do they add unnecessary overhead?',
        },
        {
          title: 'API rate-limit architecture',
          prompt:
            'Design a client-side token bucket rate limiter in TypeScript with exponential backoff and jitter for calling external LLM APIs under a strict 20 RPM ceiling.',
        },
      ],
    },
    errors: {
      hint401:
        'HTTP 401 — Your API key was rejected or is missing. Verify your key in the API Key Vault.',
      hint402:
        'HTTP 402 — Provider reported a negative balance or credit restriction on this account. Check your account billing status or switch to another free provider.',
      hint403:
        'HTTP 403 — Google Cloud project billing is disabled for this key/project. Switch to an OpenRouter :free model to keep chatting at $0.00.',
      hint429:
        'HTTP 429 Rate Limit — Too many requests or daily free-tier limit reached. Wait briefly, enable Auto-Failover Mode, or switch to another free preset.',
      hint5xx:
        'Upstream provider error — The model endpoint is temporarily unavailable. Retry or let Auto-Failover switch providers.',
    },
    toasts: {
      catalogSyncedTitle: 'OpenRouter Catalog Synced',
      catalogSyncedMsg: (count) => `Loaded ${count} verified $0.00 free models.`,
      catalogFailedTitle: 'Catalog Refresh Failed',
      storageFailedTitle: 'Local Save Failed',
      storageFailedMsg:
        'Browser storage is unavailable or full. Recent changes may be lost; export a backup and free storage space.',
      zeroCostLockTitle: 'Zero-Cost Lock',
      zeroCostLockFallback: 'Paid models cannot be selected.',
      exportedJsonTitle: 'Exported JSON',
      exportedJsonMsg: 'Saved chat history without API keys.',
      exportedMdTitle: 'Exported Markdown',
      exportedMdMsg: (title) => `Saved "${title}" as Markdown.`,
      importFailedTitle: 'Import Failed',
      importReadError: 'Could not read the selected file.',
      importSuccessTitle: 'History Imported',
      importSuccessMsg: (count) =>
        `Imported ${count} conversation${count > 1 ? 's' : ''} with Zero-Cost Lock enforced.`,
      unsupportedImageTitle: 'Unsupported Image',
      unsupportedImageMsg: (name) =>
        `"${name}" must be PNG, JPEG, WebP, or GIF.`,
      imageTooLargeTitle: 'Image Too Large',
      imageTooLargeMsg: (name) =>
        `"${name}" exceeds the 5 MB attachment limit.`,
      contextTrimmedTitle: 'Context Trimmed',
      contextTrimmedMsg: (count, contextLabel) =>
        `Trimmed ${count} older message${count > 1 ? 's' : ''} to stay within ${contextLabel} context budget.`,
      autoFailoverTitle: (status) =>
        `Auto-Failover (${status ?? 'Error'})`,
      autoFailoverMsg: (fromModel, status, toModel, toProviderLabel) =>
        `${fromModel} returned HTTP ${status ?? ''}. Retrying with ${toModel} (${toProviderLabel}).`,
      autoFailoverTextOnlyWarning: (toModel) =>
        `Fallback model ${toModel} is text-only and may not process attached images. Configure a Gemini or OpenRouter Vision key for multimodal failover.`,
      presetSavedTitle: 'Preset Saved',
      presetSavedMsg: (name) => `Saved "${name}" to browser presets.`,
      presetUpdatedTitle: 'Preset Updated',
      presetUpdatedMsg: (name) => `Updated "${name}".`,
      presetDeletedTitle: 'Preset Deleted',
      presetDeletedMsg: (name) => `Removed "${name}".`,
      presetLoadedTitle: 'Preset Loaded',
      presetLoadedMsg: (name, modelId) =>
        modelId
          ? `Loaded "${name}" and switched to ${modelId}.`
          : `Loaded "${name}".`,
    },
    presetsPanel: {
      savedPresets: 'Saved Presets',
      loadPresetHint: 'Click a preset to load',
      saveAsPreset: 'Save Current as Preset',
      presetNamePlaceholder: 'Preset name (e.g. API Architect)...',
      linkCurrentModel: (modelId) => `Link model (${modelId})`,
      save: 'Save Preset',
      update: 'Update',
      cancel: 'Cancel',
      deletePreset: 'Delete preset',
      restoreDefaults: 'Restore Starters',
      emptyPresets: 'No saved presets yet.',
      editingPreset: (name) => `Active preset: ${name}`,
    },
    lab: {
      labButtonLabel: 'JSON & Tools Lab',
      labButtonTooltip:
        'Configure Structured JSON (json_object / json_schema) and interactive function tool calling',
      tabJson: 'Structured JSON',
      tabTools: 'Tool Sandbox',
      outputFormatLabel: 'Output Format',
      formatText: 'Text',
      formatJsonObject: 'JSON Object',
      formatJsonSchema: 'JSON Schema',
      schemaNameLabel: 'Schema Name',
      schemaEditorLabel: 'JSON Schema Definition',
      formatJsonBtn: 'Format JSON',
      resetSampleSchema: 'Sample Schema',
      validSchema: 'Valid JSON Schema',
      jsonObjectNote:
        'Sends response_format: { type: "json_object" }. Remember to instruct the model to output JSON; responses are validated client-side.',
      jsonSchemaNote:
        'Sends response_format: { type: "json_schema", strict: true }. Some :free endpoints only support json_object — switch format if a model rejects strict schemas.',
      requireParamsActive:
        'OpenRouter provider.require_parameters: true enabled automatically',
      enableToolsLabel: 'Enable Function Tool Calling',
      toolsEditorLabel: 'OpenAI-Compatible tools JSON Array',
      loadBothStarters: 'Load Both Starters',
      addTimeTool: '+ get_current_time',
      addQuotaTool: '+ calculate_quota_burn',
      toolsReadyCount: (count) => `${count} tool${count === 1 ? '' : 's'} ready`,
      toolsOpenRouterNote:
        'When the model returns tool_calls, edit or run a mock result below and send role: "tool" back for multi-turn completion.',
      inspectorTitle: 'Structured JSON Validator',
      validJson: 'Valid JSON',
      invalidJson: 'Malformed JSON',
      schemaPassed: 'Schema Passed',
      schemaFailed: (count) => `${count} Schema Warning${count === 1 ? '' : 's'}`,
      extractedFenceNote:
        'JSON was wrapped in a Markdown code fence (strict parsers prefer raw JSON).',
      copyJson: 'Copy JSON',
      copiedJson: 'Copied JSON',
      downloadJson: 'Download JSON',
      toolCallsTitle: (count) =>
        `Model requested ${count} tool call${count === 1 ? '' : 's'}`,
      parsedArgs: 'Parsed Arguments',
      rawArgs: 'Raw JSON',
      malformedArgsWarning:
        'Malformed tool arguments JSON — inspect raw output or retry.',
      invalidToolSchemaWarning:
        'Tool arguments do not match the declared JSON Schema. Review or retry before sending results.',
      mockResultLabel: 'Tool Execution Result (role: "tool")',
      runSampleMock: 'Auto-Mock Result',
      sendToolResults: 'Send Tool Result to Model',
      toolResultsSubmitted: 'Tool result sent in follow-up turn',
      toolRoleLabel: 'Tool Result',
      invalidLabConfigAlert:
        'Fix the JSON syntax error in Lab Mode before sending.',
    },
    bundle: {
      modalTitle: 'Portable Backup Bundle (.json)',
      closeLabel: 'Close Backup Bundle modal',
      tabExport: 'Export Bundle (.json)',
      tabImport: 'Import Bundle (.json)',
      secretGuardNote:
        'Secret Exclusion Guard: OPENROUTER_API_KEY, GEMINI_API_KEY, and all credentials are strictly excluded from exports and stripped automatically on import.',
      exportIntro:
        'Choose which workspace sections to package into a portable JSON backup file.',
      selectSectionsLabel: 'Included Sections',
      sectionPresets: 'System Prompt Presets',
      sectionPresetsDesc: 'Saved custom system prompt presets and linked free model IDs.',
      sectionTools: 'Custom Tool Definitions',
      sectionToolsDesc: 'OpenAI-compatible function schemas configured in Tool Sandbox.',
      sectionChats: 'Chat History',
      sectionChatsDesc: 'All conversations, tool turns, reasoning traces, and base64 image attachments.',
      countPresets: (count) => `${count} preset${count === 1 ? '' : 's'}`,
      countTools: (count) => `${count} tool${count === 1 ? '' : 's'}`,
      countChats: (chats, messages, images) =>
        `${chats} chat${chats === 1 ? '' : 's'} · ${messages} msg${messages === 1 ? '' : 's'}${images > 0 ? ` · ${images} img${images === 1 ? '' : 's'}` : ''}`,
      toolsSyntaxWarning:
        'Current Tool Sandbox JSON has a syntax error — 0 tools will be exported until fixed.',
      exportButton: 'Export Bundle (.json)',
      exportFilenameHint: (filename) => `Downloads ${filename}`,
      importIntro:
        'Upload a FreeFlow portable backup (.json) or legacy chat export to inspect and restore selected sections.',
      fileTooLarge: 'Backup file exceeds the 25 MiB import limit.',
      chooseFileButton: 'Select Bundle (.json)',
      dropFileHint: 'or drag and drop a .json backup file here',
      selectedFileLabel: 'Selected File',
      changeFileButton: 'Choose Another File',
      detectedSummaryTitle: 'Detected Bundle Contents',
      bundleVersionLabel: 'Version',
      exportedAtLabel: 'Exported',
      notInBundle: 'Not included in file',
      strippedSecretsNotice: (count) =>
        `Security Guard automatically stripped ${count} accidental credential/key field${count === 1 ? '' : 's'} from the uploaded file.`,
      importModeLabel: 'Import Strategy',
      modeMergeTitle: 'Merge (by ID / name)',
      modeMergeDesc:
        'Keep existing items, update matching IDs or preset/tool names, and add new entries.',
      modeReplaceTitle: 'Replace selected sections',
      modeReplaceDesc:
        'Overwrite only the checked sections below. Unchecked sections remain untouched.',
      replaceWarning:
        'Replace mode will overwrite your current data in the checked sections above.',
      applyImportButton: 'Import Selected Sections',
      cancelButton: 'Close',
      toastExportTitle: 'Bundle Exported',
      toastExportMsg: (presets, tools, chats) =>
        `Saved backup (${presets} presets, ${tools} tools, ${chats} chats) with all API keys excluded.`,
      toastImportTitle: 'Bundle Imported',
      toastImportMsg: (mode, presets, tools, chats) =>
        `${mode === 'replace' ? 'Replaced' : 'Merged'} selected sections (${presets} presets, ${tools} tools, ${chats} chats) with Zero-Cost Lock enforced.`,
      sidebarBackupButton: 'Bundle',
      sidebarBackupTitle: 'Export or import portable JSON backup bundle',
    },
    commandPalette: {
      placeholder: 'Search free models, presets, modes, or actions...',
      ariaLabel: 'Command Palette',
      noResults: 'No matching models, presets, or commands.',
      groupActions: 'Modes & Views',
      groupPresets: 'System Prompt Presets',
      groupModels: 'Free Models ($0.00)',
      activeBadge: 'Active',
      visionBadge: 'Vision',
      footerNavigate: 'Navigate',
      footerSelect: 'Select',
      footerClose: 'Close',
      actionStandardChat: 'Switch to Standard Chat Mode',
      actionStandardChatDesc: 'Close Lab panel and use standard Markdown chat output',
      actionOpenLab: 'Open Structured JSON & Tool-Calling Lab',
      actionOpenLabDesc: 'Configure json_object, json_schema, and function tools',
      actionSystemPrompt: 'Toggle System Prompt & Presets Drawer',
      actionSystemPromptDesc: 'Edit system instructions or manage saved presets',
      actionNewChat: 'Start New Chat',
      actionNewChatDesc: 'Create a fresh conversation with current model settings',
      actionApiVault: 'Open API Key Vault',
      actionApiVaultDesc: 'Configure OpenRouter and Google Gemini API keys',
      actionExportBundle: 'Export Backup Bundle (.json)',
      actionExportBundleDesc: 'Download presets, custom tools, and chat history safely',
      actionImportBundle: 'Import Backup Bundle (.json)',
      actionImportBundleDesc: 'Validate and merge or replace sections from JSON backup',
      actionToggleLanguage: 'Switch UI Language (EN / မြန်မာ)',
      actionToggleLanguageDesc: (targetLabel) =>
        `Switch interface immediately to ${targetLabel}`,
      actionModelDirectory: 'Open Full Free Model Directory',
      actionModelDirectoryDesc: 'Browse and filter all verified $0.00 models',
      actionRefreshModels: 'Refresh Live OpenRouter :free Catalog',
      actionRefreshModelsDesc: 'Fetch latest zero-cost models from OpenRouter API',
      actionShortcutsHelp: 'View Keyboard Shortcuts',
      actionShortcutsHelpDesc: 'Show all global and composer keyboard shortcuts',
      actionAboutInfo: 'About & Free-Tier Architecture Info',
      actionAboutInfoDesc:
        'View OpenRouter/Gemini quota resets, privacy rules, and live session counts',
    },
    shortcuts: {
      modalTitle: 'Keyboard Shortcuts',
      closeLabel: 'Close Keyboard Shortcuts',
      subtitle: 'Fast navigation across models, presets, modes, and chat actions.',
      sectionGlobal: 'Global Navigation & Actions',
      sectionComposer: 'Message Composer',
      openPalette: 'Open or close Command Palette',
      newChat: 'Start a new chat',
      toggleHelp: 'Toggle Keyboard Shortcuts cheatsheet',
      escapeAction: 'Close active modal/palette, or stop streaming',
      sendMessage: 'Send prompt message',
      insertNewline: 'Insert a new line',
      pasteImage: 'Paste image from clipboard (up to 4 images)',
      inputSafetyNote:
        'Global shortcuts (except Ctrl/Cmd+K and Escape) pause automatically while typing inside text inputs or editors.',
      close: 'Close',
    },
    about: {
      modalTitle: 'About & Free-Tier Architecture',
      closeLabel: 'Close About & Architecture modal',
      subtitle:
        'Client-side BYOK reference for OpenRouter :free and Google Gemini Free Tier routing, quota resets, and privacy boundaries.',
      sectionLiveCounts: 'Live Session Counts',
      configuredKeysLabel: 'Configured API Keys',
      configuredKeysNone: 'No keys saved yet',
      loadedFreeModelsLabel: 'Loaded :free Models',
      loadedFreeModelsSub: (liveCount, geminiCount) =>
        `${liveCount} live OpenRouter · ${geminiCount} Gemini Free`,
      savedPresetsLabel: 'Saved Prompt Presets',
      savedPresetsSub: (chatsCount) =>
        `${chatsCount} chat session${chatsCount === 1 ? '' : 's'} stored locally`,
      sectionProviderRules: 'Provider Rules & Quota Resets',
      openRouterTitle: 'OpenRouter :free Tier',
      openRouterResetBadge: 'Resets 00:00 UTC',
      openRouterBulletRpm:
        '20 requests/minute (RPM) global ceiling across :free endpoints.',
      openRouterBulletDaily:
        '50 requests/day (< $10 all-time credits) or 1,000 requests/day (>= $10 all-time credits), resetting at 00:00 UTC.',
      openRouterBulletCaveat:
        'Failed and HTTP 429 requests count toward daily usage; a negative credit balance (< $0.00) blocks :free calls.',
      geminiTitle: 'Google Gemini API Free Tier',
      geminiResetBadge: 'Resets Midnight PT',
      geminiBulletReset:
        'RPM, TPM, and RPD quotas reset daily at Midnight Pacific Time (PT).',
      geminiBulletModels:
        'Dynamically discovered from /v1beta/models (generateContent-capable gemini-* & gemma-* models, defaulting to gemini-2.5-flash / gemini-2.5-flash-lite).',
      sectionPrivacy: 'Zero-Cost Lock & Privacy Summary',
      privacyZeroCostTitle: 'Strict $0.00 Zero-Cost Lock',
      privacyZeroCostBody:
        'Paid models are blocked at selection, Auto-Failover, preset loading, and JSON bundle import time.',
      privacyByokTitle: 'Local BYOK Storage & Key-Free Backups',
      privacyByokBody:
        'API keys stay exclusively in this browser’s localStorage and are sent directly to OpenRouter or Google APIs. Portable freeflow-studio-backup-*.json exports never include API keys, and imports strip accidental key fields.',
      privacyUpstreamTitle: 'Upstream Provider Retention',
      privacyUpstreamBody:
        'Upstream free endpoints vary between Zero Data Retention (ZDR / No Training) and free-tier prompt logging for model improvement. Always inspect the active model privacy line in the header.',
      sectionShortcuts: 'Keyboard Shortcuts Reference',
      openVaultCta: 'Open API Key Vault',
      close: 'Close',
    },
  },

  my: {
    sidebar: {
      newChat: 'စကားဝိုင်းအသစ်',
      newChatTitle: 'စကားဝိုင်းအသစ် စတင်ရန်',
      conversations: 'စကားဝိုင်းများ',
      deleteConversation: 'စကားဝိုင်း ဖျက်မည်',
      exportChat: 'စကားဝိုင်း ထုတ်ယူမည်',
      exportJsonTitle: 'စကားဝိုင်းအားလုံးကို JSON ဖြင့် ထုတ်ယူမည် (API Key များ မပါဝင်ပါ)',
      exportMdTitle: 'လက်ရှိစကားဝိုင်းကို Markdown ဖြင့် ထုတ်ယူမည်',
      import: 'ထည့်သွင်းမည်',
      importTitle: 'JSON ဖိုင်မှ စကားဝိုင်းများ ပြန်ထည့်သွင်းမည်',
      provider: 'ဝန်ဆောင်မှုပေးသူ',
      model: 'Model ရွေးချယ်ရန်',
      refreshModels: 'Model စာရင်း အသစ်ပြန်ယူရန်',
      syncing: 'ရယူနေသည်...',
      liveFreeSuffix: ':free စာရင်း',
      autoFailoverMode: 'အလိုအလျောက် ပြောင်းလဲချိတ်ဆက်မှု',
      autoFailoverTooltip:
        'HTTP 429, 502, 503 သို့မဟုတ် 504 ဖြစ်ပါက အခြားအခမဲ့ Model သို့ အလိုအလျောက် ပြောင်းလဲကြိုးစားပေးမည်',
      quotaStatus: 'နေ့စဉ် အသုံးပြုခွင့် အခြေအနေ',
      checkQuota: 'လက်ကျန် စစ်ဆေးရန်',
      openRouterPace: 'OpenRouter နှုန်းထား',
      paceCritical: '20 RPM ကန့်သတ်ချက် ပြည့်နေပြီ — ခေတ္တစောင့်ပါ',
      paceWarning: 'OpenRouter 20 RPM ကန့်သတ်ချက်သို့ နီးကပ်နေသည်',
      freeDailyReqs: 'နေ့စဉ် အခမဲ့အကြိမ်ရေ',
      leftSuffix: 'ကျန်',
      keyTier: 'Key အဆင့်',
      freeTierActive: 'အခမဲ့အဆင့် အသုံးပြုနေသည်',
      verifiedKey: 'အတည်ပြုပြီး Key',
      keyRateLimit: 'Key နှုန်းကန့်သတ်ချက်',
      openRouterResetNote: 'OpenRouter သည် 00:00 UTC တွင် ပြန်လည်စတင်သည်',
      checkQuotaHintKeySet:
        'OpenRouter နေ့စဉ် အခမဲ့လက်ကျန် စစ်ဆေးရန် "လက်ကျန် စစ်ဆေးရန်" ကို နှိပ်ပါ (00:00 UTC တွင် ပြန်လည်စတင်သည်)။',
      checkQuotaHintNoKey:
        'OpenRouter နေ့စဉ် အခမဲ့အသုံးပြုခွင့်သည် 00:00 UTC တွင် ပြန်လည်စတင်သည်။',
      geminiResetNote:
        'Gemini Free Tier သည် Midnight Pacific Time (PT) တွင် ပြန်လည်စတင်သည်။',
    },
    header: {
      openSidebar: 'ဘေးဘား ဖွင့်ရန်',
      changeFreeModel: 'အခမဲ့ Model ပြောင်းလဲရန်',
      zeroCostLockShort: 'အခမဲ့သီးသန့် ($0.00)',
      zeroCostLock: 'အခမဲ့ Model သီးသန့် ကန့်သတ်ချက်',
      backupBundle: 'Backup (.json)',
      backupBundleTitle: 'Preset များ၊ Tool များနှင့် စကားဝိုင်းများကို JSON Bundle အဖြစ် ထုတ်ယူ/ထည့်သွင်းရန်',
      commandPalette: 'Command',
      commandPaletteTitle: 'Command Palette ဖွင့်ရန် (Ctrl/Cmd+K)',
      shortcutsTitle: 'Keyboard ဖြတ်လမ်းခလုတ်များ (Ctrl/Cmd+/)',
      aboutTitle: 'အခမဲ့စနစ် အချက်အလက်နှင့် စည်းမျဉ်းများ (About)',
      apiKeys: 'API Keys',
      manageApiKeysTitle: 'OpenRouter နှင့် Google Gemini API Key များ စီမံရန်',
      languageLabel: 'ဘာသာစကား',
    },
    presets: {
      codingAgents: 'Coding / Agents',
      multimodal: 'ရုပ်ပုံ + စာ (Multimodal)',
      geminiFree: 'Gemini အခမဲ့',
    },
    vault: {
      title: 'API Key သိမ်းဆည်းရန်',
      closeLabel: 'API Key သိမ်းဆည်းမှု ပိတ်ရန်',
      openRouterKeyLabel: 'OpenRouter API Key',
      getOpenRouterKey: 'openrouter.ai တွင် Key ရယူရန်',
      geminiKeyLabel: 'Google Gemini API Key',
      getGeminiKey: 'AI Studio တွင် Key ရယူရန်',
      connected: 'ချိတ်ဆက်ပြီး',
      connectedVertexExpress: 'ချိတ်ဆက်ပြီး - Vertex Express',
      builtInGeminiActive: 'AI Studio မှ အလိုအလျောက် ချိတ်ဆက်ပြီး',
      builtInGeminiBanner:
        'Google AI Studio ၏ မူလ Gemini Key ကို အလိုအလျောက် ချိတ်ဆက်ထားပြီးဖြစ်ပါသည်။ ၎င်းကို ဆက်လက်အသုံးပြုရန် အောက်ပါအကွက်ကို အလွတ်ထားပါ — ကိုယ်ပိုင် Key ဖြင့် အစားထိုးလိုမှသာ ထည့်သွင်းပါ။',
      geminiOverridePlaceholder:
        'ကိုယ်ပိုင် Key ဖြင့် အစားထိုးရန် (မထည့်လည်းရသည် — AIza... / AQ....)',
      notSet: 'မထည့်ရသေးပါ',
      testConnection: 'ချိတ်ဆက်မှု စမ်းသပ်ရန်',
      clearKey: 'ဖျက်မည်',
      saveKeys: 'သိမ်းဆည်းမည်',
      close: 'ပိတ်မည်',
      savedLocally: 'API Key များကို Browser ထဲတွင် သိမ်းဆည်းပြီးပါပြီ။',
      showKey: 'API Key ပြရန်',
      hideKey: 'API Key ဖုံးကွယ်ရန်',
      securityNoteBeforeLocal: 'API Key များကို ဤ Browser ၏',
      securityNoteMiddle: 'ထဲတွင်သာ သိမ်းဆည်းပြီး',
      securityNoteOr: 'သို့မဟုတ်',
      securityNoteAfter:
        'သို့ တိုက်ရိုက်ပေးပို့ပါသည်။ Console တွင် မှတ်တမ်းတင်ခြင်းမရှိဘဲ စကားဝိုင်းထုတ်ယူရာတွင်လည်း လုံးဝမပါဝင်ပါ။',
      securityNoteStorageWarning:
        'သတိပြုရန် — API Key များကို localStorage ထဲတွင် plaintext အဖြစ်သာ သိမ်းထားပြီး encryption မလုပ်ထားပါ။ ဤ Browser profile သို့မဟုတ် Developer Tools ကို ဝင်ရောက်နိုင်သူများက ဖတ်ရှုနိုင်ပါသည်။',
      promptMissingKey: (providerName, modelId) =>
        `${modelId} ကို အသုံးပြုရန် သင့် ${providerName} API Key ကို ထည့်သွင်းသိမ်းဆည်းပါ။`,
      promptQuotaNeedsKey:
        'နေ့စဉ် အခမဲ့အသုံးပြုခွင့် လက်ကျန်စစ်ဆေးရန် OpenRouter API Key ကို ဦးစွာ သိမ်းဆည်းပါ။',
      geminiKeyHintNonAiza:
        'သတိပြုရန် — Google AI Studio Key များသည် "AIza..." ဖြင့် စတင်ပြီး Vertex AI Express Key များသည် "AQ...." ဖြင့် စတင်ပါသည်။ Key ကို ပြန်လည်စစ်ဆေးပါ။',
      geminiKeyHintVertex:
        'Vertex AI Express Key (AQ....) ကို တွေ့ရှိပါသည် — aiplatform.googleapis.com မှတစ်ဆင့် အတည်ပြုပြီး Publisher Model များ (gemini-2.5-flash, gemini-2.5-flash-lite, gemini-2.5-pro) သို့ အလိုအလျောက် ချိတ်ဆက်ပေးပါမည်။',
    },
    directory: {
      title: 'အခမဲ့ Model စာရင်း',
      subtitle:
        '$0.00 OpenRouter :free Model များနှင့် Google Gemini Free Tier စာရင်းဝင် Model များကိုသာ တင်းကြပ်စွာ ခွင့်ပြုထားသည်။',
      refreshModels: 'Model စာရင်း အသစ်ပြန်ယူရန်',
      searchPlaceholder: 'Model ID၊ အမည် သို့မဟုတ် စွမ်းဆောင်ရည်ဖြင့် ရှာဖွေရန်...',
      filterAll: (count) => `အားလုံး (${count})`,
      filterOpenRouter: 'OpenRouter :free',
      filterGemini: 'Gemini အခမဲ့',
      filterVision: 'ရုပ်ပုံ (Vision)',
      filterZdr: 'ZDR သီးသန့်',
      zeroCostLock: 'အခမဲ့ Model သီးသန့် ကန့်သတ်ချက်',
      catalogErrorPrefix: 'OpenRouter Model စာရင်း ရယူရာတွင် အမှားဖြစ်ပွားသည်:',
      catalogErrorFallback:
        'ရွေးချယ်ထားပြီး :free Preset များနှင့် Gemini စာရင်းကို ဆက်လက်အသုံးပြုနိုင်ပါသည်။',
      emptyState: 'ရှာဖွေမှုနှင့် ကိုက်ညီသော အခမဲ့ Model မတွေ့ပါ။',
      visionTag: 'Vision',
      liveVerified: '$0.00 အတည်ပြုပြီး',
      ctxSuffix: 'ctx',
    },
    privacy: {
      zdr: 'Zero Data Retention (ZDR) / Training မလုပ်ပါ',
      'no-training': 'Prompt သိမ်းဆည်းနိုင်သော်လည်း Training မလုပ်ပါ',
      'free-logging':
        'အခမဲ့အဆင့် — Provider ဘက်မှ Model တိုးတက်စေရန် Prompt များကို မှတ်တမ်းတင်နိုင်သည်',
    },
    composer: {
      systemPrompt: 'စနစ် ညွှန်ကြားချက်',
      systemPromptShort: 'စနစ် ညွှန်ကြားချက်',
      hide: 'ဖျောက်မည်',
      systemPromptPlaceholder:
        'System role အဖြစ် ထည့်သွင်းလိုသော ညွှန်ကြားချက်များ...',
      attachImage: 'ပုံထည့်ရန်',
      attachImageTitle:
        'ပုံ ၄ ပုံအထိ ထည့်နိုင်သည် (PNG, JPEG, WebP, GIF၊ တစ်ပုံလျှင် 4 MB အထိ) — Paste သို့မဟုတ် Drag & Drop ပြုလုပ်နိုင်သည်',
      dropImagesHint: 'ပုံများကို ဤနေရာသို့ ချထည့်ပါ (အများဆုံး ၄ ပုံ၊ တစ်ပုံ 4 MB)',
      visionWarningTitle: 'ပုံထည့်ထားသော်လည်း စာသီးသန့် Model ကို ရွေးထားသည်',
      visionWarningBody:
        'လက်ရှိ Model သည် ရုပ်ပုံဖတ်ရှုမှုကို မပံ့ပိုးနိုင်ပါ။ အခမဲ့ Vision Model တစ်ခုသို့ ပြောင်းလဲပါ:',
      switchVisionLabel: 'Vision Model ရွေးရန်:',
      maxImagesExceeded: (max) =>
        `စာတိုတစ်ခုလျှင် ပုံ ${max} ပုံအထိသာ ထည့်သွင်းနိုင်ပါသည်။ ထပ်ထည့်ရန် ပုံတစ်ပုံကို ဖယ်ရှားပါ။`,
      imageTooLargeInline: (name) =>
        `"${name}" သည် တစ်ပုံလျှင် 4 MB ကန့်သတ်ချက်ထက် ကျော်လွန်နေသောကြောင့် မထည့်သွင်းပါ။`,
      unsupportedImageInline: (name) =>
        `"${name}" သည် ပံ့ပိုးထားသော ပုံဖိုင်မဟုတ်ပါ (PNG, JPEG, WebP သို့မဟုတ် GIF ကိုသုံးပါ)။`,
      messagePlaceholder: (modelName) =>
        `${modelName} ထံ မေးမြန်းရန်... (ပုံ Paste/Drop ထည့်နိုင်သည်၊ Enter ဖြင့် ပို့ရန်)`,
      reasoningEffort: 'စဉ်းစားမှု အတိမ်အနက်',
      reasoningOff: 'ပိတ်',
      reasoningLow: 'နည်း',
      reasoningMed: 'လတ်',
      reasoningHigh: 'မြင့်',
      trimOldTurns: 'စကားဝိုင်းဟောင်းများ ချုံ့မည်',
      trimOldTurnsTooltip:
        'Context ကန့်သတ်ချက် 80% ကျော်လာပါက အဟောင်းဆုံး စကားဝိုင်းများကို အလိုအလျောက် ချုံ့ပေးမည်',
      replyInBurmese: 'မြန်မာဘာသာဖြင့် ပြန်ဖြေရန်',
      replyInBurmeseTooltip:
        'သိမ်းထားသော စနစ်ညွှန်ကြားချက်ကို မပြောင်းလဲဘဲ မြန်မာဘာသာဖြင့် ပြန်ဖြေရန် ညွှန်ကြားချက် ထပ်ပေါင်းပေးမည်',
      replyInBurmeseActiveNote:
        'မြန်မာဘာသာဖြင့် ပြန်ဖြေရန် ညွှန်ကြားချက် ဖွင့်ထားသည် (ပေးပို့ချိန်တွင် အလိုအလျောက် ထပ်ပေါင်းပေးမည်)။',
      tokenEstimatorTooltip:
        'ခန့်မှန်း Prompt + စကားဝိုင်း Token အရေအတွက်နှင့် Model Context ကန့်သတ်ချက်',
      stopGenerating: 'ရပ်တန့်မည်',
      send: 'ပို့မည်',
    },
    chat: {
      you: 'သင်',
      assistant: 'Assistant',
      thinkingProcess: 'စဉ်းစားပုံ အဆင့်ဆင့်',
      thinkingStreaming: 'စဉ်းစားပုံ အဆင့်ဆင့် (လုပ်ဆောင်နေသည်)',
      tokensLabel: 'tokens',
      awaitingReasoning: 'စဉ်းစားမှု အချက်အလက်များ စောင့်ဆိုင်းနေသည်...',
      streamingResponse: 'အဖြေ ထုတ်ပေးနေသည်...',
      failoverFrom: (modelId) => `${modelId} မှ ပြောင်းလဲချိတ်ဆက်ပြီး`,
      copyCode: 'Code ကူးယူမည်',
      copied: 'ကူးယူပြီး',
      copyResponse: 'အဖြေ ကူးယူမည်',
      copiedResponse: 'အဖြေ ကူးယူပြီး',
      regenerate: 'ပြန်လည်ထုတ်ပေးရန်',
      retry: 'ထပ်မံကြိုးစားရန်',
      openVault: 'API Key သိမ်းဆည်းရန်',
      switchToOpenRouterFree: 'OpenRouter :free သို့ ပြောင်းမည်',
      emptyHeadline: 'အခမဲ့ AI Developer အလုပ်ခွင်',
      emptySubheadPrefix: 'OpenRouter ၏ အတည်ပြုပြီး',
      emptySubheadSuffix:
        'Model များနှင့် Google Gemini အခမဲ့အဆင့်ကို သင့် Browser ထဲရှိ ကိုယ်ပိုင် API Key များဖြင့် တိုက်ရိုက်ချိတ်ဆက် အသုံးပြုနိုင်သည် — အလိုအလျောက် ပြောင်းလဲချိတ်ဆက်မှု၊ စဉ်းစားပုံ ကြည့်ရှုမှုနှင့် အခမဲ့ Model သီးသန့် ကန့်သတ်ချက်များ ပါဝင်သည်။',
      activeLabel: 'လက်ရှိ',
      contextLabel: 'context',
      textAndVision: 'စာ + ရုပ်ပုံ',
      textAndCode: 'စာ နှင့် Code',
      failoverLabel: 'အလိုအလျောက် ပြောင်းလဲမှု',
      enabled: 'ဖွင့်ထားသည်',
      disabled: 'ပိတ်ထားသည်',
      noKeysBanner:
        'တိုက်ရိုက်အသုံးပြုရန် OpenRouter သို့မဟုတ် Google Gemini API Key ကို ထည့်သွင်းပါ။',
      configureVaultCta: 'API Key သိမ်းဆည်းရန် ဖွင့်မည်',
      starters: [
        {
          title: 'TypeScript SSE parser',
          prompt:
            'Write a clean, zero-dependency TypeScript async generator that parses Server-Sent Events (SSE) across chunk boundaries using fetch() and ReadableStream, including AbortSignal cancellation.',
        },
        {
          title: 'SQL query optimization',
          prompt:
            'Explain how to diagnose and optimize a slow PostgreSQL pagination query over a 10M-row events table using keyset pagination and composite indexes. Include concrete SQL examples.',
        },
        {
          title: 'React render diagnostics',
          prompt:
            'Compare useMemo, useCallback, and React.memo in React 19. When do they measurably improve performance, and when do they add unnecessary overhead?',
        },
        {
          title: 'API rate-limit architecture',
          prompt:
            'Design a client-side token bucket rate limiter in TypeScript with exponential backoff and jitter for calling external LLM APIs under a strict 20 RPM ceiling.',
        },
      ],
    },
    errors: {
      hint401:
        'HTTP 401 — API Key မှားယွင်းနေသည် သို့မဟုတ် မထည့်ရသေးပါ။ "API Key သိမ်းဆည်းရန်" တွင် ပြန်လည်စစ်ဆေးပါ။',
      hint402:
        'HTTP 402 — အကောင့်တွင် လက်ကျန်ငွေ အနုတ်ပြနေခြင်း သို့မဟုတ် Credit ကန့်သတ်ချက် ရှိနေသည်။ အကောင့်အခြေအနေ စစ်ဆေးပါ သို့မဟုတ် အခြားအခမဲ့ Provider သို့ ပြောင်းပါ။',
      hint403:
        'HTTP 403 — ဤ API Key / Google Cloud Project တွင် Billing ပိတ်ထားပါသည်။ အခမဲ့ ($0.00) ဆက်လက်အသုံးပြုရန် OpenRouter :free Model တစ်ခုသို့ ပြောင်းလဲပါ။',
      hint429:
        'HTTP 429 Rate Limit — တောင်းဆိုမှု အကြိမ်ရေ သို့မဟုတ် နေ့စဉ် အခမဲ့ကန့်သတ်ချက် ပြည့်သွားပါပြီ။ ခေတ္တစောင့်ပါ၊ အလိုအလျောက် ပြောင်းလဲချိတ်ဆက်မှုကို ဖွင့်ထားပါ သို့မဟုတ် အခြား Model သို့ ပြောင်းပါ။',
      hint5xx:
        'Provider ဆာဗာ ယာယီအမှားဖြစ်နေသည် — ခေတ္တစောင့်၍ ထပ်မံကြိုးစားပါ သို့မဟုတ် အခြား Model သို့ ပြောင်းလဲပါ။',
    },
    toasts: {
      catalogSyncedTitle: 'Model စာရင်း ရယူပြီး',
      catalogSyncedMsg: (count) =>
        'အတည်ပြုပြီး $0.00 အခမဲ့ Model ' + count + ' ခု ရယူပြီးပါပြီ။',
      catalogFailedTitle: 'Model စာရင်း ရယူမှု မအောင်မြင်ပါ',
      storageFailedTitle: 'Browser ထဲသို့ သိမ်းဆည်းမှု မအောင်မြင်ပါ',
      storageFailedMsg:
        'Browser storage မရရှိနိုင်ခြင်း သို့မဟုတ် ပြည့်နေခြင်း ဖြစ်နိုင်သည်။ နောက်ဆုံးပြင်ဆင်မှုများ ပျောက်နိုင်သဖြင့် Backup ထုတ်ပြီး နေရာလွတ်လုပ်ပါ။',
      zeroCostLockTitle: 'အခမဲ့ Model သီးသန့် ကန့်သတ်ချက်',
      zeroCostLockFallback: 'အခကြေးငွေပေးရသော Model များကို ရွေးချယ်၍ မရပါ။',
      exportedJsonTitle: 'JSON ထုတ်ယူပြီး',
      exportedJsonMsg:
        'API Key များ မပါဝင်ဘဲ စကားဝိုင်းမှတ်တမ်းကို သိမ်းဆည်းပြီးပါပြီ။',
      exportedMdTitle: 'Markdown ထုတ်ယူပြီး',
      exportedMdMsg: (title) => `"${title}" ကို Markdown အဖြစ် သိမ်းဆည်းပြီးပါပြီ။`,
      importFailedTitle: 'ထည့်သွင်းမှု မအောင်မြင်ပါ',
      importReadError: 'ရွေးချယ်ထားသော ဖိုင်ကို ဖတ်ရှု၍ မရပါ။',
      importSuccessTitle: 'စကားဝိုင်း ထည့်သွင်းပြီး',
      importSuccessMsg: (count) =>
        `အခမဲ့ Model ကန့်သတ်ချက်ဖြင့် စကားဝိုင်း ${count} ခု ထည့်သွင်းပြီးပါပြီ။`,
      unsupportedImageTitle: 'ပုံဖိုင်အမျိုးအစား မပံ့ပိုးပါ',
      unsupportedImageMsg: (name) =>
        `"${name}" သည် PNG, JPEG, WebP သို့မဟုတ် GIF ဖြစ်ရပါမည်။`,
      imageTooLargeTitle: 'ပုံဖိုင်အရွယ်အစား ကြီးလွန်းသည်',
      imageTooLargeMsg: (name) =>
        `"${name}" သည် 5 MB ကန့်သတ်ချက်ထက် ကျော်လွန်နေသည်။`,
      contextTrimmedTitle: 'စကားဝိုင်းဟောင်းများ ချုံ့ပြီး',
      contextTrimmedMsg: (count, contextLabel) =>
        `${contextLabel} context အတွင်း ဝင်ဆံ့စေရန် အဟောင်းဆုံး စာတို ${count} ခုကို ချုံ့လိုက်ပါသည်။`,
      autoFailoverTitle: (status) =>
        `အလိုအလျောက် ပြောင်းလဲချိတ်ဆက်မှု (${status ?? 'Error'})`,
      autoFailoverMsg: (fromModel, status, toModel, toProviderLabel) =>
        `${fromModel} တွင် HTTP ${status ?? ''} ဖြစ်ပွားသဖြင့် ${toModel} (${toProviderLabel}) ဖြင့် ပြန်လည်ကြိုးစားနေသည်။`,
      autoFailoverTextOnlyWarning: (toModel) =>
        `ပြောင်းလဲချိတ်ဆက်လိုက်သော ${toModel} သည် စာသီးသန့် Model ဖြစ်သဖြင့် ပူးတွဲပုံများကို မဖတ်ရှုနိုင်ပါ။ Multimodal Failover အတွက် Vision Model Key ထည့်ထားပါ။`,
      presetSavedTitle: 'Preset သိမ်းဆည်းပြီး',
      presetSavedMsg: (name) => `"${name}" ကို သိမ်းဆည်းပြီးပါပြီ။`,
      presetUpdatedTitle: 'Preset ပြင်ဆင်ပြီး',
      presetUpdatedMsg: (name) => `"${name}" ကို အသစ်ပြင်ဆင်ပြီးပါပြီ။`,
      presetDeletedTitle: 'Preset ဖျက်ပြီး',
      presetDeletedMsg: (name) => `"${name}" ကို ဖယ်ရှားပြီးပါပြီ။`,
      presetLoadedTitle: 'Preset ထည့်သွင်းပြီး',
      presetLoadedMsg: (name, modelId) =>
        modelId
          ? `"${name}" ကို ဖွင့်ပြီး ${modelId} သို့ ပြောင်းလဲပြီးပါပြီ။`
          : `"${name}" ကို ဖွင့်ပြီးပါပြီ။`,
    },
    presetsPanel: {
      savedPresets: 'သိမ်းထားသော Preset များ',
      loadPresetHint: 'အသုံးပြုရန် Preset ကို နှိပ်ပါ',
      saveAsPreset: 'လက်ရှိကို Preset အဖြစ်သိမ်းမည်',
      presetNamePlaceholder: 'Preset အမည် (ဥပမာ - API Architect)...',
      linkCurrentModel: (modelId) => `Model တွဲသိမ်းမည် (${modelId})`,
      save: 'သိမ်းဆည်းမည်',
      update: 'ပြင်ဆင်သိမ်းမည်',
      cancel: 'မလုပ်တော့ပါ',
      deletePreset: 'Preset ဖျက်မည်',
      restoreDefaults: 'မူလ Preset များပြန်ယူမည်',
      emptyPresets: 'သိမ်းထားသော Preset မရှိသေးပါ။',
      editingPreset: (name) => `ရွေးထားသော Preset: ${name}`,
    },
    lab: {
      labButtonLabel: 'JSON နှင့် Tools Lab',
      labButtonTooltip:
        'Structured JSON (json_object / json_schema) နှင့် Function Tool Calling စမ်းသပ်ရန်',
      tabJson: 'Structured JSON',
      tabTools: 'Tool Sandbox',
      outputFormatLabel: 'အဖြေပုံစံ',
      formatText: 'Text',
      formatJsonObject: 'JSON Object',
      formatJsonSchema: 'JSON Schema',
      schemaNameLabel: 'Schema အမည်',
      schemaEditorLabel: 'JSON Schema သတ်မှတ်ချက်',
      formatJsonBtn: 'JSON စီမည်',
      resetSampleSchema: 'နမူနာ Schema',
      validSchema: 'JSON Schema မှန်ကန်သည်',
      jsonObjectNote:
        'response_format: { type: "json_object" } ဖြင့် ပေးပို့ပါမည်။ Model ကို JSON ထုတ်ပေးရန် ညွှန်ကြားထားပါ — အဖြေကို Browser ဘက်မှ စစ်ဆေးပေးမည်။',
      jsonSchemaNote:
        'response_format: { type: "json_schema", strict: true } ဖြင့် ပေးပို့ပါမည်။ အချို့ :free Model များသည် json_object ကိုသာ ပံ့ပိုးနိုင်ပါသည်။',
      requireParamsActive:
        'OpenRouter တွင် provider.require_parameters: true ကို အလိုအလျောက် ဖွင့်ထားသည်',
      enableToolsLabel: 'Function Tool Calling ဖွင့်မည်',
      toolsEditorLabel: 'OpenAI-Compatible tools JSON စာရင်း',
      loadBothStarters: 'နမူနာ Tool ၂ ခု ထည့်မည်',
      addTimeTool: '+ get_current_time',
      addQuotaTool: '+ calculate_quota_burn',
      toolsReadyCount: (count) => `Tool ${count} ခု အသင့်ဖြစ်ပြီ`,
      toolsOpenRouterNote:
        'Model မှ tool_calls ပြန်ပို့လာပါက အဖြေကို ပြင်ဆင် သို့မဟုတ် Mock လုပ်ပြီး role: "tool" အဖြစ် ပြန်ပေးပို့နိုင်သည်။',
      inspectorTitle: 'JSON နှင့် Schema စစ်ဆေးမှု',
      validJson: 'JSON မှန်ကန်သည်',
      invalidJson: 'JSON ပုံစံမှားယွင်းနေသည်',
      schemaPassed: 'Schema ကိုက်ညီသည်',
      schemaFailed: (count) => `Schema သတိပေးချက် ${count} ခု`,
      extractedFenceNote:
        'Model သည် JSON ကို Markdown code block ထဲတွင် ထည့်ပေးထားသည် (raw JSON မဟုတ်ပါ)။',
      copyJson: 'JSON ကူးယူမည်',
      copiedJson: 'JSON ကူးယူပြီး',
      downloadJson: 'JSON ဒေါင်းလုဒ်မည်',
      toolCallsTitle: (count) =>
        `Model မှ Tool ခေါ်ဆိုမှု ${count} ခု တောင်းဆိုထားသည်`,
      parsedArgs: 'Arguments (JSON)',
      rawArgs: 'Raw JSON',
      malformedArgsWarning:
        'Tool arguments JSON ပုံစံမမှန်ပါ — Raw JSON ကို စစ်ဆေးပါ သို့မဟုတ် ပြန်ကြိုးစားပါ။',
      invalidToolSchemaWarning:
        'Tool arguments များသည် သတ်မှတ်ထားသော JSON Schema နှင့် မကိုက်ညီပါ။ ရလဒ်မပို့မီ စစ်ဆေးပါ သို့မဟုတ် ပြန်ကြိုးစားပါ။',
      mockResultLabel: 'Tool လုပ်ဆောင်မှု ရလဒ် (role: "tool")',
      runSampleMock: 'နမူနာရလဒ် ထုတ်မည်',
      sendToolResults: 'Tool ရလဒ်ကို Model ထံ ပြန်ပို့မည်',
      toolResultsSubmitted: 'Tool ရလဒ်ကို နောက်တစ်ဆင့်အဖြစ် ပေးပို့ပြီးပါပြီ',
      toolRoleLabel: 'Tool ရလဒ်',
      invalidLabConfigAlert:
        'မပေးပို့မီ Lab Mode ထဲရှိ JSON syntax အမှားကို ဦးစွာပြင်ဆင်ပါ။',
    },
    bundle: {
      modalTitle: 'Portable Backup Bundle (.json)',
      closeLabel: 'Backup Bundle ပိတ်ရန်',
      tabExport: 'Export Bundle (.json)',
      tabImport: 'Import Bundle (.json)',
      secretGuardNote:
        'လုံခြုံရေးကာကွယ်ချက် — OPENROUTER_API_KEY နှင့် GEMINI_API_KEY အပါအဝင် API Key များကို Export တွင် လုံးဝမထည့်ဘဲ Import လုပ်ရာတွင်လည်း အလိုအလျောက် ဖယ်ရှားပေးသည်။',
      exportIntro:
        'Portable JSON backup ဖိုင်ထဲသို့ ထည့်သွင်းသိမ်းဆည်းလိုသော အပိုင်းများကို ရွေးချယ်ပါ။',
      selectSectionsLabel: 'ပါဝင်မည့် အပိုင်းများ',
      sectionPresets: 'System Prompt Preset များ',
      sectionPresetsDesc: 'သိမ်းဆည်းထားသော စနစ်ညွှန်ကြားချက် Preset များနှင့် တွဲထားသော အခမဲ့ Model ID များ။',
      sectionTools: 'Custom Tool သတ်မှတ်ချက်များ',
      sectionToolsDesc: 'Tool Sandbox တွင် ပြင်ဆင်ထားသော OpenAI-compatible function schema များ။',
      sectionChats: 'စကားဝိုင်း မှတ်တမ်းများ',
      sectionChatsDesc: 'စကားဝိုင်းအားလုံး၊ Tool ရလဒ်များ၊ စဉ်းစားပုံများနှင့် base64 ပူးတွဲပုံများ။',
      countPresets: (count) => `Preset ${count} ခု`,
      countTools: (count) => `Tool ${count} ခု`,
      countChats: (chats, messages, images) =>
        `စကားဝိုင်း ${chats} ခု · စာတို ${messages} ခု${images > 0 ? ` · ပုံ ${images} ပုံ` : ''}`,
      toolsSyntaxWarning:
        'လက်ရှိ Tool Sandbox JSON တွင် syntax အမှားရှိနေသဖြင့် ပြင်ဆင်ပြီးမှ Tool များ ပါဝင်ပါမည်။',
      exportButton: 'Export Bundle (.json)',
      exportFilenameHint: (filename) => `${filename} ဖိုင်ကို ဒေါင်းလုဒ်မည်`,
      importIntro:
        'FreeFlow backup ဖိုင် (.json) သို့မဟုတ် ယခင်စကားဝိုင်း Export ဖိုင်ကို ရွေးချယ်၍ စစ်ဆေးပြီး ပြန်လည်ထည့်သွင်းပါ။',
      fileTooLarge: 'Backup ဖိုင်သည် 25 MiB Import ကန့်သတ်ချက်ထက် ကြီးနေပါသည်။',
      chooseFileButton: 'Bundle ဖိုင် (.json) ရွေးမည်',
      dropFileHint: 'သို့မဟုတ် .json backup ဖိုင်ကို ဤနေရာသို့ ဆွဲချထည့်ပါ',
      selectedFileLabel: 'ရွေးထားသော ဖိုင်',
      changeFileButton: 'အခြားဖိုင် ရွေးမည်',
      detectedSummaryTitle: 'ဖိုင်အတွင်း စစ်ဆေးတွေ့ရှိသော အချက်အလက်များ',
      bundleVersionLabel: 'ဗားရှင်း',
      exportedAtLabel: 'ထုတ်ယူချိန်',
      notInBundle: 'ဤဖိုင်တွင် မပါဝင်ပါ',
      strippedSecretsNotice: (count) =>
        `လုံခြုံရေးကာကွယ်ချက်အရ ဖိုင်ထဲတွင် မတော်တဆပါလာသော API Key / Secret အကွက် ${count} ခုကို အလိုအလျောက် ဖယ်ရှားပြီးပါပြီ။`,
      importModeLabel: 'ထည့်သွင်းမည့် နည်းလမ်း',
      modeMergeTitle: 'ပေါင်းစပ်ထည့်သွင်းမည် (ID / အမည်အလိုက်)',
      modeMergeDesc:
        'လက်ရှိအချက်အလက်များကို ဆက်လက်ထားရှိပြီး တူညီသော ID သို့မဟုတ် အမည်များကို အသစ်ပြင်ဆင်ကာ အသစ်များကို ထပ်ပေါင်းပေးမည်။',
      modeReplaceTitle: 'ရွေးထားသော အပိုင်းများကို အစားထိုးမည်',
      modeReplaceDesc:
        'အောက်တွင် အမှန်ခြစ်ထားသော အပိုင်းများကိုသာ အစားထိုးမည်။ မရွေးထားသော အပိုင်းများ မပြောင်းလဲပါ။',
      replaceWarning:
        'အစားထိုးမှု (Replace) သည် အထက်တွင် ရွေးထားသော အပိုင်းများရှိ လက်ရှိဒေတာများကို အသစ်ဖြင့် အစားထိုးပါမည်။',
      applyImportButton: 'ရွေးထားသည်များကို ထည့်သွင်းမည်',
      cancelButton: 'ပိတ်မည်',
      toastExportTitle: 'Bundle ထုတ်ယူပြီး',
      toastExportMsg: (presets, tools, chats) =>
        `API Key များ မပါဝင်ဘဲ Backup သိမ်းဆည်းပြီးပါပြီ (Preset ${presets} ခု၊ Tool ${tools} ခု၊ စကားဝိုင်း ${chats} ခု)။`,
      toastImportTitle: 'Bundle ထည့်သွင်းပြီး',
      toastImportMsg: (mode, presets, tools, chats) =>
        `အခမဲ့ Model ကန့်သတ်ချက်ဖြင့် ${mode === 'replace' ? 'အစားထိုး' : 'ပေါင်းစပ်'}ထည့်သွင်းပြီးပါပြီ (Preset ${presets} ခု၊ Tool ${tools} ခု၊ စကားဝိုင်း ${chats} ခု)။`,
      sidebarBackupButton: 'Bundle',
      sidebarBackupTitle: 'JSON Backup Bundle ထုတ်ယူရန် သို့မဟုတ် ထည့်သွင်းရန်',
    },
    commandPalette: {
      placeholder: 'အခမဲ့ Model များ၊ Preset များ၊ Mode များ သို့မဟုတ် လုပ်ဆောင်ချက်များ ရှာဖွေရန်...',
      ariaLabel: 'Command Palette',
      noResults: 'ကိုက်ညီသော Model၊ Preset သို့မဟုတ် Command မတွေ့ပါ။',
      groupActions: 'Mode များနှင့် မြင်ကွင်းများ',
      groupPresets: 'System Prompt Preset များ',
      groupModels: 'အခမဲ့ Model များ ($0.00)',
      activeBadge: 'လက်ရှိ',
      visionBadge: 'Vision',
      footerNavigate: 'ရွေးချယ်ရန်',
      footerSelect: 'အသုံးပြုရန်',
      footerClose: 'ပိတ်ရန်',
      actionStandardChat: 'ပုံမှန် Chat Mode သို့ ပြောင်းမည်',
      actionStandardChatDesc: 'Lab panel ပိတ်ပြီး ပုံမှန် Markdown စကားဝိုင်းပုံစံသို့ ပြန်ပြောင်းမည်',
      actionOpenLab: 'Structured JSON နှင့် Tool-Calling Lab ဖွင့်မည်',
      actionOpenLabDesc: 'json_object၊ json_schema နှင့် function tools များ ပြင်ဆင်ရန်',
      actionSystemPrompt: 'စနစ် ညွှန်ကြားချက်နှင့် Preset များ ဖွင့်/ပိတ်မည်',
      actionSystemPromptDesc: 'System Prompt ပြင်ဆင်ရန် သို့မဟုတ် Preset များ စီမံရန်',
      actionNewChat: 'စကားဝိုင်းအသစ် စတင်မည်',
      actionNewChatDesc: 'လက်ရှိ Model ဆက်တင်ဖြင့် စကားဝိုင်းအသစ် ဖွင့်မည်',
      actionApiVault: 'API Key သိမ်းဆည်းရန် ဖွင့်မည်',
      actionApiVaultDesc: 'OpenRouter နှင့် Google Gemini API Key များ စီမံရန်',
      actionExportBundle: 'Backup Bundle (.json) ထုတ်ယူမည်',
      actionExportBundleDesc: 'Preset များ၊ Tool များနှင့် စကားဝိုင်းမှတ်တမ်းကို လုံခြုံစွာ သိမ်းဆည်းမည်',
      actionImportBundle: 'Backup Bundle (.json) ထည့်သွင်းမည်',
      actionImportBundleDesc: 'JSON backup ဖိုင်ကို စစ်ဆေး၍ ပေါင်းစပ် သို့မဟုတ် အစားထိုးထည့်သွင်းမည်',
      actionToggleLanguage: 'ဘာသာစကား ပြောင်းလဲမည် (EN / မြန်မာ)',
      actionToggleLanguageDesc: (targetLabel) =>
        `မျက်နှာပြင် ဘာသာစကားကို ${targetLabel} သို့ ချက်ချင်းပြောင်းလဲမည်`,
      actionModelDirectory: 'အခမဲ့ Model စာရင်းအပြည့် ဖွင့်မည်',
      actionModelDirectoryDesc: 'အတည်ပြုပြီး $0.00 Model အားလုံးကို ရှာဖွေရွေးချယ်ရန်',
      actionRefreshModels: 'OpenRouter :free Model စာရင်း အသစ်ပြန်ယူမည်',
      actionRefreshModelsDesc: 'OpenRouter API မှ နောက်ဆုံးရ အခမဲ့ Model စာရင်းကို ရယူမည်',
      actionShortcutsHelp: 'Keyboard ဖြတ်လမ်းခလုတ်များ ကြည့်မည်',
      actionShortcutsHelpDesc: 'အသုံးဝင်သော Keyboard Shortcut များအားလုံးကို ပြသမည်',
      actionAboutInfo: 'အခမဲ့စနစ် အချက်အလက်နှင့် စည်းမျဉ်းများ (About)',
      actionAboutInfoDesc:
        'OpenRouter/Gemini ကန့်သတ်ချက် ပြန်စချိန်၊ ကိုယ်ရေးလုံခြုံမှုနှင့် လက်ရှိစာရင်းများ ကြည့်ရန်',
    },
    shortcuts: {
      modalTitle: 'Keyboard ဖြတ်လမ်းခလုတ်များ',
      closeLabel: 'Keyboard ဖြတ်လမ်းခလုတ်များ ပိတ်ရန်',
      subtitle: 'Model များ၊ Preset များ၊ Mode များနှင့် စကားဝိုင်းလုပ်ဆောင်ချက်များကို အမြန်သုံးစွဲရန်။',
      sectionGlobal: 'အဓိက ဖြတ်လမ်းခလုတ်များ',
      sectionComposer: 'စာရိုက်အကွက် (Composer)',
      openPalette: 'Command Palette ဖွင့်ရန် သို့မဟုတ် ပိတ်ရန်',
      newChat: 'စကားဝိုင်းအသစ် စတင်ရန်',
      toggleHelp: 'Keyboard ဖြတ်လမ်းခလုတ်များ ဖွင့်/ပိတ်ရန်',
      escapeAction: 'ဖွင့်ထားသော Modal/Palette ပိတ်ရန် သို့မဟုတ် အဖြေထုတ်နေမှု ရပ်တန့်ရန်',
      sendMessage: 'စာတို ပေးပို့ရန်',
      insertNewline: 'စာကြောင်းအသစ် ဆင်းရန်',
      pasteImage: 'Clipboard မှ ပုံ Paste ထည့်ရန် (အများဆုံး ၄ ပုံ)',
      inputSafetyNote:
        'စာရိုက်အကွက်များအတွင်း စာရိုက်နေချိန်တွင် Ctrl/Cmd+K နှင့် Escape မှလွဲ၍ အခြားဖြတ်လမ်းခလုတ်များကို အလိုအလျောက် ခေတ္တရပ်ထားပါသည်။',
      close: 'ပိတ်မည်',
    },
    about: {
      modalTitle: 'အခမဲ့စနစ် အချက်အလက်နှင့် ဖွဲ့စည်းပုံ',
      closeLabel: 'အချက်အလက် မျက်နှာပြင် ပိတ်ရန်',
      subtitle:
        'OpenRouter :free နှင့် Google Gemini Free Tier ချိတ်ဆက်မှု စည်းမျဉ်းများ၊ Quota ပြန်စချိန်နှင့် ကိုယ်ရေးလုံခြုံမှု အကျဉ်းချုပ်။',
      sectionLiveCounts: 'လက်ရှိ စနစ်အခြေအနေ စာရင်းများ',
      configuredKeysLabel: 'ချိတ်ဆက်ထားသော API Key များ',
      configuredKeysNone: 'API Key မထည့်ရသေးပါ',
      loadedFreeModelsLabel: 'ရယူထားသော :free Model များ',
      loadedFreeModelsSub: (liveCount, geminiCount) =>
        `OpenRouter ${liveCount} ခု · Gemini အခမဲ့ ${geminiCount} ခု`,
      savedPresetsLabel: 'သိမ်းထားသော Prompt Preset များ',
      savedPresetsSub: (chatsCount) =>
        `Browser ထဲတွင် စကားဝိုင်း ${chatsCount} ခု သိမ်းထားသည်`,
      sectionProviderRules: 'Provider စည်းမျဉ်းများနှင့် Quota ပြန်စချိန်',
      openRouterTitle: 'OpenRouter :free Tier',
      openRouterResetBadge: '00:00 UTC တွင် ပြန်စသည်',
      openRouterBulletRpm:
        ':free Model အားလုံးအတွက် တစ်မိနစ်လျှင် အများဆုံး 20 requests/minute (RPM) ကန့်သတ်ထားသည်။',
      openRouterBulletDaily:
        'တစ်နေ့လျှင် 50 requests/day (< $10 all-time credits) သို့မဟုတ် 1,000 requests/day (>= $10 all-time credits) အထိ အသုံးပြုနိုင်ပြီး 00:00 UTC တွင် ပြန်လည်စတင်သည်။',
      openRouterBulletCaveat:
        'မအောင်မြင်သော တောင်းဆိုမှုနှင့် HTTP 429 များသည် နေ့စဉ်အကြိမ်ရေတွင် ထည့်တွက်ခံရပြီး လက်ကျန်ငွေ အနုတ် (< $0.00) ဖြစ်ပါက :free ခေါ်ဆိုမှုကို ပိတ်ထားမည်။',
      geminiTitle: 'Google Gemini API Free Tier',
      geminiResetBadge: 'Midnight PT တွင် ပြန်စသည်',
      geminiBulletReset:
        'RPM, TPM နှင့် RPD ကန့်သတ်ချက်များသည် Midnight Pacific Time (PT) တွင် နေ့စဉ် ပြန်လည်စတင်သည်။',
      geminiBulletModels:
        '/v1beta/models မှ generateContent ပံ့ပိုးသော gemini-* နှင့် gemma-* Model များကို အလိုအလျောက် ရယူပေးသည် (မူလအနေဖြင့် gemini-2.5-flash / gemini-2.5-flash-lite ကို အသုံးပြုသည်)။',
      sectionPrivacy: 'Zero-Cost Lock နှင့် ကိုယ်ရေးလုံခြုံမှု အကျဉ်းချုပ်',
      privacyZeroCostTitle: 'တင်းကြပ်သော $0.00 Zero-Cost Lock',
      privacyZeroCostBody:
        'Model ရွေးချယ်ချိန်၊ Auto-Failover၊ Preset ဖွင့်ချိန်နှင့် JSON Bundle ထည့်သွင်းချိန်တိုင်းတွင် အခကြေးငွေပေးရသော Model များကို အလိုအလျောက် တားဆီးထားသည်။',
      privacyByokTitle: 'Browser localStorage သီးသန့်နှင့် Key မပါသော Backup',
      privacyByokBody:
        'API Key များကို ဤ Browser ၏ localStorage ထဲတွင်သာ သိမ်းဆည်းပြီး OpenRouter သို့မဟုတ် Google API သို့ တိုက်ရိုက်ပေးပို့သည်။ freeflow-studio-backup-*.json Export ဖိုင်များတွင် API Key များ လုံးဝမပါဝင်ဘဲ Import တွင်လည်း မတော်တဆပါလာသော Key များကို အလိုအလျောက် ဖယ်ရှားပေးသည်။',
      privacyUpstreamTitle: 'Provider ဘက်မှ ဒေတာသိမ်းဆည်းမှု မူဝါဒ',
      privacyUpstreamBody:
        'အခမဲ့ Provider များပေါ်မူတည်၍ Zero Data Retention (ZDR / Training မလုပ်ပါ) နှင့် Model တိုးတက်စေရန် Prompt မှတ်တမ်းတင်ခြင်း (Free Tier logging) ကွာခြားနိုင်သဖြင့် အပေါ်ဘားရှိ လက်ရှိ Model ၏ Privacy မှတ်ချက်ကို စစ်ဆေးပါ။',
      sectionShortcuts: 'Keyboard ဖြတ်လမ်းခလုတ်များ အကျဉ်းချုပ်',
      openVaultCta: 'API Key သိမ်းဆည်းရန် ဖွင့်မည်',
      close: 'ပိတ်မည်',
    },
  },
};
