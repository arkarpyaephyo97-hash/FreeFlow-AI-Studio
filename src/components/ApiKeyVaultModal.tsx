import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
  Trash2,
  X,
  AlertCircle,
  AlertTriangle,
  ExternalLink,
  Info,
} from 'lucide-react';
import type {
  ApiKeys,
  FreeModel,
  OpenRouterQuota,
  ProviderId,
} from '../types/studio';
import {
  checkGeminiKeyFormat,
  testProviderConnection,
  type ConnectionTestResult,
} from '../lib/aiClient';
import { useI18n } from '../i18n/I18nContext';

interface ApiKeyVaultModalProps {
  isOpen: boolean;
  initialFocusProvider?: ProviderId | null;
  promptNotice?: string | null;
  keys: ApiKeys;
  hasBuiltInGeminiKey: boolean;
  onSaveKeys: (keys: ApiKeys) => boolean;
  onOpenRouterQuotaUpdated: (quota: OpenRouterQuota) => void;
  onGeminiModelsUpdated: (models: FreeModel[]) => void;
  onClose: () => void;
}

export const ApiKeyVaultModal: React.FC<ApiKeyVaultModalProps> = ({
  isOpen,
  initialFocusProvider,
  promptNotice,
  keys,
  hasBuiltInGeminiKey,
  onSaveKeys,
  onOpenRouterQuotaUpdated,
  onGeminiModelsUpdated,
  onClose,
}) => {
  const { t } = useI18n();
  const [draftOpenRouter, setDraftOpenRouter] = useState(keys.openrouter);
  const [draftGemini, setDraftGemini] = useState(keys.gemini);
  const [showOpenRouter, setShowOpenRouter] = useState(false);
  const [showGemini, setShowGemini] = useState(false);
  const [testingProvider, setTestingProvider] = useState<ProviderId | null>(null);
  const [testResults, setTestResults] = useState<
    Partial<Record<ProviderId, ConnectionTestResult>>
  >({});
  const [savedNotice, setSavedNotice] = useState(false);

  const openRouterInputRef = useRef<HTMLInputElement>(null);
  const geminiInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setDraftOpenRouter(keys.openrouter);
      setDraftGemini(keys.gemini);
      setSavedNotice(false);
      setTimeout(() => {
        if (initialFocusProvider === 'gemini') {
          geminiInputRef.current?.focus();
        } else if (initialFocusProvider === 'openrouter') {
          openRouterInputRef.current?.focus();
        }
      }, 60);
    }
  }, [isOpen, keys, initialFocusProvider]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const saved = onSaveKeys({
      openrouter: draftOpenRouter.trim(),
      gemini: draftGemini.trim(),
    });
    setSavedNotice(saved);
    setTimeout(() => setSavedNotice(false), 2200);
  };

  const handleClear = (provider: ProviderId) => {
    const next: ApiKeys = {
      openrouter: provider === 'openrouter' ? '' : draftOpenRouter.trim(),
      gemini: provider === 'gemini' ? '' : draftGemini.trim(),
    };
    if (provider === 'openrouter') setDraftOpenRouter('');
    if (provider === 'gemini') setDraftGemini('');
    setTestResults((prev) => ({ ...prev, [provider]: undefined }));
    onSaveKeys(next);
  };

  const handleTest = async (provider: ProviderId) => {
    const candidateKey =
      provider === 'openrouter' ? draftOpenRouter.trim() : draftGemini.trim();
    setTestingProvider(provider);
    setTestResults((prev) => ({ ...prev, [provider]: undefined }));
    const result = await testProviderConnection(
      provider,
      candidateKey,
      provider === 'gemini' && hasBuiltInGeminiKey
    );
    setTestResults((prev) => ({ ...prev, [provider]: result }));
    if (result.ok) {
      if (result.quota) {
        onOpenRouterQuotaUpdated(result.quota);
      }
      if (provider === 'gemini') {
        if (result.geminiModels && result.geminiModels.length > 0) {
          onGeminiModelsUpdated(result.geminiModels);
        }
        if (candidateKey && candidateKey !== keys.gemini.trim()) {
          onSaveKeys({
            openrouter: draftOpenRouter.trim(),
            gemini: candidateKey,
          });
        }
      }
    }
    setTestingProvider(null);
  };

  const isOrConnected =
    Boolean(keys.openrouter.trim()) || Boolean(testResults.openrouter?.ok);
  const hasCustomGeminiKey = Boolean(keys.gemini.trim());
  const isGeminiConnected =
    hasCustomGeminiKey ||
    hasBuiltInGeminiKey ||
    Boolean(testResults.gemini?.ok);
  const geminiKeyFormat = checkGeminiKeyFormat(draftGemini);
  const savedGeminiKeyFormat = checkGeminiKeyFormat(keys.gemini);
  const isVertexExpressConnected =
    hasCustomGeminiKey &&
    (testResults.gemini?.geminiKeyType === 'vertex_express' ||
      (!testResults.gemini && savedGeminiKeyFormat.isVertexExpress) ||
      (testResults.gemini?.ok && geminiKeyFormat.isVertexExpress));
  const isUsingBuiltInGemini =
    hasBuiltInGeminiKey &&
    !hasCustomGeminiKey &&
    (!testResults.gemini || testResults.gemini.geminiKeyType === 'built_in');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vault-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl rounded-xl border border-slate-800 bg-[#0F1623] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-5 w-5 text-sky-400 shrink-0" />
            <h2
              id="vault-modal-title"
              className="text-base leading-relaxed font-semibold text-white"
            >
              {t.vault.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            aria-label={t.vault.closeLabel}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-6 p-6">
          {promptNotice && (
            <div className="flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm leading-relaxed text-amber-200">
              <AlertCircle className="mt-1 h-4 w-4 shrink-0 text-amber-400" />
              <p>{promptNotice}</p>
            </div>
          )}

          {/* OpenRouter Key Section */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="openrouter-key-input"
                  className="text-sm leading-relaxed font-medium text-slate-100"
                >
                  {t.vault.openRouterKeyLabel}
                </label>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span
                  className={`text-xs leading-relaxed font-medium ${
                    isOrConnected ? 'text-emerald-400' : 'text-slate-500'
                  }`}
                >
                  {isOrConnected ? t.vault.connected : t.vault.notSet}
                </span>
              </div>
              <a
                href="https://openrouter.ai/keys"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs leading-relaxed text-sky-400 hover:text-sky-300 whitespace-nowrap"
              >
                <span>{t.vault.getOpenRouterKey}</span>
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
            </div>
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <input
                  ref={openRouterInputRef}
                  id="openrouter-key-input"
                  type={showOpenRouter ? 'text' : 'password'}
                  value={draftOpenRouter}
                  onChange={(e) => setDraftOpenRouter(e.target.value)}
                  placeholder="sk-or-v1-..."
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full rounded-lg border border-slate-700/80 bg-[#090D16] py-2.5 pr-10 pl-3.5 font-mono text-sm text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
                <button
                  type="button"
                  onClick={() => setShowOpenRouter((v) => !v)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-200"
                  aria-label={
                    showOpenRouter ? t.vault.hideKey : t.vault.showKey
                  }
                >
                  {showOpenRouter ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <button
                type="button"
                onClick={() => handleTest('openrouter')}
                disabled={
                  testingProvider === 'openrouter' || !draftOpenRouter.trim()
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-2 text-xs leading-relaxed font-medium text-slate-200 transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {testingProvider === 'openrouter' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : null}
                <span>{t.vault.testConnection}</span>
              </button>
              <button
                type="button"
                onClick={() => handleClear('openrouter')}
                disabled={!draftOpenRouter && !keys.openrouter}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-800 px-2.5 py-2 text-xs leading-relaxed text-slate-400 transition-colors hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
                aria-label={t.vault.clearKey}
                title={t.vault.clearKey}
              >
                <Trash2 className="h-3.5 w-3.5 shrink-0" />
                <span>{t.vault.clearKey}</span>
              </button>
            </div>
            {testResults.openrouter && (
              <div
                className={`flex items-start gap-2 text-xs leading-relaxed ${
                  testResults.openrouter.ok ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {testResults.openrouter.ok ? (
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                ) : (
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                )}
                <span>{testResults.openrouter.message}</span>
              </div>
            )}
          </div>

          <hr className="border-slate-800/80" />

          {/* Google Gemini Key Section */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="gemini-key-input"
                  className="text-sm leading-relaxed font-medium text-slate-100"
                >
                  {t.vault.geminiKeyLabel}
                </label>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span
                  className={`text-xs leading-relaxed font-medium ${
                    isGeminiConnected ? 'text-emerald-400' : 'text-slate-500'
                  }`}
                >
                  {isGeminiConnected
                    ? isVertexExpressConnected
                      ? t.vault.connectedVertexExpress
                      : isUsingBuiltInGemini
                        ? t.vault.builtInGeminiActive
                        : t.vault.connected
                    : t.vault.notSet}
                </span>
              </div>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs leading-relaxed text-sky-400 hover:text-sky-300 whitespace-nowrap"
              >
                <span>{t.vault.getGeminiKey}</span>
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
            </div>
            {hasBuiltInGeminiKey && !draftGemini.trim() && (
              <div className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-950/25 px-3 py-2 text-xs leading-relaxed text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>{t.vault.builtInGeminiBanner}</span>
              </div>
            )}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <input
                  ref={geminiInputRef}
                  id="gemini-key-input"
                  type={showGemini ? 'text' : 'password'}
                  value={draftGemini}
                  onChange={(e) => setDraftGemini(e.target.value)}
                  placeholder={
                    hasBuiltInGeminiKey
                      ? t.vault.geminiOverridePlaceholder
                      : 'AIza... or AQ....'
                  }
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full rounded-lg border border-slate-700/80 bg-[#090D16] py-2.5 pr-10 pl-3.5 font-mono text-sm text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
                <button
                  type="button"
                  onClick={() => setShowGemini((v) => !v)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-200"
                  aria-label={showGemini ? t.vault.hideKey : t.vault.showKey}
                >
                  {showGemini ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <button
                type="button"
                onClick={() => handleTest('gemini')}
                disabled={
                  testingProvider === 'gemini' ||
                  (!draftGemini.trim() && !hasBuiltInGeminiKey)
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-2 text-xs leading-relaxed font-medium text-slate-200 transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {testingProvider === 'gemini' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : null}
                <span>{t.vault.testConnection}</span>
              </button>
              <button
                type="button"
                onClick={() => handleClear('gemini')}
                disabled={!draftGemini && !keys.gemini}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-800 px-2.5 py-2 text-xs leading-relaxed text-slate-400 transition-colors hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
                aria-label={t.vault.clearKey}
                title={t.vault.clearKey}
              >
                <Trash2 className="h-3.5 w-3.5 shrink-0" />
                <span>{t.vault.clearKey}</span>
              </button>
            </div>
            {geminiKeyFormat.isVertexExpress && (
              <div className="flex items-start gap-2 rounded-lg border border-sky-500/35 bg-sky-950/30 px-3 py-2 text-xs leading-relaxed text-sky-200">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-400" />
                <span>{t.vault.geminiKeyHintVertex}</span>
              </div>
            )}
            {!geminiKeyFormat.valid && draftGemini.trim().length > 0 && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-500/35 bg-amber-950/30 px-3 py-2 text-xs leading-relaxed text-amber-200">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span>{t.vault.geminiKeyHintNonAiza}</span>
              </div>
            )}
            {testResults.gemini && (
              <div
                className={`flex items-start gap-2 text-xs leading-relaxed ${
                  testResults.gemini.ok ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {testResults.gemini.ok ? (
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                ) : (
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                )}
                <span>{testResults.gemini.message}</span>
              </div>
            )}
          </div>

          {/* Security Note */}
          <div className="flex items-start gap-2.5 rounded-lg border border-slate-800 bg-[#090D16] px-4 py-3 text-xs leading-relaxed text-slate-400">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <p>
              {t.vault.securityNoteBeforeLocal}{' '}
              <code className="font-mono text-slate-300">localStorage</code>
              {t.vault.securityNoteMiddle}{' '}
              <code className="font-mono text-slate-300">openrouter.ai</code>,{' '}
              <code className="font-mono text-slate-300">
                generativelanguage.googleapis.com
              </code>{' '}
              {t.vault.securityNoteOr}{' '}
              <code className="font-mono text-slate-300">
                aiplatform.googleapis.com
              </code>
              {t.vault.securityNoteAfter}
              <br />
              <span className="font-medium text-amber-300">
                {t.vault.securityNoteStorageWarning}
              </span>
            </p>
          </div>

          {/* Footer actions */}
          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-xs leading-relaxed text-emerald-400">
              {savedNotice ? t.vault.savedLocally : ''}
            </span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm leading-relaxed font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white whitespace-nowrap"
              >
                {t.vault.close}
              </button>
              <button
                type="submit"
                className="rounded-lg bg-sky-500 px-4 py-2 text-sm leading-relaxed font-semibold text-slate-950 transition-colors hover:bg-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 whitespace-nowrap"
              >
                {t.vault.saveKeys}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
