import React, { useState } from 'react';
import {
  BookmarkPlus,
  Check,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import type { ProviderId, SystemPromptPreset } from '../types/studio';
import { useI18n } from '../i18n/I18nContext';

interface SystemPromptPanelProps {
  systemPrompt: string;
  activeModelId: string;
  activeProvider: ProviderId;
  replyInBurmese: boolean;
  presets: SystemPromptPreset[];
  selectedPresetId: string | null;
  onChangeSystemPrompt: (value: string) => void;
  onLoadPreset: (preset: SystemPromptPreset) => void;
  onSaveNewPreset: (
    name: string,
    systemPrompt: string,
    linkCurrentModel: boolean
  ) => void;
  onUpdatePreset: (
    presetId: string,
    name: string,
    systemPrompt: string,
    linkCurrentModel: boolean
  ) => void;
  onDeletePreset: (preset: SystemPromptPreset) => void;
  onRestoreDefaults: () => void;
  onClose: () => void;
}

export const SystemPromptPanel: React.FC<SystemPromptPanelProps> = ({
  systemPrompt,
  activeModelId,
  replyInBurmese,
  presets,
  selectedPresetId,
  onChangeSystemPrompt,
  onLoadPreset,
  onSaveNewPreset,
  onUpdatePreset,
  onDeletePreset,
  onRestoreDefaults,
  onClose,
}) => {
  const { t } = useI18n();
  const [isSavingNew, setIsSavingNew] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [linkModel, setLinkModel] = useState(true);

  const selectedPreset =
    presets.find((p) => p.id === selectedPresetId) ?? null;

  const isSelectedDirty =
    selectedPreset !== null &&
    selectedPreset.systemPrompt !== systemPrompt;

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftName.trim();
    if (!trimmed) return;
    onSaveNewPreset(trimmed, systemPrompt, linkModel);
    setDraftName('');
    setIsSavingNew(false);
  };

  return (
    <div className="rounded-lg border border-slate-800 bg-[#090D16] p-3.5 space-y-3">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <label
            htmlFor="system-prompt-editor"
            className="text-xs leading-relaxed font-semibold text-slate-200"
          >
            {t.composer.systemPrompt}
          </label>
          {selectedPreset && (
            <>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="text-[11px] leading-relaxed text-sky-300 truncate">
                {t.presetsPanel.editingPreset(selectedPreset.name)}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {selectedPreset && (
            <button
              type="button"
              onClick={() =>
                onUpdatePreset(
                  selectedPreset.id,
                  selectedPreset.name,
                  systemPrompt,
                  Boolean(selectedPreset.preferredModelId)
                )
              }
              disabled={!isSelectedDirty}
              className="inline-flex items-center gap-1 rounded-md border border-sky-500/40 bg-sky-500/12 px-2.5 py-1 text-[11px] leading-relaxed font-medium text-sky-200 transition-colors hover:bg-sky-500/20 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
            >
              <Save className="h-3 w-3 shrink-0" />
              <span>{t.presetsPanel.update}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setIsSavingNew((v) => !v);
              setDraftName('');
            }}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/70 px-2.5 py-1 text-[11px] leading-relaxed font-medium text-slate-200 transition-colors hover:bg-slate-700 whitespace-nowrap"
          >
            <BookmarkPlus className="h-3 w-3 shrink-0 text-sky-400" />
            <span>{t.presetsPanel.saveAsPreset}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
            aria-label={t.composer.hide}
            title={t.composer.hide}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Saved Presets Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-[11px] leading-relaxed text-slate-500">
          <span>
            {t.presetsPanel.savedPresets} — {t.presetsPanel.loadPresetHint}
          </span>
          {presets.length === 0 && (
            <button
              type="button"
              onClick={onRestoreDefaults}
              className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300 whitespace-nowrap"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{t.presetsPanel.restoreDefaults}</span>
            </button>
          )}
        </div>

        {presets.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {presets.map((preset) => {
              const isSelected = preset.id === selectedPresetId;
              return (
                <div
                  key={preset.id}
                  className={`inline-flex items-center rounded-md border text-xs leading-relaxed transition-colors ${
                    isSelected
                      ? 'border-sky-500/60 bg-sky-500/15 text-sky-100'
                      : 'border-slate-800 bg-[#0F1623] text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onLoadPreset(preset)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-l-md whitespace-nowrap"
                    title={
                      preset.preferredModelId
                        ? `${preset.name} (${preset.preferredModelId})`
                        : preset.name
                    }
                  >
                    <span className="font-medium">{preset.name}</span>
                    {preset.preferredModelId && (
                      <span className="hidden sm:inline font-mono text-[10px] text-slate-400">
                        {preset.preferredModelId}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePreset(preset)}
                    className="border-l border-slate-800/80 px-1.5 py-1 text-slate-500 transition-colors hover:text-red-400 rounded-r-md"
                    aria-label={`${t.presetsPanel.deletePreset}: ${preset.name}`}
                    title={t.presetsPanel.deletePreset}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-[11px] leading-relaxed text-slate-500">
            {t.presetsPanel.emptyPresets}
          </p>
        )}
      </div>

      {/* Inline "Save Current as Preset" Form */}
      {isSavingNew && (
        <form
          onSubmit={handleCreateSubmit}
          className="flex flex-wrap items-center gap-2 rounded-md border border-slate-800 bg-[#0D1422] p-2.5"
        >
          <input
            type="text"
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            placeholder={t.presetsPanel.presetNamePlaceholder}
            maxLength={64}
            autoFocus
            className="min-w-[180px] flex-1 rounded-md border border-slate-700/80 bg-[#090D16] px-2.5 py-1.5 text-xs leading-relaxed text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
          />
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] leading-relaxed text-slate-300 select-none">
            <input
              type="checkbox"
              checked={linkModel}
              onChange={(e) => setLinkModel(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-900 accent-sky-500 cursor-pointer"
            />
            <span className="max-w-[240px] truncate">
              {t.presetsPanel.linkCurrentModel(activeModelId)}
            </span>
          </label>
          <div className="flex items-center gap-1.5 ml-auto">
            <button
              type="button"
              onClick={() => setIsSavingNew(false)}
              className="rounded-md border border-slate-700 px-2.5 py-1 text-[11px] leading-relaxed text-slate-300 hover:bg-slate-800 whitespace-nowrap"
            >
              {t.presetsPanel.cancel}
            </button>
            <button
              type="submit"
              disabled={!draftName.trim()}
              className="inline-flex items-center gap-1 rounded-md bg-sky-500 px-2.5 py-1 text-[11px] leading-relaxed font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-40 whitespace-nowrap"
            >
              <Check className="h-3 w-3" />
              <span>{t.presetsPanel.save}</span>
            </button>
          </div>
        </form>
      )}

      {/* System Prompt Textarea */}
      <textarea
        id="system-prompt-editor"
        rows={3}
        value={systemPrompt}
        onChange={(e) => onChangeSystemPrompt(e.target.value)}
        placeholder={t.composer.systemPromptPlaceholder}
        className="w-full resize-y rounded-md border border-slate-800 bg-[#0D1422] px-3 py-2 text-xs leading-relaxed text-slate-200 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
      />

      {replyInBurmese && (
        <p className="text-[11px] leading-relaxed text-sky-300/90">
          {t.composer.replyInBurmeseActiveNote}
        </p>
      )}
    </div>
  );
};
