import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Braces,
  Check,
  CheckCircle2,
  Copy,
  Download,
  RotateCcw,
} from 'lucide-react';
import type { OutputFormatMode } from '../types/studio';
import {
  parseJsonSchemaDefinition,
  parseModelJsonOutput,
  validateAgainstJsonSchema,
} from '../lib/labUtils';
import { triggerFileDownload } from '../lib/storage';
import { useI18n } from '../i18n/I18nContext';

interface StructuredJsonInspectorProps {
  rawContent: string;
  outputFormatUsed: OutputFormatMode;
  activeSchemaText: string;
  onRetry?: () => void;
}

export const StructuredJsonInspector: React.FC<StructuredJsonInspectorProps> = ({
  rawContent,
  outputFormatUsed,
  activeSchemaText,
  onRetry,
}) => {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  const parseResult = useMemo(
    () => parseModelJsonOutput(rawContent),
    [rawContent]
  );

  const schemaResult = useMemo(() => {
    if (outputFormatUsed !== 'json_schema' || !parseResult.ok) return null;
    const schemaDef = parseJsonSchemaDefinition(activeSchemaText);
    if (!schemaDef.ok || !schemaDef.schema) return null;
    return validateAgainstJsonSchema(parseResult.value, schemaDef.schema);
  }, [activeSchemaText, outputFormatUsed, parseResult]);

  if (outputFormatUsed === 'text' || !rawContent.trim()) {
    return null;
  }

  const copyPayload = parseResult.ok && parseResult.formatted
    ? parseResult.formatted
    : rawContent;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(copyPayload);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleDownload = () => {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    triggerFileDownload(
      `freeflow-output-${stamp}.json`,
      copyPayload,
      'application/json'
    );
  };

  return (
    <div className="mt-3.5 rounded-lg border border-slate-800 bg-[#0B111E] p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs leading-relaxed">
          <Braces className="h-3.5 w-3.5 text-sky-400 shrink-0" />
          <span className="font-medium text-slate-200">
            {t.lab.inspectorTitle}
          </span>
          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>
          {parseResult.ok ? (
            <span className="inline-flex items-center gap-1 text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>{t.lab.validJson}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-red-400">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{t.lab.invalidJson}</span>
            </span>
          )}

          {schemaResult && (
            <>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              {schemaResult.valid ? (
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>{t.lab.schemaPassed}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-amber-400">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>{t.lab.schemaFailed(schemaResult.errors.length)}</span>
                </span>
              )}
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-[#0F1623] px-2.5 py-1 text-[11px] leading-relaxed font-medium text-slate-200 transition-colors hover:border-slate-700 hover:text-white whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-400" />
                <span className="text-emerald-400">{t.lab.copiedJson}</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>{t.lab.copyJson}</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-[#0F1623] px-2.5 py-1 text-[11px] leading-relaxed font-medium text-slate-200 transition-colors hover:border-slate-700 hover:text-white whitespace-nowrap"
          >
            <Download className="h-3 w-3" />
            <span>{t.lab.downloadJson}</span>
          </button>
        </div>
      </div>

      {/* Fence extraction warning */}
      {parseResult.ok && parseResult.extractedFromFence && (
        <p className="text-[11px] leading-relaxed text-amber-300/90">
          {t.lab.extractedFenceNote}
        </p>
      )}

      {/* Malformed JSON error details + Retry */}
      {!parseResult.ok && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-red-500/30 bg-red-950/30 px-3 py-2 text-xs">
          <span className="font-mono text-[11px] text-red-200 break-words">
            {parseResult.error}
          </span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1 rounded-md border border-red-400/40 bg-red-500/15 px-2.5 py-1 text-[11px] leading-relaxed font-medium text-red-100 hover:bg-red-500/25 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{t.chat.retry}</span>
            </button>
          )}
        </div>
      )}

      {/* Schema validation mismatches */}
      {schemaResult && !schemaResult.valid && (
        <div className="rounded-md border border-amber-500/30 bg-amber-950/25 px-3 py-2 space-y-1">
          <ul className="list-disc pl-4 space-y-0.5 font-mono text-[11px] text-amber-200">
            {schemaResult.errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
          {onRetry && (
            <div className="pt-1">
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1 rounded-md border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-[11px] leading-relaxed font-medium text-amber-100 hover:bg-amber-500/25 whitespace-nowrap"
              >
                <RotateCcw className="h-3 w-3" />
                <span>{t.chat.retry}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
