import React, { useMemo, useState } from 'react';
import {
  Check,
  Eye,
  Info,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
  AlertTriangle,
} from 'lucide-react';
import type { FreeModel, ProviderId } from '../types/studio';
import {
  formatContextLength,
  GEMINI_FREE_WHITELIST_MODELS,
  OPENROUTER_PRESET_MODELS,
} from '../lib/models';
import { useI18n } from '../i18n/I18nContext';

interface ModelDirectoryModalProps {
  isOpen: boolean;
  activeProvider: ProviderId;
  activeModelId: string;
  liveOpenRouterModels: FreeModel[];
  liveGeminiModels?: FreeModel[];
  isLoadingModels: boolean;
  modelsError: string | null;
  onRefreshModels: () => void;
  onSelectModel: (provider: ProviderId, modelId: string) => void;
  onClose: () => void;
}

type DirectoryFilter = 'all' | 'openrouter' | 'gemini' | 'vision' | 'zdr';

export const ModelDirectoryModal: React.FC<ModelDirectoryModalProps> = ({
  isOpen,
  activeProvider,
  activeModelId,
  liveOpenRouterModels,
  liveGeminiModels = [],
  isLoadingModels,
  modelsError,
  onRefreshModels,
  onSelectModel,
  onClose,
}) => {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<DirectoryFilter>('all');

  const combinedModels = useMemo(() => {
    const byKey = new Map<string, FreeModel>();

    for (const preset of OPENROUTER_PRESET_MODELS) {
      byKey.set(`openrouter:${preset.id}`, preset);
    }

    for (const live of liveOpenRouterModels) {
      const key = `openrouter:${live.id}`;
      const existing = byKey.get(key);
      if (existing) {
        byKey.set(key, {
          ...existing,
          contextLength: live.contextLength || existing.contextLength,
          supportsVision: live.supportsVision || existing.supportsVision,
          description: live.description || existing.description,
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return combinedModels.filter((m) => {
      if (filter === 'openrouter' && m.provider !== 'openrouter') return false;
      if (filter === 'gemini' && m.provider !== 'gemini') return false;
      if (filter === 'vision' && !m.supportsVision) return false;
      if (filter === 'zdr' && m.privacyTier !== 'zdr') return false;

      if (!q) return true;
      return (
        m.id.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        (m.description?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [combinedModels, filter, query]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="model-directory-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-xl border border-slate-800 bg-[#0F1623] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-800 px-6 py-4">
          <div className="min-w-0">
            <h2
              id="model-directory-title"
              className="text-base leading-relaxed font-semibold text-white"
            >
              {t.directory.title}
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
              {t.directory.subtitle}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onRefreshModels}
              disabled={isLoadingModels}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs leading-relaxed font-medium text-slate-200 transition-colors hover:bg-slate-700 disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 shrink-0 ${isLoadingModels ? 'animate-spin' : ''}`}
              />
              <span>{t.directory.refreshModels}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
              aria-label={t.vault.close}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Search + Filter Controls */}
        <div className="space-y-3 border-b border-slate-800 px-6 py-3.5">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.directory.searchPlaceholder}
              className="w-full rounded-lg border border-slate-700/80 bg-[#090D16] py-2 pr-3.5 pl-10 text-sm leading-relaxed text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#090D16] p-1 border border-slate-800/80">
              {(
                [
                  ['all', t.directory.filterAll(combinedModels.length)],
                  ['openrouter', t.directory.filterOpenRouter],
                  ['gemini', t.directory.filterGemini],
                  ['vision', t.directory.filterVision],
                  ['zdr', t.directory.filterZdr],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`rounded-md px-2.5 py-1.5 text-xs leading-relaxed font-medium transition-colors whitespace-nowrap ${
                    filter === key
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5 text-xs leading-relaxed text-emerald-400">
              <Lock className="h-3.5 w-3.5 shrink-0" />
              <span>{t.directory.zeroCostLock}</span>
            </div>
          </div>

          {modelsError && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-200">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span>
                {t.directory.catalogErrorPrefix} {modelsError}.{' '}
                {t.directory.catalogErrorFallback}
              </span>
            </div>
          )}
        </div>

        {/* Model List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-800/70">
          {filtered.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm leading-relaxed text-slate-400">
              {t.directory.emptyState}
            </div>
          ) : (
            filtered.map((model) => {
              const isSelected =
                model.provider === activeProvider && model.id === activeModelId;
              return (
                <button
                  key={`${model.provider}:${model.id}`}
                  type="button"
                  onClick={() => {
                    onSelectModel(model.provider, model.id);
                    onClose();
                  }}
                  className={`flex w-full items-start justify-between gap-4 px-6 py-3.5 text-left transition-colors hover:bg-slate-800/40 ${
                    isSelected ? 'bg-sky-500/10' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm text-slate-100 truncate">
                        {model.name}
                      </span>
                      {isSelected && (
                        <Check className="h-4 w-4 shrink-0 text-sky-400" />
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs leading-relaxed text-slate-400">
                      <span className="font-mono text-slate-300">
                        {model.id}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {model.provider === 'gemini'
                          ? 'Google Gemini'
                          : 'OpenRouter'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatContextLength(model.contextLength)}{' '}
                        {t.directory.ctxSuffix}
                      </span>
                      {model.supportsVision && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-sky-300">
                            <Eye className="h-3 w-3 shrink-0" />
                            {t.directory.visionTag}
                          </span>
                        </>
                      )}
                      {model.isLiveVerified && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-400">
                            {t.directory.liveVerified}
                          </span>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] leading-relaxed">
                      {model.privacyTier === 'zdr' ? (
                        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      ) : model.privacyTier === 'no-training' ? (
                        <Info className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400/90" />
                      )}
                      <span
                        className={
                          model.privacyTier === 'zdr'
                            ? 'text-emerald-300/90'
                            : model.privacyTier === 'no-training'
                              ? 'text-sky-300/90'
                              : 'text-amber-300/85'
                        }
                      >
                        {t.privacy[model.privacyTier]}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
