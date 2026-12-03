import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileJson,
  MessageSquare,
  Package,
  ShieldCheck,
  SlidersHorizontal,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import type {
  BundleImportMode,
  BundleSectionSelection,
  Conversation,
  SystemPromptPreset,
} from '../types/studio';
import {
  buildPortableBundleJson,
  countConversationMedia,
  MAX_BUNDLE_FILE_BYTES,
  parseAndValidateBundleJson,
  type ParsedBundlePreview,
} from '../lib/bundle';
import { parseToolsDefinition } from '../lib/labUtils';
import { triggerFileDownload } from '../lib/storage';
import { useI18n } from '../i18n/I18nContext';

export type BundleModalTab = 'export' | 'import';

interface BundleTransferModalProps {
  isOpen: boolean;
  initialTab?: BundleModalTab;
  presets: SystemPromptPreset[];
  toolsJsonText: string;
  conversations: Conversation[];
  verifiedLiveOpenRouterIds: Set<string>;
  onExportComplete: (counts: {
    presets: number;
    customTools: number;
    conversations: number;
  }) => void;
  onApplyImport: (params: {
    preview: ParsedBundlePreview;
    selection: BundleSectionSelection;
    mode: BundleImportMode;
  }) => void;
  onClose: () => void;
}

function formatIsoTimestamp(iso: string | null): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const BundleTransferModal: React.FC<BundleTransferModalProps> = ({
  isOpen,
  initialTab = 'export',
  presets,
  toolsJsonText,
  conversations,
  verifiedLiveOpenRouterIds,
  onExportComplete,
  onApplyImport,
  onClose,
}) => {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<BundleModalTab>(initialTab);

  // Export selection state
  const [exportSelection, setExportSelection] = useState<BundleSectionSelection>({
    presets: true,
    customTools: true,
    conversations: true,
  });

  // Import state
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importPreview, setImportPreview] = useState<ParsedBundlePreview | null>(
    null
  );
  const [importSelection, setImportSelection] = useState<BundleSectionSelection>({
    presets: false,
    customTools: false,
    conversations: false,
  });
  const [importMode, setImportMode] = useState<BundleImportMode>('merge');
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setImportError(null);
      setIsDraggingFile(false);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const toolsCheck = useMemo(
    () => parseToolsDefinition(toolsJsonText),
    [toolsJsonText]
  );
  const validToolsCount = toolsCheck.ok && toolsCheck.tools ? toolsCheck.tools.length : 0;

  const chatStats = useMemo(
    () => countConversationMedia(conversations),
    [conversations]
  );

  const todayFilename = useMemo(() => {
    const stamp = new Date().toISOString().slice(0, 10);
    return `freeflow-studio-backup-${stamp}.json`;
  }, []);

  if (!isOpen) return null;

  const canExport =
    exportSelection.presets ||
    exportSelection.customTools ||
    exportSelection.conversations;

  const canApplyImport =
    Boolean(importPreview) &&
    ((importSelection.presets && Boolean(importPreview?.hasPresetsField)) ||
      (importSelection.customTools && Boolean(importPreview?.hasToolsField)) ||
      (importSelection.conversations &&
        Boolean(importPreview?.hasConversationsField)));

  const handleExportDownload = () => {
    if (!canExport) return;
    const result = buildPortableBundleJson({
      selection: exportSelection,
      presets,
      toolsJsonText,
      conversations,
    });
    triggerFileDownload(result.filename, result.json, 'application/json');
    onExportComplete({
      presets: result.counts.presets,
      customTools: result.counts.customTools,
      conversations: result.counts.conversations,
    });
  };

  const handleProcessFile = async (file: File) => {
    setImportError(null);
    setSelectedFileName(file.name);
    if (file.size > MAX_BUNDLE_FILE_BYTES) {
      setImportPreview(null);
      setImportError(t.bundle.fileTooLarge);
      return;
    }
    try {
      const text = await file.text();
      const parsed = parseAndValidateBundleJson(text, verifiedLiveOpenRouterIds);
      if (!parsed.ok || !parsed.preview) {
        setImportPreview(null);
        setImportError(
          parsed.error ||
            'Invalid backup bundle file. Existing workspace data was not modified.'
        );
        return;
      }

      setImportPreview(parsed.preview);
      setImportSelection({
        presets: parsed.preview.hasPresetsField && parsed.preview.presets.length > 0,
        customTools:
          parsed.preview.hasToolsField && parsed.preview.customTools.length > 0,
        conversations:
          parsed.preview.hasConversationsField &&
          parsed.preview.conversations.length > 0,
      });
    } catch {
      setImportPreview(null);
      setImportError(t.toasts.importReadError);
    }
  };

  const handleConfirmImport = () => {
    if (!importPreview || !canApplyImport) return;
    onApplyImport({
      preview: importPreview,
      selection: {
        presets: importSelection.presets && importPreview.hasPresetsField,
        customTools: importSelection.customTools && importPreview.hasToolsField,
        conversations:
          importSelection.conversations && importPreview.hasConversationsField,
      },
      mode: importMode,
    });
    setImportPreview(null);
    setSelectedFileName(null);
    setImportError(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bundle-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl border border-slate-800 bg-[#0F1623] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <Package className="h-5 w-5 text-sky-400 shrink-0" />
            <h2
              id="bundle-modal-title"
              className="text-base leading-relaxed font-semibold text-white truncate"
            >
              {t.bundle.modalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            aria-label={t.bundle.closeLabel}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Segmented Mode Tabs */}
        <div className="border-b border-slate-800/90 bg-[#0B101B] px-6 py-3">
          <div
            className="flex w-full min-w-0 rounded-lg border border-slate-800 bg-[#090D16] p-1"
            role="tablist"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'export'}
              onClick={() => setActiveTab('export')}
              className={`flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-center text-xs leading-relaxed font-medium transition-colors sm:px-3.5 ${
                activeTab === 'export'
                  ? 'bg-sky-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              <span className="min-w-0 break-words">{t.bundle.tabExport}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'import'}
              onClick={() => setActiveTab('import')}
              className={`flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-center text-xs leading-relaxed font-medium transition-colors sm:px-3.5 ${
                activeTab === 'import'
                  ? 'bg-sky-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Upload className="h-3.5 w-3.5 shrink-0" />
              <span className="min-w-0 break-words">{t.bundle.tabImport}</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Secret Exclusion Guard Banner */}
          <div className="flex items-start gap-2.5 rounded-lg border border-emerald-500/25 bg-emerald-950/20 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-200/90">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span>{t.bundle.secretGuardNote}</span>
          </div>

          {activeTab === 'export' ? (
            <div className="space-y-4">
              <p className="text-xs leading-relaxed text-slate-300">
                {t.bundle.exportIntro}
              </p>

              <div className="space-y-2">
                <div className="text-xs leading-relaxed font-medium text-slate-400">
                  {t.bundle.selectSectionsLabel}
                </div>

                <div className="divide-y divide-slate-800/80 rounded-lg border border-slate-800 bg-[#090D16]">
                  {/* Presets Checkbox Row */}
                  <label className="flex cursor-pointer items-start justify-between gap-3 px-4 py-3 transition-colors hover:bg-slate-800/30">
                    <div className="flex items-start gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={exportSelection.presets}
                        onChange={(e) =>
                          setExportSelection((prev) => ({
                            ...prev,
                            presets: e.target.checked,
                          }))
                        }
                        className="mt-1 h-4 w-4 rounded border-slate-600 bg-slate-900 accent-sky-500 cursor-pointer shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs leading-relaxed font-semibold text-slate-100">
                          <SlidersHorizontal className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                          <span>{t.bundle.sectionPresets}</span>
                        </div>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                          {t.bundle.sectionPresetsDesc}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xs tabular-nums text-slate-300 whitespace-nowrap shrink-0">
                      {t.bundle.countPresets(presets.length)}
                    </span>
                  </label>

                  {/* Custom Tools Checkbox Row */}
                  <label className="flex cursor-pointer items-start justify-between gap-3 px-4 py-3 transition-colors hover:bg-slate-800/30">
                    <div className="flex items-start gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={exportSelection.customTools}
                        onChange={(e) =>
                          setExportSelection((prev) => ({
                            ...prev,
                            customTools: e.target.checked,
                          }))
                        }
                        className="mt-1 h-4 w-4 rounded border-slate-600 bg-slate-900 accent-sky-500 cursor-pointer shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs leading-relaxed font-semibold text-slate-100">
                          <Wrench className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                          <span>{t.bundle.sectionTools}</span>
                        </div>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                          {t.bundle.sectionToolsDesc}
                        </p>
                        {!toolsCheck.ok && (
                          <div className="mt-1 flex items-center gap-1 text-[11px] leading-relaxed text-amber-300">
                            <AlertTriangle className="h-3 w-3 shrink-0 text-amber-400" />
                            <span>{t.bundle.toolsSyntaxWarning}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <span className="font-mono text-xs tabular-nums text-slate-300 whitespace-nowrap shrink-0">
                      {t.bundle.countTools(validToolsCount)}
                    </span>
                  </label>

                  {/* Chat History Checkbox Row */}
                  <label className="flex cursor-pointer items-start justify-between gap-3 px-4 py-3 transition-colors hover:bg-slate-800/30">
                    <div className="flex items-start gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={exportSelection.conversations}
                        onChange={(e) =>
                          setExportSelection((prev) => ({
                            ...prev,
                            conversations: e.target.checked,
                          }))
                        }
                        className="mt-1 h-4 w-4 rounded border-slate-600 bg-slate-900 accent-sky-500 cursor-pointer shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs leading-relaxed font-semibold text-slate-100">
                          <MessageSquare className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                          <span>{t.bundle.sectionChats}</span>
                        </div>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                          {t.bundle.sectionChatsDesc}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xs tabular-nums text-slate-300 whitespace-nowrap shrink-0">
                      {t.bundle.countChats(
                        conversations.length,
                        chatStats.totalMessages,
                        chatStats.totalImages
                      )}
                    </span>
                  </label>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs leading-relaxed text-slate-300">
                {t.bundle.importIntro}
              </p>

              {/* Non-blocking Validation Error Banner */}
              {importError && (
                <div
                  role="alert"
                  className="flex items-start justify-between gap-2.5 rounded-lg border border-red-500/35 bg-red-950/35 px-3.5 py-2.5 text-xs leading-relaxed text-red-200"
                >
                  <div className="flex items-start gap-2 min-w-0">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                    <span>{importError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setImportError(null)}
                    className="rounded p-0.5 text-red-300 hover:bg-red-900/40 hover:text-white shrink-0"
                    aria-label={t.vault.close}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    void handleProcessFile(file);
                    e.target.value = '';
                  }
                }}
              />

              {/* Dropzone / File Picker */}
              {!importPreview ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingFile(true);
                  }}
                  onDragLeave={(e) => {
                    if (e.currentTarget === e.target) setIsDraggingFile(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDraggingFile(false);
                    const file = e.dataTransfer?.files?.[0];
                    if (file) void handleProcessFile(file);
                  }}
                  className={`flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-8 text-center transition-colors ${
                    isDraggingFile
                      ? 'border-sky-400 bg-sky-950/30'
                      : 'border-slate-700 bg-[#090D16] hover:border-slate-600'
                  }`}
                >
                  <FileJson className="h-8 w-8 text-sky-400/90" />
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs leading-relaxed font-semibold text-slate-950 transition-colors hover:bg-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 whitespace-nowrap"
                    >
                      <Upload className="h-3.5 w-3.5 shrink-0" />
                      <span>{t.bundle.chooseFileButton}</span>
                    </button>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    {t.bundle.dropFileHint}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Uploaded File Metadata Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#090D16] px-4 py-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs leading-relaxed">
                        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                        <span className="font-mono font-medium text-slate-100 truncate">
                          {selectedFileName}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 pl-6 text-[11px] leading-relaxed text-slate-400 font-mono tabular-nums">
                        <span>
                          {t.bundle.bundleVersionLabel}: v{importPreview.version}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {t.bundle.exportedAtLabel}:{' '}
                          {formatIsoTimestamp(importPreview.exportedAt)}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="rounded-md border border-slate-700 bg-slate-800/70 px-2.5 py-1 text-[11px] leading-relaxed font-medium text-slate-200 transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0"
                    >
                      {t.bundle.changeFileButton}
                    </button>
                  </div>

                  {/* Stripped Secrets Notice if accidental keys were removed */}
                  {importPreview.strippedSecretCount > 0 && (
                    <div className="flex items-start gap-2 rounded-lg border border-amber-500/35 bg-amber-950/25 px-3.5 py-2.5 text-xs leading-relaxed text-amber-200">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                      <span>
                        {t.bundle.strippedSecretsNotice(
                          importPreview.strippedSecretCount
                        )}
                      </span>
                    </div>
                  )}

                  {/* Granular Section Selection with Detected Counts */}
                  <div className="space-y-2">
                    <div className="text-xs leading-relaxed font-medium text-slate-400">
                      {t.bundle.detectedSummaryTitle}
                    </div>
                    <div className="divide-y divide-slate-800/80 rounded-lg border border-slate-800 bg-[#090D16]">
                      {/* Presets */}
                      <label
                        className={`flex items-start justify-between gap-3 px-4 py-3 ${
                          importPreview.hasPresetsField
                            ? 'cursor-pointer hover:bg-slate-800/30'
                            : 'opacity-50 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <input
                            type="checkbox"
                            disabled={!importPreview.hasPresetsField}
                            checked={
                              importPreview.hasPresetsField &&
                              importSelection.presets
                            }
                            onChange={(e) =>
                              setImportSelection((prev) => ({
                                ...prev,
                                presets: e.target.checked,
                              }))
                            }
                            className="mt-1 h-4 w-4 rounded border-slate-600 bg-slate-900 accent-sky-500 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-xs leading-relaxed font-semibold text-slate-100">
                              {t.bundle.sectionPresets}
                            </div>
                          </div>
                        </div>
                        <span className="font-mono text-xs tabular-nums text-slate-300 whitespace-nowrap shrink-0">
                          {importPreview.hasPresetsField
                            ? t.bundle.countPresets(importPreview.presets.length)
                            : t.bundle.notInBundle}
                        </span>
                      </label>

                      {/* Custom Tools */}
                      <label
                        className={`flex items-start justify-between gap-3 px-4 py-3 ${
                          importPreview.hasToolsField
                            ? 'cursor-pointer hover:bg-slate-800/30'
                            : 'opacity-50 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <input
                            type="checkbox"
                            disabled={!importPreview.hasToolsField}
                            checked={
                              importPreview.hasToolsField &&
                              importSelection.customTools
                            }
                            onChange={(e) =>
                              setImportSelection((prev) => ({
                                ...prev,
                                customTools: e.target.checked,
                              }))
                            }
                            className="mt-1 h-4 w-4 rounded border-slate-600 bg-slate-900 accent-sky-500 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-xs leading-relaxed font-semibold text-slate-100">
                              {t.bundle.sectionTools}
                            </div>
                          </div>
                        </div>
                        <span className="font-mono text-xs tabular-nums text-slate-300 whitespace-nowrap shrink-0">
                          {importPreview.hasToolsField
                            ? t.bundle.countTools(importPreview.customTools.length)
                            : t.bundle.notInBundle}
                        </span>
                      </label>

                      {/* Chat History */}
                      <label
                        className={`flex items-start justify-between gap-3 px-4 py-3 ${
                          importPreview.hasConversationsField
                            ? 'cursor-pointer hover:bg-slate-800/30'
                            : 'opacity-50 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <input
                            type="checkbox"
                            disabled={!importPreview.hasConversationsField}
                            checked={
                              importPreview.hasConversationsField &&
                              importSelection.conversations
                            }
                            onChange={(e) =>
                              setImportSelection((prev) => ({
                                ...prev,
                                conversations: e.target.checked,
                              }))
                            }
                            className="mt-1 h-4 w-4 rounded border-slate-600 bg-slate-900 accent-sky-500 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-xs leading-relaxed font-semibold text-slate-100">
                              {t.bundle.sectionChats}
                            </div>
                          </div>
                        </div>
                        <span className="font-mono text-xs tabular-nums text-slate-300 whitespace-nowrap shrink-0">
                          {importPreview.hasConversationsField
                            ? t.bundle.countChats(
                                importPreview.conversations.length,
                                importPreview.totalMessages,
                                importPreview.totalImages
                              )
                            : t.bundle.notInBundle}
                        </span>
                      </label>
                    </div>
                  </div>

                  {/* Import Strategy Selector: Merge vs Replace */}
                  <div className="space-y-2">
                    <div className="text-xs leading-relaxed font-medium text-slate-400">
                      {t.bundle.importModeLabel}
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <label
                        className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 transition-colors ${
                          importMode === 'merge'
                            ? 'border-sky-500/50 bg-sky-500/10'
                            : 'border-slate-800 bg-[#090D16] hover:border-slate-700'
                        }`}
                      >
                        <input
                          type="radio"
                          name="bundle-import-mode"
                          checked={importMode === 'merge'}
                          onChange={() => setImportMode('merge')}
                          className="mt-1 h-3.5 w-3.5 accent-sky-500 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs leading-relaxed font-semibold text-slate-100">
                            {t.bundle.modeMergeTitle}
                          </div>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                            {t.bundle.modeMergeDesc}
                          </p>
                        </div>
                      </label>

                      <label
                        className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 transition-colors ${
                          importMode === 'replace'
                            ? 'border-amber-500/50 bg-amber-500/10'
                            : 'border-slate-800 bg-[#090D16] hover:border-slate-700'
                        }`}
                      >
                        <input
                          type="radio"
                          name="bundle-import-mode"
                          checked={importMode === 'replace'}
                          onChange={() => setImportMode('replace')}
                          className="mt-1 h-3.5 w-3.5 accent-amber-500 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs leading-relaxed font-semibold text-slate-100">
                            {t.bundle.modeReplaceTitle}
                          </div>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                            {t.bundle.modeReplaceDesc}
                          </p>
                        </div>
                      </label>
                    </div>

                    {importMode === 'replace' && (
                      <div className="flex items-start gap-2 text-[11px] leading-relaxed text-amber-300">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                        <span>{t.bundle.replaceWarning}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 px-6 py-4">
          <span className="font-mono text-[11px] text-slate-400 truncate">
            {activeTab === 'export'
              ? t.bundle.exportFilenameHint(todayFilename)
              : ''}
          </span>
          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs leading-relaxed font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white whitespace-nowrap"
            >
              {t.bundle.cancelButton}
            </button>
            {activeTab === 'export' ? (
              <button
                type="button"
                onClick={handleExportDownload}
                disabled={!canExport}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs leading-relaxed font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5 shrink-0" />
                <span>{t.bundle.exportButton}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleConfirmImport}
                disabled={!canApplyImport}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs leading-relaxed font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5 shrink-0" />
                <span>{t.bundle.applyImportButton}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
