import React from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  ChevronRight,
  Download,
  FileText,
  Gauge,
  Layers,
  Loader2,
  MessageSquare,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  Conversation,
  FreeModel,
  OpenRouterQuota,
  StudioSettings,
} from '../types/studio';
import { formatContextLength } from '../lib/models';
import { useI18n } from '../i18n/I18nContext';

interface StudioSidebarProps {
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  conversations: Conversation[];
  activeConversationId: string;
  activeModel: FreeModel;
  liveOpenRouterCount: number;
  isLoadingModels: boolean;
  hasOpenRouterKey: boolean;
  settings: StudioSettings;
  openRouterRpm: number;
  quota: OpenRouterQuota | null;
  quotaError: string | null;
  isCheckingQuota: boolean;
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  onOpenModelDirectory: () => void;
  onRefreshModels: () => void;
  onToggleAutoFailover: () => void;
  onCheckQuota: () => void;
  onOpenExportBundle: () => void;
  onExportMarkdown: () => void;
  onOpenImportBundle: () => void;
}

export const StudioSidebar: React.FC<StudioSidebarProps> = ({
  isOpenMobile,
  onCloseMobile,
  conversations,
  activeConversationId,
  activeModel,
  liveOpenRouterCount,
  isLoadingModels,
  hasOpenRouterKey,
  settings,
  openRouterRpm,
  quota,
  quotaError,
  isCheckingQuota,
  onNewChat,
  onSelectConversation,
  onDeleteConversation,
  onOpenModelDirectory,
  onRefreshModels,
  onToggleAutoFailover,
  onCheckQuota,
  onOpenExportBundle,
  onExportMarkdown,
  onOpenImportBundle,
}) => {
  const { t } = useI18n();

  const rpmRatio = Math.min(100, (openRouterRpm / 20) * 100);
  const rpmState =
    openRouterRpm >= 18
      ? 'critical'
      : openRouterRpm >= 14
        ? 'warning'
        : 'nominal';

  const sidebarContent = (
    <aside className="flex h-full w-[304px] flex-col border-r border-slate-800/90 bg-[#0D1320]">
      {/* Brand + New Chat */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 px-4 py-3.5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-500/15 border border-sky-500/30 text-sky-400">
            <Layers className="h-4 w-4" />
          </div>
          <span className="font-display text-sm font-bold tracking-tight text-white whitespace-nowrap truncate">
            FreeFlow AI Studio
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onNewChat}
            className="inline-flex items-center gap-1 rounded-lg bg-sky-500 px-2.5 py-1.5 text-xs leading-relaxed font-semibold text-slate-950 transition-colors hover:bg-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 whitespace-nowrap"
            title={t.sidebar.newChatTitle}
          >
            <Plus className="h-3.5 w-3.5 shrink-0" />
            <span>{t.sidebar.newChat}</span>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label={t.vault.close}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Middle: Conversations */}
      <div className="flex-1 overflow-y-auto px-3 py-3">
        <div className="mb-2 flex items-center justify-between px-1.5">
          <span className="text-xs leading-relaxed font-medium text-slate-400">
            {t.sidebar.conversations}
          </span>
          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
            {conversations.length}
          </span>
        </div>

        <div className="space-y-1">
          {conversations.map((conv) => {
            const isActive = conv.id === activeConversationId;
            return (
              <div
                key={conv.id}
                className={`group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors ${
                  isActive
                    ? 'bg-slate-800/80 text-white'
                    : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectConversation(conv.id);
                    onCloseMobile();
                  }}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left focus-visible:outline-none"
                >
                  <MessageSquare className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate leading-relaxed font-medium">
                      {conv.title}
                    </div>
                    <div className="truncate font-mono text-[10px] text-slate-500">
                      {conv.modelId}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteConversation(conv.id)}
                  className="rounded p-1 text-slate-500 opacity-0 transition-opacity hover:bg-slate-700/70 hover:text-red-400 group-hover:opacity-100 focus-visible:opacity-100"
                  aria-label={`${t.sidebar.deleteConversation}: ${conv.title}`}
                  title={t.sidebar.deleteConversation}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Export / Import Controls */}
        <div className="mt-4 border-t border-slate-800/70 pt-3">
          <div className="mb-2 px-1.5 text-xs leading-relaxed font-medium text-slate-400">
            {t.sidebar.exportChat}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => {
                onOpenExportBundle();
                onCloseMobile();
              }}
              className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-800 bg-[#090D16] px-2 py-1.5 text-[11px] leading-relaxed font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-white whitespace-nowrap"
              title={t.bundle.sidebarBackupTitle}
            >
              <Download className="h-3 w-3 shrink-0" />
              <span>{t.bundle.sidebarBackupButton}</span>
            </button>
            <button
              type="button"
              onClick={onExportMarkdown}
              className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-800 bg-[#090D16] px-2 py-1.5 text-[11px] leading-relaxed font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-white whitespace-nowrap"
              title={t.sidebar.exportMdTitle}
            >
              <FileText className="h-3 w-3 shrink-0" />
              <span>MD</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenImportBundle();
                onCloseMobile();
              }}
              className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-800 bg-[#090D16] px-2 py-1.5 text-[11px] leading-relaxed font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-white whitespace-nowrap"
              title={t.sidebar.importTitle}
            >
              <Upload className="h-3 w-3 shrink-0" />
              <span>{t.sidebar.import}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Panels: Provider / Model + Auto-Failover + Quota Status */}
      <div className="border-t border-slate-800/80 divide-y divide-slate-800/80 bg-[#0B101B]">
        {/* Provider / Model Selector */}
        <div className="p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs leading-relaxed font-medium text-slate-400 truncate">
              {t.sidebar.model}
            </span>
            <button
              type="button"
              onClick={onRefreshModels}
              disabled={isLoadingModels}
              className="inline-flex items-center gap-1 text-[11px] leading-relaxed text-sky-400 hover:text-sky-300 disabled:opacity-50 whitespace-nowrap shrink-0"
              title={t.sidebar.refreshModels}
            >
              <RefreshCw
                className={`h-3 w-3 shrink-0 ${isLoadingModels ? 'animate-spin' : ''}`}
              />
              <span>
                {isLoadingModels
                  ? t.sidebar.syncing
                  : `${liveOpenRouterCount} ${t.sidebar.liveFreeSuffix}`}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenModelDirectory}
            className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0F1623] px-3 py-2 text-left transition-colors hover:border-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-slate-100">
                {activeModel.name}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] leading-relaxed text-slate-400">
                <span className="truncate">
                  {t.sidebar.provider}:{' '}
                  {activeModel.provider === 'gemini' ? 'Gemini' : 'OpenRouter'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums shrink-0">
                  {formatContextLength(activeModel.contextLength)}
                </span>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
          </button>

          {/* Auto-Failover Mode Toggle */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <ArrowLeftRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span
                className="text-xs leading-relaxed text-slate-300 truncate"
                title={t.sidebar.autoFailoverTooltip}
              >
                {t.sidebar.autoFailoverMode}
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.autoFailover}
              onClick={onToggleAutoFailover}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                settings.autoFailover ? 'bg-sky-500' : 'bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                  settings.autoFailover ? 'translate-x-4.5' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Quota Status & Rate-Limit Guard */}
        <div className="p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Gauge className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="text-xs leading-relaxed font-medium text-slate-300 truncate">
                {t.sidebar.quotaStatus}
              </span>
            </div>
            <button
              type="button"
              onClick={onCheckQuota}
              disabled={isCheckingQuota}
              className="inline-flex items-center gap-1 rounded-md border border-slate-700/90 bg-slate-800/70 px-2 py-1 text-[11px] leading-relaxed font-medium text-slate-200 transition-colors hover:bg-slate-700 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isCheckingQuota ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Activity className="h-3 w-3 shrink-0 text-sky-400" />
              )}
              <span>{t.sidebar.checkQuota}</span>
            </button>
          </div>

          {/* Rolling 60s OpenRouter RPM Pace Indicator */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] leading-relaxed">
              <span className="text-slate-400">{t.sidebar.openRouterPace}</span>
              <span
                className={`font-mono tabular-nums font-medium ${
                  rpmState === 'critical'
                    ? 'text-red-400'
                    : rpmState === 'warning'
                      ? 'text-amber-400'
                      : 'text-slate-300'
                }`}
              >
                {openRouterRpm} / 20 RPM
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full transition-all duration-200 ${
                  rpmState === 'critical'
                    ? 'bg-red-500'
                    : rpmState === 'warning'
                      ? 'bg-amber-500'
                      : 'bg-sky-500'
                }`}
                style={{ width: `${rpmRatio}%` }}
              />
            </div>
            {rpmState !== 'nominal' && (
              <div className="flex items-start gap-1 text-[11px] leading-relaxed text-amber-400">
                <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                <span>
                  {rpmState === 'critical'
                    ? t.sidebar.paceCritical
                    : t.sidebar.paceWarning}
                </span>
              </div>
            )}
          </div>

          {/* Live OpenRouter /api/v1/key readout */}
          {quotaError && (
            <p className="text-[11px] leading-relaxed text-red-400">
              {quotaError}
            </p>
          )}

          {quota && (
            <div className="space-y-1 rounded-md border border-slate-800/80 bg-[#090D16] px-2.5 py-2 text-[11px] leading-relaxed">
              {quota.freeDailyLimit !== null || quota.freeDailyUsed !== null ? (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">
                    {t.sidebar.freeDailyReqs}
                  </span>
                  <span className="font-mono text-slate-200 tabular-nums">
                    {quota.freeDailyUsed ?? 0} / {quota.freeDailyLimit ?? '—'}
                    {quota.freeDailyRemaining !== null
                      ? ` (${quota.freeDailyRemaining} ${t.sidebar.leftSuffix})`
                      : ''}
                  </span>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">{t.sidebar.keyTier}</span>
                  <span className="text-emerald-400">
                    {quota.isFreeTier === true
                      ? t.sidebar.freeTierActive
                      : t.sidebar.verifiedKey}
                  </span>
                </div>
              )}
              {quota.rateLimitRequests !== null && (
                <div className="flex items-center justify-between text-slate-400">
                  <span>{t.sidebar.keyRateLimit}</span>
                  <span className="font-mono text-slate-300 tabular-nums">
                    {quota.rateLimitRequests} / {quota.rateLimitInterval || 'min'}
                  </span>
                </div>
              )}
              <div className="text-[10px] leading-relaxed text-slate-500">
                {t.sidebar.openRouterResetNote}
              </div>
            </div>
          )}

          {!quota && !quotaError && (
            <div className="text-[11px] leading-relaxed text-slate-500">
              {hasOpenRouterKey
                ? t.sidebar.checkQuotaHintKeySet
                : t.sidebar.checkQuotaHintNoKey}
            </div>
          )}

          <div className="text-[10px] leading-relaxed text-slate-500">
            {t.sidebar.geminiResetNote}
          </div>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block lg:h-full lg:shrink-0">{sidebarContent}</div>

      {isOpenMobile && (
        <div
          className="fixed inset-0 z-40 flex bg-black/70 lg:hidden"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onCloseMobile();
          }}
        >
          {sidebarContent}
        </div>
      )}
    </>
  );
};
