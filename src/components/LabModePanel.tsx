import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Braces,
  CheckCircle2,
  FlaskConical,
  RotateCcw,
  Wrench,
  X,
} from 'lucide-react';
import type { LabConfig, OutputFormatMode, ProviderId } from '../types/studio';
import {
  DEFAULT_JSON_SCHEMA_NAME,
  DEFAULT_JSON_SCHEMA_TEXT,
  DEFAULT_TOOLS_JSON_TEXT,
  parseJsonSchemaDefinition,
  parseToolsDefinition,
  STARTER_TOOL_QUOTA_BURN,
  STARTER_TOOL_TIME,
  type OpenAIToolDefinition,
} from '../lib/labUtils';
import { useI18n } from '../i18n/I18nContext';

interface LabModePanelProps {
  config: LabConfig;
  activeProvider: ProviderId;
  onChange: (next: LabConfig) => void;
  onClose: () => void;
}

export const LabModePanel: React.FC<LabModePanelProps> = ({
  config,
  activeProvider,
  onChange,
  onClose,
}) => {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<'json' | 'tools'>(() =>
    config.toolsEnabled && config.outputFormat === 'text' ? 'tools' : 'json'
  );

  const schemaValidation = useMemo(
    () => parseJsonSchemaDefinition(config.jsonSchemaText),
    [config.jsonSchemaText]
  );

  const toolsValidation = useMemo(
    () => parseToolsDefinition(config.toolsJsonText),
    [config.toolsJsonText]
  );

  const willRequireParams =
    activeProvider === 'openrouter' &&
    (config.outputFormat === 'json_schema' || config.toolsEnabled);

  const handleFormatSchemaJson = () => {
    if (schemaValidation.ok && schemaValidation.schema) {
      onChange({
        ...config,
        jsonSchemaText: JSON.stringify(schemaValidation.schema, null, 2),
      });
    }
  };

  const handleFormatToolsJson = () => {
    if (toolsValidation.ok && toolsValidation.tools) {
      onChange({
        ...config,
        toolsJsonText: JSON.stringify(toolsValidation.tools, null, 2),
      });
    }
  };

  const handleAppendStarterTool = (tool: OpenAIToolDefinition) => {
    const existing = toolsValidation.ok && toolsValidation.tools ? toolsValidation.tools : [];
    const alreadyExists = existing.some((item) => item.function.name === tool.function.name);
    const nextList = alreadyExists ? existing : [...existing, tool];
    onChange({
      ...config,
      toolsEnabled: true,
      toolsJsonText: JSON.stringify(nextList, null, 2),
    });
  };

  const formatOptions: Array<{ value: OutputFormatMode; label: string }> = [
    { value: 'text', label: t.lab.formatText },
    { value: 'json_object', label: t.lab.formatJsonObject },
    { value: 'json_schema', label: t.lab.formatJsonSchema },
  ];

  return (
    <div className="rounded-lg border border-slate-800 bg-[#090D16] p-3.5 space-y-3">
      {/* Header Row with Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FlaskConical className="h-4 w-4 text-sky-400 shrink-0" />
          <div className="flex items-center rounded-md border border-slate-800 bg-[#0D1422] p-0.5">
            <button
              type="button"
              onClick={() => setActiveTab('json')}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs leading-relaxed font-medium transition-colors whitespace-nowrap ${
                activeTab === 'json'
                  ? 'bg-slate-800 text-sky-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Braces className="h-3.5 w-3.5 shrink-0" />
              <span>{t.lab.tabJson}</span>
              {config.outputFormat !== 'text' && (
                <span className="font-mono text-[10px] text-emerald-400">
                  ({config.outputFormat})
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('tools')}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs leading-relaxed font-medium transition-colors whitespace-nowrap ${
                activeTab === 'tools'
                  ? 'bg-slate-800 text-sky-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Wrench className="h-3.5 w-3.5 shrink-0" />
              <span>{t.lab.tabTools}</span>
              {config.toolsEnabled && toolsValidation.ok && (
                <span className="font-mono text-[10px] text-emerald-400 tabular-nums">
                  ({toolsValidation.tools?.length ?? 0})
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {willRequireParams && (
            <span className="hidden md:inline font-mono text-[11px] text-emerald-400">
              provider.require_parameters: true
            </span>
          )}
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

      {/* Tab 1: Structured JSON Mode */}
      {activeTab === 'json' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs leading-relaxed font-medium text-slate-300">
                {t.lab.outputFormatLabel}:
              </span>
              <div className="flex items-center rounded-md border border-slate-800 bg-[#0D1422] p-0.5">
                {formatOptions.map((opt) => {
                  const active = config.outputFormat === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        onChange({ ...config, outputFormat: opt.value })
                      }
                      className={`rounded px-2.5 py-1 text-xs leading-relaxed font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-sky-500/20 text-sky-200'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {config.outputFormat === 'json_schema' && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleFormatSchemaJson}
                  disabled={!schemaValidation.ok}
                  className="rounded-md border border-slate-700 bg-slate-800/70 px-2.5 py-1 text-[11px] leading-relaxed text-slate-200 hover:bg-slate-700 disabled:opacity-40 whitespace-nowrap"
                >
                  {t.lab.formatJsonBtn}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...config,
                      schemaName: DEFAULT_JSON_SCHEMA_NAME,
                      jsonSchemaText: DEFAULT_JSON_SCHEMA_TEXT,
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-[#0D1422] px-2.5 py-1 text-[11px] leading-relaxed text-slate-300 hover:border-slate-700 hover:text-white whitespace-nowrap"
                >
                  <RotateCcw className="h-3 w-3 shrink-0" />
                  <span>{t.lab.resetSampleSchema}</span>
                </button>
              </div>
            )}
          </div>

          {config.outputFormat === 'json_object' && (
            <p className="text-[11px] leading-relaxed text-slate-400">
              {t.lab.jsonObjectNote}
            </p>
          )}

          {config.outputFormat === 'json_schema' && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="lab-schema-name"
                    className="text-[11px] leading-relaxed text-slate-400 whitespace-nowrap"
                  >
                    {t.lab.schemaNameLabel}:
                  </label>
                  <input
                    id="lab-schema-name"
                    type="text"
                    value={config.schemaName}
                    onChange={(e) =>
                      onChange({ ...config, schemaName: e.target.value })
                    }
                    className="w-48 rounded-md border border-slate-800 bg-[#0D1422] px-2.5 py-1 font-mono text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                  />
                </div>

                {schemaValidation.ok ? (
                  <span className="inline-flex items-center gap-1 text-[11px] leading-relaxed text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>{t.lab.validSchema}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] leading-relaxed text-red-400">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span className="font-mono">{schemaValidation.error}</span>
                  </span>
                )}
              </div>

              <textarea
                rows={6}
                value={config.jsonSchemaText}
                onChange={(e) =>
                  onChange({ ...config, jsonSchemaText: e.target.value })
                }
                spellCheck={false}
                aria-label={t.lab.schemaEditorLabel}
                className="w-full resize-y rounded-md border border-slate-800 bg-[#0D1422] px-3 py-2 font-mono text-xs leading-relaxed text-slate-200 focus:border-sky-500 focus:outline-none"
              />

              <p className="text-[11px] leading-relaxed text-slate-400">
                {t.lab.jsonSchemaNote}
                {activeProvider === 'openrouter'
                  ? ` ${t.lab.requireParamsActive}.`
                  : ''}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Interactive Tool-Calling Sandbox */}
      {activeTab === 'tools' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs leading-relaxed font-medium text-slate-200 select-none">
              <input
                type="checkbox"
                checked={config.toolsEnabled}
                onChange={(e) =>
                  onChange({ ...config, toolsEnabled: e.target.checked })
                }
                className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-900 accent-sky-500 cursor-pointer"
              />
              <span>{t.lab.enableToolsLabel}</span>
            </label>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleAppendStarterTool(STARTER_TOOL_TIME)}
                className="rounded-md border border-slate-800 bg-[#0D1422] px-2 py-1 font-mono text-[11px] text-slate-300 hover:border-slate-700 hover:text-white whitespace-nowrap"
              >
                {t.lab.addTimeTool}
              </button>
              <button
                type="button"
                onClick={() => handleAppendStarterTool(STARTER_TOOL_QUOTA_BURN)}
                className="rounded-md border border-slate-800 bg-[#0D1422] px-2 py-1 font-mono text-[11px] text-slate-300 hover:border-slate-700 hover:text-white whitespace-nowrap"
              >
                {t.lab.addQuotaTool}
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...config,
                    toolsEnabled: true,
                    toolsJsonText: DEFAULT_TOOLS_JSON_TEXT,
                  })
                }
                className="rounded-md border border-slate-800 bg-[#0D1422] px-2 py-1 text-[11px] leading-relaxed text-sky-300 hover:border-slate-700 whitespace-nowrap"
              >
                {t.lab.loadBothStarters}
              </button>
              <button
                type="button"
                onClick={handleFormatToolsJson}
                disabled={!toolsValidation.ok}
                className="rounded-md border border-slate-700 bg-slate-800/70 px-2 py-1 text-[11px] leading-relaxed text-slate-200 hover:bg-slate-700 disabled:opacity-40 whitespace-nowrap"
              >
                {t.lab.formatJsonBtn}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px] leading-relaxed">
            <span className="text-slate-400">{t.lab.toolsEditorLabel}</span>
            {toolsValidation.ok ? (
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {t.lab.toolsReadyCount(toolsValidation.tools?.length ?? 0)}
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-red-400">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span className="font-mono">{toolsValidation.error}</span>
              </span>
            )}
          </div>

          <textarea
            rows={7}
            value={config.toolsJsonText}
            onChange={(e) =>
              onChange({ ...config, toolsJsonText: e.target.value })
            }
            spellCheck={false}
            aria-label={t.lab.toolsEditorLabel}
            className="w-full resize-y rounded-md border border-slate-800 bg-[#0D1422] px-3 py-2 font-mono text-xs leading-relaxed text-slate-200 focus:border-sky-500 focus:outline-none"
          />

          <p className="text-[11px] leading-relaxed text-slate-400">
            {t.lab.toolsOpenRouterNote}
            {activeProvider === 'openrouter' && config.toolsEnabled
              ? ` ${t.lab.requireParamsActive}.`
              : ''}
          </p>
        </div>
      )}
    </div>
  );
};
