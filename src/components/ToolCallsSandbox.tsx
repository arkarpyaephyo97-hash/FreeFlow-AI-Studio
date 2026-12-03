import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Play,
  RotateCcw,
  Send,
  Wrench,
} from 'lucide-react';
import type { ToolCallItem } from '../types/studio';
import {
  parseToolsDefinition,
  simulateToolResult,
  validateAgainstJsonSchema,
} from '../lib/labUtils';
import { useI18n } from '../i18n/I18nContext';

export interface SubmittedToolResult {
  toolCallId: string;
  toolName: string;
  content: string;
}

interface ToolCallsSandboxProps {
  toolCalls: ToolCallItem[];
  toolDefinitionsJsonText: string;
  alreadySubmitted: boolean;
  isStreaming: boolean;
  onSubmitToolResults: (results: SubmittedToolResult[]) => void;
  onRetry?: () => void;
}

function parseToolArgs(raw: string): {
  ok: boolean;
  formatted: string;
  failure: 'json' | 'schema' | null;
  error?: string;
} {
  try {
    const parsed: unknown = JSON.parse(raw || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        ok: false,
        formatted: JSON.stringify(parsed, null, 2),
        failure: 'json',
        error: 'Tool arguments must be a JSON object.',
      };
    }
    return {
      ok: true,
      formatted: JSON.stringify(parsed, null, 2),
      failure: null,
    };
  } catch (err) {
    return {
      ok: false,
      formatted: raw,
      failure: 'json',
      error: err instanceof Error ? err.message : 'Invalid JSON arguments.',
    };
  }
}

