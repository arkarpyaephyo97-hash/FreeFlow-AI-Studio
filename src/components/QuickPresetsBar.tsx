import React, { useEffect, useState } from 'react';
import { Code2, Eye, Cpu } from 'lucide-react';
import type { FreeModel, PresetCategory, ProviderId } from '../types/studio';
import {
  ALL_PRESET_MODELS,
  GEMINI_FREE_WHITELIST_MODELS,
  OPENROUTER_PRESET_MODELS,
} from '../lib/models';
import { useI18n } from '../i18n/I18nContext';

interface QuickPresetsBarProps {
  activeProvider: ProviderId;
  activeModelId: string;
  liveGeminiModels?: FreeModel[];
  onSelectPreset: (provider: ProviderId, modelId: string) => void;
}

export const QuickPresetsBar: React.FC<QuickPresetsBarProps> = ({
  activeProvider,
  activeModelId,
  liveGeminiModels = [],
  onSelectPreset,
}) => {
  const { t } = useI18n();
  const [selectedCategory, setSelectedCategory] = useState<PresetCategory>(() => {
    if (activeProvider === 'gemini') return 'gemini';
    const match = ALL_PRESET_MODELS.find(
      (m) => m.provider === activeProvider && m.id === activeModelId
    );
    return match?.presetCategory ?? 'coding';
  });

  useEffect(() => {
    if (activeProvider === 'gemini') {
      setSelectedCategory('gemini');
      return;
    }
    const match = ALL_PRESET_MODELS.find(
      (m) => m.provider === activeProvider && m.id === activeModelId
    );
    if (match?.presetCategory) {
      setSelectedCategory(match.presetCategory);
    }
  }, [activeProvider, activeModelId]);

  const categoryTabs: Array<{
    id: PresetCategory;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'coding', label: t.presets.codingAgents, icon: Code2 },
    { id: 'vision', label: t.presets.multimodal, icon: Eye },
    { id: 'gemini', label: t.presets.geminiFree, icon: Cpu },
  ];

  const visiblePresets: FreeModel[] =
    selectedCategory === 'gemini'
      ? liveGeminiModels.length > 0
        ? liveGeminiModels.slice(0, 8)
        : GEMINI_FREE_WHITELIST_MODELS
      : OPENROUTER_PRESET_MODELS.filter(
          (m) => m.presetCategory === selectedCategory
        );

  return (
    <div className="border-b border-slate-800/80 bg-[#0B101C] px-4 py-2">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2.5">
        {/* Category Switcher */}
        <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#090D16] p-0.5 shrink-0">
          {categoryTabs.map((tab) => {
            const Icon = tab.icon;
            const active = selectedCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedCategory(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs leading-relaxed font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Preset Model Buttons */}
        <div className="flex flex-1 items-center gap-1.5 overflow-x-auto py-0.5">
          {visiblePresets.map((preset) => {
            const isSelected =
              preset.provider === activeProvider && preset.id === activeModelId;
            return (
              <button
                key={`${preset.provider}:${preset.id}`}
                type="button"
                onClick={() => onSelectPreset(preset.provider, preset.id)}
                title={`${preset.id} — ${t.privacy[preset.privacyTier]}`}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs leading-relaxed font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  isSelected
                    ? 'border-sky-500/60 bg-sky-500/15 text-sky-200'
                    : 'border-slate-800 bg-[#0F1623] text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                <span>{preset.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
