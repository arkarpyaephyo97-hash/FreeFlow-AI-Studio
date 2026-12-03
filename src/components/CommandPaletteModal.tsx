import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Cpu,
  Download,
  FlaskConical,
  Info,
  KeyRound,
  Keyboard,
  Languages,
  Layers,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import type {
  FreeModel,
  ProviderId,
  SystemPromptPreset,
} from '../types/studio';
import {
  formatContextLength,
  GEMINI_FREE_WHITELIST_MODELS,
  OPENROUTER_PRESET_MODELS,
} from '../lib/models';
import { getModKeyLabel } from '../hooks/useKeyboardShortcuts';
import { useI18n } from '../i18n/I18nContext';

type PaletteGroup = 'actions' | 'presets' | 'models';

interface PaletteItem {
  id: string;
  group: PaletteGroup;
  title: string;
  subtitle?: string;
  keywords: string;
  isActive?: boolean;
  metaText?: string;
  shortcut?: string[];
  icon: React.ReactNode;
  onSelect: () => void;
}

interface CommandPaletteModalProps {
  isOpen: boolean;
  activeProvider: ProviderId;
  activeModelId: string;
  liveOpenRouterModels: FreeModel[];
  liveGeminiModels?: FreeModel[];
  systemPresets: SystemPromptPreset[];
  selectedPresetId: string | null;
  isLabModeActive: boolean;
  onSelectModel: (provider: ProviderId, modelId: string) => void;
  onLoadPreset: (preset: SystemPromptPreset) => void;
  onSwitchStandardChat: () => void;
  onOpenLabMode: () => void;
  onToggleSystemPrompt: () => void;
  onNewChat: () => void;
  onOpenApiVault: () => void;
  onOpenExportBundle: () => void;
  onOpenImportBundle: () => void;
  onOpenModelDirectory: () => void;
  onRefreshModels: () => void;
  onToggleLanguage: () => void;
  onOpenShortcutsHelp: () => void;
  onOpenAboutInfo: () => void;
  onClose: () => void;
}

/**
 * Lightweight zero-dependency fuzzy scorer.
 * Supports multi-word queries, substring bonuses, word-boundary bonuses, and subsequence matches.
 */