export const ToolCallsSandbox: React.FC<ToolCallsSandboxProps> = ({
  toolCalls,
  toolDefinitionsJsonText,
  alreadySubmitted,
  isStreaming,
  onSubmitToolResults,
  onRetry,
}) => {
  const { t } = useI18n();
  const [viewModeById, setViewModeById] = useState<
    Record<string, 'parsed' | 'raw'>
  >({});
  const [resultDrafts, setResultDrafts] = useState<Record<string, string>>({});
  const parsedToolDefinitions = parseToolsDefinition(toolDefinitionsJsonText);

  const validateCall = (tc: ToolCallItem) => {
    const parsed = parseToolArgs(tc.function.arguments);
    if (!parsed.ok || !parsedToolDefinitions.ok || !parsedToolDefinitions.tools) {
      return parsed.ok
        ? {
            ...parsed,
            ok: false,
            failure: 'schema' as const,
            error: parsedToolDefinitions.error || 'Tool definitions are invalid.',
          }
        : parsed;
    }
    const definition = parsedToolDefinitions.tools.find(
      (tool) => tool.function.name === tc.function.name
    );
    if (!definition) {
      return {
        ...parsed,
        ok: false,
        failure: 'schema' as const,
        error: 'No declared schema exists for this function name.',
      };
    }
    if (definition.function.parameters) {
      const result = validateAgainstJsonSchema(
        JSON.parse(parsed.formatted) as unknown,
        definition.function.parameters
      );
      if (!result.valid) {
        return {
          ...parsed,
          ok: false,
          failure: 'schema' as const,
          error: result.errors.join(' '),
        };
      }
    }
    return parsed;
  };
  const allArgumentsValid = toolCalls.every((tc) => validateCall(tc).ok);

  // Seed default simulated outputs as toolCalls arrive/finish
  useEffect(() => {
    if (isStreaming) return;
    setResultDrafts((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const tc of toolCalls) {
        if (!(tc.id in next)) {
          const parsed = validateCall(tc);
          next[tc.id] = parsed.ok
            ? simulateToolResult(tc.function.name, parsed.formatted)
            : '';
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [isStreaming, toolCalls, toolDefinitionsJsonText]);

  if (!toolCalls || toolCalls.length === 0) {
    return null;
  }

  const handleSendAll = () => {
    if (!allArgumentsValid) return;
    const payload: SubmittedToolResult[] = toolCalls.map((tc) => ({
      toolCallId: tc.id,
      toolName: tc.function.name || 'unknown_tool',
      content:
        resultDrafts[tc.id] ??
        simulateToolResult(tc.function.name, tc.function.arguments),
    }));
    onSubmitToolResults(payload);
  };

  return (
    <div className="mt-3 rounded-lg border border-sky-500/30 bg-[#0B111E] p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs leading-relaxed font-semibold text-sky-200">
          <Wrench className="h-3.5 w-3.5 text-sky-400 shrink-0" />
          <span>{t.lab.toolCallsTitle(toolCalls.length)}</span>
        </div>
        {alreadySubmitted && (
          <span className="inline-flex items-center gap-1 text-[11px] leading-relaxed text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span>{t.lab.toolResultsSubmitted}</span>
          </span>
        )}
      </div>

      <div className="space-y-3">
        {toolCalls.map((tc) => {
          const parsed = validateCall(tc);
          const viewMode = viewModeById[tc.id] ?? (parsed.ok ? 'parsed' : 'raw');

          return (
            <div
              key={tc.id}
              className="rounded-md border border-slate-800 bg-[#090D16] p-3 space-y-2.5"
            >
              {/* Function name + ID + Parsed/Raw toggle */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <code className="font-mono text-xs font-semibold text-sky-300">
                    {tc.function.name || '(streaming...)'}()
                  </code>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 truncate">
                    {tc.id}
                  </span>
                </div>

                <div className="flex items-center rounded border border-slate-800 bg-[#0D1422] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() =>
                      setViewModeById((prev) => ({ ...prev, [tc.id]: 'parsed' }))
                    }
                    className={`rounded px-2 py-0.5 leading-relaxed ${
                      viewMode === 'parsed'
                        ? 'bg-slate-800 text-slate-100'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t.lab.parsedArgs}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setViewModeById((prev) => ({ ...prev, [tc.id]: 'raw' }))
                    }
                    className={`rounded px-2 py-0.5 leading-relaxed ${
                      viewMode === 'raw'
                        ? 'bg-slate-800 text-slate-100'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t.lab.rawArgs}
                  </button>
                </div>
              </div>

              {/* Malformed tool arguments warning */}
              {!isStreaming && !parsed.ok && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-amber-500/35 bg-amber-950/30 px-2.5 py-1.5 text-[11px] leading-relaxed text-amber-200">
                  <div className="flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                    <span>{parsed.failure === 'schema' ? t.lab.invalidToolSchemaWarning : t.lab.malformedArgsWarning}</span>
                  </div>
                  {onRetry && (
                    <button
                      type="button"
                      onClick={onRetry}
                      className="inline-flex items-center gap-1 rounded border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-[11px] text-amber-100 hover:bg-amber-500/25 whitespace-nowrap"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>{t.chat.retry}</span>
                    </button>
                  )}
                </div>
              )}

              {/* Arguments display */}
              <pre className="max-h-40 overflow-auto rounded border border-slate-800/80 bg-[#0D1422] p-2.5 font-mono text-xs leading-relaxed text-slate-200">
                {viewMode === 'parsed' && parsed.ok
                  ? parsed.formatted
                  : tc.function.arguments || '{}'}
              </pre>

              {/* Editable Tool Execution Result (role: "tool") */}
              {!isStreaming && !alreadySubmitted && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={`tool-result-${tc.id}`}
                      className="text-[11px] leading-relaxed font-medium text-slate-300"
                    >
                      {t.lab.mockResultLabel}
                    </label>
                    <button
                      type="button"
                      disabled={!parsed.ok}
                      onClick={() =>
                        setResultDrafts((prev) => ({
                          ...prev,
                          [tc.id]: simulateToolResult(
                            tc.function.name,
                            tc.function.arguments
                          ),
                        }))
                      }
                      className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800/70 px-2 py-0.5 text-[11px] leading-relaxed text-slate-200 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
                    >
                      <Play className="h-3 w-3 text-sky-400 shrink-0" />
                      <span>{t.lab.runSampleMock}</span>
                    </button>
                  </div>
                  <textarea
                    id={`tool-result-${tc.id}`}
                    rows={4}
                    value={resultDrafts[tc.id] ?? ''}
                    onChange={(e) =>
                      setResultDrafts((prev) => ({
                        ...prev,
                        [tc.id]: e.target.value,
                      }))
                    }
                    spellCheck={false}
                    className="w-full resize-y rounded-md border border-slate-800 bg-[#0D1422] px-2.5 py-2 font-mono text-xs leading-relaxed text-emerald-200 focus:border-sky-500 focus:outline-none"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Submit role: "tool" results back to model */}
      {!isStreaming && !alreadySubmitted && (
        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={handleSendAll}
            disabled={!allArgumentsValid}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs leading-relaxed font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 whitespace-nowrap"
          >
            <Send className="h-3.5 w-3.5 shrink-0" />
            <span>{t.lab.sendToolResults}</span>
          </button>
        </div>
      )}
    </div>
  );
};
