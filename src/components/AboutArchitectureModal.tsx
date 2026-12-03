import React, { useMemo } from 'react';
import {
  Clock,
  Info,
  KeyRound,
  Keyboard,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import { GEMINI_FREE_WHITELIST_MODELS } from '../lib/models';
import { getModKeyLabel } from '../hooks/useKeyboardShortcuts';
import { useI18n } from '../i18n/I18nContext';

interface AboutArchitectureModalProps {
  isOpen: boolean;
  hasOpenRouterKey: boolean;
  hasGeminiKey: boolean;
  liveOpenRouterCount: number;
  liveGeminiCount?: number;
  presetsCount: number;
  conversationsCount: number;
  onOpenVault: () => void;
  onClose: () => void;
}

export const AboutArchitectureModal: React.FC<AboutArchitectureModalProps> = ({
  isOpen,
  hasOpenRouterKey,
  hasGeminiKey,
  liveOpenRouterCount,
  liveGeminiCount = 0,
  presetsCount,
  conversationsCount,
  onOpenVault,
  onClose,
}) => {
  const { t } = useI18n();
  const modKey = useMemo(() => getModKeyLabel(), []);

  if (!isOpen) return null;

  const configuredKeysCount =
    (hasOpenRouterKey ? 1 : 0) + (hasGeminiKey ? 1 : 0);
  const configuredProviderNames = [
    hasOpenRouterKey ? 'OpenRouter' : null,
    hasGeminiKey ? 'Gemini' : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const geminiFreeCount =
    liveGeminiCount > 0 ? liveGeminiCount : GEMINI_FREE_WHITELIST_MODELS.length;
  const totalLoadedFreeModels = liveOpenRouterCount + geminiFreeCount;

  const shortcutsList: Array<{ label: string; keys: string[] }> = [
    { label: t.shortcuts.openPalette, keys: [modKey, 'K'] },
    { label: t.shortcuts.newChat, keys: [modKey, 'Shift', 'N'] },
    { label: t.shortcuts.toggleHelp, keys: [modKey, '/'] },
    { label: t.shortcuts.escapeAction, keys: ['Esc'] },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl border border-slate-800 bg-[#0F1623] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <Info className="h-5 w-5 text-sky-400 shrink-0" />
            <h2
              id="about-modal-title"
              className="text-base leading-relaxed font-semibold text-white truncate"
            >
              {t.about.modalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            aria-label={t.about.closeLabel}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          <p className="text-xs leading-relaxed text-slate-400">
            {t.about.subtitle}
          </p>

          {/* 1. Live Session Counts */}
          <section className="space-y-2.5">
            <h3 className="text-xs leading-relaxed font-semibold text-slate-300">
              {t.about.sectionLiveCounts}
            </h3>
            <div className="grid grid-cols-1 divide-y divide-slate-800 rounded-lg border border-slate-800 bg-[#090D16] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <div className="px-4 py-3">
                <div className="text-[11px] leading-relaxed text-slate-400">
                  {t.about.configuredKeysLabel}
                </div>
                <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-white">
                  {configuredKeysCount} / 2
                </div>
                <div className="mt-0.5 text-[11px] leading-relaxed text-slate-400 truncate">
                  {configuredProviderNames || t.about.configuredKeysNone}
                </div>
              </div>

              <div className="px-4 py-3">
                <div className="text-[11px] leading-relaxed text-slate-400">
                  {t.about.loadedFreeModelsLabel}
                </div>
                <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-sky-300">
                  {totalLoadedFreeModels}
                </div>
                <div className="mt-0.5 font-mono text-[11px] leading-relaxed text-slate-400 tabular-nums">
                  {t.about.loadedFreeModelsSub(
                    liveOpenRouterCount,
                    geminiFreeCount
                  )}
                </div>
              </div>

              <div className="px-4 py-3">
                <div className="text-[11px] leading-relaxed text-slate-400">
                  {t.about.savedPresetsLabel}
                </div>
                <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-emerald-300">
                  {presetsCount}
                </div>
                <div className="mt-0.5 text-[11px] leading-relaxed text-slate-400 tabular-nums">
                  {t.about.savedPresetsSub(conversationsCount)}
                </div>
              </div>
            </div>
          </section>

          {/* 2. Provider Rules & Quota Resets */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-sky-400 shrink-0" />
              <h3 className="text-xs leading-relaxed font-semibold text-slate-200">
                {t.about.sectionProviderRules}
              </h3>
            </div>

            <div className="divide-y divide-slate-800 rounded-lg border border-slate-800 bg-[#090D16]">
              {/* OpenRouter :free */}
              <div className="p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs leading-relaxed font-semibold text-white">
                    {t.about.openRouterTitle}
                  </span>
                  <span className="font-mono text-[11px] font-medium text-sky-300 tabular-nums">
                    {t.about.openRouterResetBadge}
                  </span>
                </div>
                <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-300">
                  <li>{t.about.openRouterBulletRpm}</li>
                  <li>{t.about.openRouterBulletDaily}</li>
                  <li className="text-amber-200/90">
                    {t.about.openRouterBulletCaveat}
                  </li>
                </ul>
              </div>

              {/* Google Gemini Free Tier */}
              <div className="p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs leading-relaxed font-semibold text-white">
                    {t.about.geminiTitle}
                  </span>
                  <span className="font-mono text-[11px] font-medium text-emerald-300 tabular-nums">
                    {t.about.geminiResetBadge}
                  </span>
                </div>
                <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-300">
                  <li>{t.about.geminiBulletReset}</li>
                  <li>{t.about.geminiBulletModels}</li>
                </ul>
              </div>
            </div>
          </section>

          {/* 3. Zero-Cost Lock & Privacy Summary */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
              <h3 className="text-xs leading-relaxed font-semibold text-slate-200">
                {t.about.sectionPrivacy}
              </h3>
            </div>

            <div className="divide-y divide-slate-800 rounded-lg border border-slate-800 bg-[#090D16]">
              <div className="p-3.5 space-y-1">
                <div className="flex items-center gap-1.5 text-xs leading-relaxed font-semibold text-emerald-300">
                  <Lock className="h-3.5 w-3.5 shrink-0" />
                  <span>{t.about.privacyZeroCostTitle}</span>
                </div>
                <p className="text-xs leading-relaxed text-slate-300">
                  {t.about.privacyZeroCostBody}
                </p>
              </div>
              <div className="p-3.5 space-y-1">
                <div className="text-xs leading-relaxed font-semibold text-slate-100">
                  {t.about.privacyByokTitle}
                </div>
                <p className="text-xs leading-relaxed text-slate-300">
                  {t.about.privacyByokBody}
                </p>
              </div>
              <div className="p-3.5 space-y-1">
                <div className="text-xs leading-relaxed font-semibold text-slate-100">
                  {t.about.privacyUpstreamTitle}
                </div>
                <p className="text-xs leading-relaxed text-slate-300">
                  {t.about.privacyUpstreamBody}
                </p>
              </div>
            </div>
          </section>

          {/* 4. Keyboard Shortcuts Reference */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Keyboard className="h-4 w-4 text-sky-400 shrink-0" />
              <h3 className="text-xs leading-relaxed font-semibold text-slate-200">
                {t.about.sectionShortcuts}
              </h3>
            </div>
            <div className="divide-y divide-slate-800/80 rounded-lg border border-slate-800 bg-[#090D16]">
              {shortcutsList.map((row) => (
                <div
                  key={row.keys.join('+')}
                  className="flex items-center justify-between gap-3 px-4 py-2.5"
                >
                  <span className="text-xs leading-relaxed text-slate-200">
                    {row.label}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    {row.keys.map((key) => (
                      <kbd
                        key={key}
                        className="rounded border border-slate-700 bg-[#0F1623] px-2 py-0.5 font-mono text-[11px] font-medium text-slate-200"
                      >
                        {key}
                      </kbd>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 px-6 py-3.5">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenVault();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#090D16] px-3.5 py-1.5 text-xs leading-relaxed font-medium text-slate-200 transition-colors hover:border-sky-500/50 hover:text-white whitespace-nowrap"
          >
            <KeyRound className="h-3.5 w-3.5 text-sky-400 shrink-0" />
            <span>{t.about.openVaultCta}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-sky-500 px-4 py-1.5 text-xs leading-relaxed font-semibold text-slate-950 transition-colors hover:bg-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 whitespace-nowrap"
          >
            {t.about.close}
          </button>
        </div>
      </div>
    </div>
  );
};