function fuzzyScore(rawQuery: string, target: string): number {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return 1;

  const haystack = target.toLowerCase();
  if (haystack === query) return 200;
  if (haystack.startsWith(query)) return 150;

  const directIdx = haystack.indexOf(query);
  if (directIdx >= 0) {
    const boundaryBonus =
      directIdx === 0 || /[\s/:\-_.]/.test(haystack[directIdx - 1]) ? 25 : 0;
    return 110 + boundaryBonus - Math.min(30, directIdx);
  }

  // Multi-token AND match (e.g. "gemini vision" or "free coding")
  const tokens = query.split(/\s+/).filter(Boolean);
  if (tokens.length > 1) {
    let tokenTotal = 0;
    for (const token of tokens) {
      const s = fuzzyScore(token, haystack);
      if (s <= 0) return 0;
      tokenTotal += s;
    }
    return Math.round(tokenTotal / tokens.length);
  }

  // Single-token subsequence fuzzy match
  let qIdx = 0;
  let score = 0;
  let consecutive = 0;

  for (let i = 0; i < haystack.length && qIdx < query.length; i++) {
    if (haystack[i] === query[qIdx]) {
      consecutive += 1;
      const boundary = i === 0 || /[\s/:\-_.]/.test(haystack[i - 1]);
      score += 6 + consecutive * 3 + (boundary ? 8 : 0);
      qIdx += 1;
    } else {
      consecutive = 0;
    }
  }

  if (qIdx < query.length) return 0;
  return Math.max(1, score - Math.floor(haystack.length / 20));
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  activeProvider,
  activeModelId,
  liveOpenRouterModels,
  liveGeminiModels = [],
  systemPresets,
  selectedPresetId,
  isLabModeActive,
  onSelectModel,
  onLoadPreset,
  onSwitchStandardChat,
  onOpenLabMode,
  onToggleSystemPrompt,
  onNewChat,
  onOpenApiVault,
  onOpenExportBundle,
  onOpenImportBundle,
  onOpenModelDirectory,
  onRefreshModels,
  onToggleLanguage,
  onOpenShortcutsHelp,
  onOpenAboutInfo,
  onClose,
}) => {
  const { lang, t } = useI18n();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const modKey = useMemo(() => getModKeyLabel(), []);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => {
        inputRef.current?.focus();
      }, 20);
    }
  }, [isOpen]);

  // Combine curated zero-cost presets + verified live OpenRouter :free & Gemini models
  const allFreeModels = useMemo(() => {
    const byKey = new Map<string, FreeModel>();
    for (const m of OPENROUTER_PRESET_MODELS) {
      byKey.set(`${m.provider}:${m.id}`, m);
    }
    for (const live of liveOpenRouterModels) {
      const key = `${live.provider}:${live.id}`;
      const existing = byKey.get(key);
      if (existing) {
        byKey.set(key, {
          ...existing,
          contextLength: live.contextLength || existing.contextLength,
          supportsVision: live.supportsVision || existing.supportsVision,
          isLiveVerified: true,
        });
      } else {
        byKey.set(key, live);
      }
    }
    const geminiPool =
      liveGeminiModels.length > 0
        ? liveGeminiModels
        : GEMINI_FREE_WHITELIST_MODELS;
    for (const g of geminiPool) {
      byKey.set(`gemini:${g.id}`, g);
    }
    return Array.from(byKey.values());
  }, [liveGeminiModels, liveOpenRouterModels]);

  const allItems = useMemo<PaletteItem[]>(() => {
    const targetLangLabel = lang === 'en' ? 'မြန်မာ (Burmese)' : 'English (EN)';

    const actionItems: PaletteItem[] = [
      {
        id: 'action:standard-chat',
        group: 'actions',
        title: t.commandPalette.actionStandardChat,
        subtitle: t.commandPalette.actionStandardChatDesc,
        keywords: 'chat standard mode text markdown normal',
        isActive: !isLabModeActive,
        icon: <MessageSquare className="h-4 w-4 text-sky-400 shrink-0" />,
        onSelect: onSwitchStandardChat,
      },
      {
        id: 'action:lab-mode',
        group: 'actions',
        title: t.commandPalette.actionOpenLab,
        subtitle: t.commandPalette.actionOpenLabDesc,
        keywords:
          'lab structured json schema tool calling sandbox function json_object json_schema',
        isActive: isLabModeActive,
        icon: <FlaskConical className="h-4 w-4 text-sky-400 shrink-0" />,
        onSelect: onOpenLabMode,
      },
      {
        id: 'action:new-chat',
        group: 'actions',
        title: t.commandPalette.actionNewChat,
        subtitle: t.commandPalette.actionNewChatDesc,
        keywords: 'new chat conversation session clear',
        shortcut: [modKey, 'Shift', 'N'],
        icon: <Plus className="h-4 w-4 text-sky-400 shrink-0" />,
        onSelect: onNewChat,
      },
      {
        id: 'action:system-prompt',
        group: 'actions',
        title: t.commandPalette.actionSystemPrompt,
        subtitle: t.commandPalette.actionSystemPromptDesc,
        keywords: 'system prompt presets drawer instructions',
        icon: <SlidersHorizontal className="h-4 w-4 text-sky-400 shrink-0" />,
        onSelect: onToggleSystemPrompt,
      },
      {
        id: 'action:api-vault',
        group: 'actions',
        title: t.commandPalette.actionApiVault,
        subtitle: t.commandPalette.actionApiVaultDesc,
        keywords: 'api keys vault byok openrouter gemini credentials settings',
        icon: <KeyRound className="h-4 w-4 text-sky-400 shrink-0" />,
        onSelect: onOpenApiVault,
      },
      {
        id: 'action:export-bundle',
        group: 'actions',
        title: t.commandPalette.actionExportBundle,
        subtitle: t.commandPalette.actionExportBundleDesc,
        keywords: 'export backup json bundle download presets tools chats',
        icon: <Download className="h-4 w-4 text-sky-400 shrink-0" />,
        onSelect: onOpenExportBundle,
      },
      {
        id: 'action:import-bundle',
        group: 'actions',
        title: t.commandPalette.actionImportBundle,
        subtitle: t.commandPalette.actionImportBundleDesc,
        keywords: 'import restore backup json bundle upload merge replace',
        icon: <Upload className="h-4 w-4 text-sky-400 shrink-0" />,
        onSelect: onOpenImportBundle,
      },
      {
        id: 'action:toggle-language',
        group: 'actions',
        title: t.commandPalette.actionToggleLanguage,
        subtitle: t.commandPalette.actionToggleLanguageDesc(targetLangLabel),
        keywords: 'language burmese myanmar english en my toggle translate မြန်မာ',
        icon: <Languages className="h-4 w-4 text-sky-400 shrink-0" />,
        onSelect: onToggleLanguage,
      },
      {
        id: 'action:model-directory',
        group: 'actions',
        title: t.commandPalette.actionModelDirectory,
        subtitle: t.commandPalette.actionModelDirectoryDesc,
        keywords: 'model directory browse catalog filter zdr vision',
        icon: <Layers className="h-4 w-4 text-sky-400 shrink-0" />,
        onSelect: onOpenModelDirectory,
      },
      {
        id: 'action:refresh-models',
        group: 'actions',
        title: t.commandPalette.actionRefreshModels,
        subtitle: t.commandPalette.actionRefreshModelsDesc,
        keywords: 'refresh sync models openrouter live free catalog',
        icon: <RefreshCw className="h-4 w-4 text-sky-400 shrink-0" />,
        onSelect: onRefreshModels,
      },
      {
        id: 'action:shortcuts',
        group: 'actions',
        title: t.commandPalette.actionShortcutsHelp,
        subtitle: t.commandPalette.actionShortcutsHelpDesc,
        keywords: 'keyboard shortcuts cheatsheet hotkeys help',
        shortcut: [modKey, '/'],
        icon: <Keyboard className="h-4 w-4 text-sky-400 shrink-0" />,
        onSelect: onOpenShortcutsHelp,
      },
      {
        id: 'action:about-info',
        group: 'actions',
        title: t.commandPalette.actionAboutInfo,
        subtitle: t.commandPalette.actionAboutInfoDesc,
        keywords:
          'about info architecture quota reset 00:00 utc midnight pt privacy zdr free tier limits rpm rpd',
        icon: <Info className="h-4 w-4 text-sky-400 shrink-0" />,
        onSelect: onOpenAboutInfo,
      },
    ];

    const presetItems: PaletteItem[] = systemPresets.map((preset) => ({
      id: `preset:${preset.id}`,
      group: 'presets',
      title: preset.name,
      subtitle: preset.preferredModelId
        ? `${preset.preferredModelId} · ${preset.systemPrompt.slice(0, 80)}`
        : preset.systemPrompt.slice(0, 96),
      keywords: `preset system prompt ${preset.name} ${preset.preferredModelId ?? ''} ${preset.systemPrompt}`,
      isActive: selectedPresetId === preset.id,
      icon: <SlidersHorizontal className="h-4 w-4 text-emerald-400 shrink-0" />,
      onSelect: () => onLoadPreset(preset),
    }));

    const modelItems: PaletteItem[] = allFreeModels.map((model) => {
      const providerLabel =
        model.provider === 'gemini' ? 'Gemini Free' : 'OpenRouter :free';
      const metaParts = [
        providerLabel,
        formatContextLength(model.contextLength),
        model.supportsVision ? t.commandPalette.visionBadge : null,
      ].filter(Boolean);

      return {
        id: `model:${model.provider}:${model.id}`,
        group: 'models',
        title: model.name,
        subtitle: model.id,
        keywords: `model ${model.name} ${model.id} ${model.provider} ${providerLabel} ${model.supportsVision ? 'vision multimodal image' : 'text code'} ${model.privacyTier}`,
        isActive:
          activeProvider === model.provider && activeModelId === model.id,
        metaText: metaParts.join(' · '),
        icon: <Cpu className="h-4 w-4 text-slate-400 shrink-0" />,
        onSelect: () => onSelectModel(model.provider, model.id),
      };
    });

    return [...actionItems, ...presetItems, ...modelItems];
  }, [
    activeModelId,
    activeProvider,
    allFreeModels,
    isLabModeActive,
    lang,
    modKey,
    onLoadPreset,
    onNewChat,
    onOpenApiVault,
    onOpenAboutInfo,
    onOpenExportBundle,
    onOpenImportBundle,
    onOpenLabMode,
    onOpenModelDirectory,
    onOpenShortcutsHelp,
    onRefreshModels,
    onSelectModel,
    onSwitchStandardChat,
    onToggleLanguage,
    onToggleSystemPrompt,
    selectedPresetId,
    systemPresets,
    t,
  ]);

  const filteredSections = useMemo(() => {
    const trimmed = query.trim();
    const scored = allItems
      .map((item) => {
        if (!trimmed) return { item, score: 1 };
        const titleScore = fuzzyScore(trimmed, item.title) * 1.4;
        const subScore = item.subtitle ? fuzzyScore(trimmed, item.subtitle) * 1.15 : 0;
        const kwScore = fuzzyScore(trimmed, item.keywords);
        const best = Math.max(titleScore, subScore, kwScore);
        return { item, score: best };
      })
      .filter((entry) => entry.score > 0);

    if (trimmed) {
      scored.sort((a, b) => b.score - a.score);
    }

    const rawGroups: Array<{
      group: PaletteGroup;
      label: string;
      items: PaletteItem[];
    }> = [
      {
        group: 'actions',
        label: t.commandPalette.groupActions,
        items: scored.filter((s) => s.item.group === 'actions').map((s) => s.item),
      },
      {
        group: 'presets',
        label: t.commandPalette.groupPresets,
        items: scored.filter((s) => s.item.group === 'presets').map((s) => s.item),
      },
      {
        group: 'models',
        label: t.commandPalette.groupModels,
        items: scored
          .filter((s) => s.item.group === 'models')
          .map((s) => s.item)
          .slice(0, trimmed ? 30 : 20),
      },
    ];

    return rawGroups.filter((section) => section.items.length > 0);
  }, [allItems, query, t]);

  const flatItems = useMemo(
    () => filteredSections.flatMap((s) => s.items),
    [filteredSections]
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (activeIndex >= flatItems.length && flatItems.length > 0) {
      setActiveIndex(flatItems.length - 1);
    }
  }, [activeIndex, flatItems.length]);

  useEffect(() => {
    if (!isOpen || flatItems.length === 0) return;
    const activeEl = listRef.current?.querySelector<HTMLElement>(
      `[data-palette-index="${activeIndex}"]`
    );
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, flatItems.length, isOpen]);

  if (!isOpen) return null;

  const executeItem = (item: PaletteItem) => {
    onClose();
    item.onSelect();
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (flatItems.length > 0) {
        setActiveIndex((prev) => (prev + 1) % flatItems.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (flatItems.length > 0) {
        setActiveIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = flatItems[activeIndex];
      if (target) {
        executeItem(target);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  let runningIndex = 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-[10vh] pb-8 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={t.commandPalette.ariaLabel}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[76vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-700/90 bg-[#0F1623] shadow-2xl">
        {/* Search Input Header */}
        <div className="flex items-center gap-3 border-b border-slate-800 bg-[#0B101B] px-4 py-3.5">
          <Search className="h-4 w-4 text-sky-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder={t.commandPalette.placeholder}
            aria-label={t.commandPalette.placeholder}
            className="w-full bg-transparent text-sm leading-relaxed text-slate-100 placeholder-slate-500 focus:outline-none"
          />
          <kbd className="hidden sm:inline-flex items-center rounded border border-slate-700 bg-[#090D16] px-1.5 py-0.5 font-mono text-[10px] text-slate-400 shrink-0">
            Esc
          </kbd>
        </div>

        {/* Grouped Results List */}
        <div ref={listRef} className="flex-1 overflow-y-auto py-2">
          {flatItems.length === 0 ? (
            <div className="px-6 py-10 text-center text-xs leading-relaxed text-slate-400">
              {t.commandPalette.noResults}
            </div>
          ) : (
            <div className="space-y-3 px-2">
              {filteredSections.map((section) => (
                <div key={section.group}>
                  <div className="px-3 py-1.5 text-[11px] leading-relaxed font-semibold text-slate-400">
                    {section.label}
                  </div>
                  <div className="space-y-0.5">
                    {section.items.map((item) => {
                      const idx = runningIndex;
                      runningIndex += 1;
                      const isHighlighted = idx === activeIndex;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          data-palette-index={idx}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => executeItem(item)}
                          className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors ${
                            isHighlighted
                              ? 'bg-sky-500/15 text-white'
                              : 'text-slate-300 hover:bg-slate-800/60'
                          }`}
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            {item.icon}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="truncate text-xs leading-relaxed font-medium text-slate-100">
                                  {item.title}
                                </span>
                                {item.isActive && (
                                  <span className="inline-flex items-center gap-1 text-[11px] leading-relaxed font-medium text-emerald-400 shrink-0">
                                    <Check className="h-3 w-3 shrink-0" />
                                    <span>{t.commandPalette.activeBadge}</span>
                                  </span>
                                )}
                              </div>
                              {item.subtitle && (
                                <div className="truncate font-mono text-[11px] text-slate-400">
                                  {item.subtitle}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {item.metaText && (
                              <span className="hidden sm:inline font-mono text-[11px] tabular-nums text-slate-400 whitespace-nowrap">
                                {item.metaText}
                              </span>
                            )}
                            {item.shortcut && (
                              <span className="inline-flex items-center gap-1">
                                {item.shortcut.map((key) => (
                                  <kbd
                                    key={key}
                                    className="rounded border border-slate-700 bg-[#090D16] px-1.5 py-0.5 font-mono text-[10px] text-slate-300"
                                  >
                                    {key}
                                  </kbd>
                                ))}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Keyboard Legend */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-[#0B101B] px-4 py-2.5 text-[11px] leading-relaxed text-slate-400">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <kbd className="rounded border border-slate-700 bg-[#090D16] px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                ↑↓
              </kbd>
              <span>{t.commandPalette.footerNavigate}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="rounded border border-slate-700 bg-[#090D16] px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                Enter
              </kbd>
              <span>{t.commandPalette.footerSelect}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="rounded border border-slate-700 bg-[#090D16] px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                Esc
              </kbd>
              <span>{t.commandPalette.footerClose}</span>
            </span>
          </div>
          <span className="font-mono text-[10px] tabular-nums text-slate-500">
            {flatItems.length}
          </span>
        </div>
      </div>
    </div>
  );
};
