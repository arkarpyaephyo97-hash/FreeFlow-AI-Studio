import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Brain, Loader2 } from 'lucide-react';
import { estimateTextTokens } from '../lib/storage';
import { useI18n } from '../i18n/I18nContext';

interface ThinkingAccordionProps {
  reasoning: string;
  isStreamingThinking?: boolean;
  durationMs?: number;
}

export const ThinkingAccordion: React.FC<ThinkingAccordionProps> = ({
  reasoning,
  isStreamingThinking = false,
  durationMs,
}) => {
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);

  if (!reasoning && !isStreamingThinking) {
    return null;
  }

  const approxTokens = estimateTextTokens(reasoning);
  const secondsLabel =
    typeof durationMs === 'number' && durationMs > 0
      ? `${(durationMs / 1000).toFixed(1)}s`
      : null;

  return (
    <div className="mb-3.5 rounded-lg border border-slate-800 bg-[#0D1422]">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs leading-relaxed transition-colors hover:bg-slate-800/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-lg"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-2 min-w-0">
          {isStreamingThinking ? (
            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-sky-400" />
          ) : (
            <Brain className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          )}
          <span className="font-medium text-slate-200 whitespace-nowrap leading-relaxed">
            {isStreamingThinking
              ? t.chat.thinkingStreaming
              : t.chat.thinkingProcess}
          </span>
          <span className="text-slate-500" aria-hidden="true">
            ·
          </span>
          <span className="font-mono text-slate-400 tabular-nums truncate">
            ~{approxTokens.toLocaleString()} {t.chat.tokensLabel}
            {secondsLabel ? ` · ${secondsLabel}` : ''}
          </span>
        </div>
        <span className="shrink-0 text-slate-400">
          {isOpen ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </span>
      </button>

      {isOpen && (
        <div className="border-t border-slate-800/80 px-3.5 py-3">
          <pre className="max-h-80 overflow-y-auto whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-slate-300/90">
            {reasoning || t.chat.awaitingReasoning}
          </pre>
        </div>
      )}
    </div>
  );
};
