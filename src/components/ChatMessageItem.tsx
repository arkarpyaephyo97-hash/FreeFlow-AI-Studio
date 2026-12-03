import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  KeyRound,
  RotateCcw,
  User,
  Terminal,
  ArrowLeftRight,
  Wrench,
} from 'lucide-react';
import type { ChatMessage } from '../types/studio';
import { MarkdownRenderer } from './MarkdownRenderer';
import { ThinkingAccordion } from './ThinkingAccordion';
import { StructuredJsonInspector } from './StructuredJsonInspector';
import {
  ToolCallsSandbox,
  type SubmittedToolResult,
} from './ToolCallsSandbox';
import { useI18n } from '../i18n/I18nContext';
import { formatAssistantMessage } from '../lib/textSanitizer';

interface ChatMessageItemProps {
  message: ChatMessage;
  isStreaming: boolean;
  isStreamingThinking: boolean;
  isLastAssistant: boolean;
  activeSchemaText: string;
  activeToolsJsonText: string;
  toolResultsAlreadySubmitted: boolean;
  onOpenVault: () => void;
  onSwitchToOpenRouterFree?: () => void;
  onRegenerate?: () => void;
  onSubmitToolResults?: (results: SubmittedToolResult[]) => void;
}

function formatTime(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const ChatMessageItem: React.FC<ChatMessageItemProps> = ({
  message,
  isStreaming,
  isStreamingThinking,
  isLastAssistant,
  activeSchemaText,
  activeToolsJsonText,
  toolResultsAlreadySubmitted,
  onOpenVault,
  onSwitchToOpenRouterFree,
  onRegenerate,
  onSubmitToolResults,
}) => {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  const isPlainTextOutput =
    !message.outputFormatUsed || message.outputFormatUsed === 'text';

  const formattedAssistant = useMemo(() => {
    if (message.role !== 'assistant' || !isPlainTextOutput) {
      return {
        visibleContent: message.content,
        reasoning: message.reasoning || '',
        extractedMonologue: '',
      };
    }
    return formatAssistantMessage(message.content, message.reasoning || '', {
      isStreaming,
    });
  }, [
    isPlainTextOutput,
    isStreaming,
    message.content,
    message.reasoning,
    message.role,
  ]);

  const handleCopyResponse = async () => {
    try {
      const textToCopy = isPlainTextOutput
        ? formattedAssistant.visibleContent
        : message.content;
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const getStatusHint = (status?: number): string | null => {
    if (status === 401) return t.errors.hint401;
    if (status === 402) return t.errors.hint402;
    if (status === 403) return t.errors.hint403;
    if (status === 429) return t.errors.hint429;
    if (status && status >= 500) return t.errors.hint5xx;
    return null;
  };

  if (message.role === 'tool') {
    return (
      <div className="py-3.5">
        <div className="mx-auto flex max-w-4xl items-start gap-3.5 px-4">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 mt-0.5">
            <Wrench className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs leading-relaxed text-slate-400">
              <span className="font-medium text-emerald-300">
                {t.lab.toolRoleLabel}
              </span>
              <span aria-hidden="true">·</span>
              <code className="font-mono text-slate-200">
                role: &quot;tool&quot;
              </code>
              {message.toolName && (
                <>
                  <span aria-hidden="true">·</span>
                  <code className="font-mono text-sky-300">
                    {message.toolName}()
                  </code>
                </>
              )}
              {message.toolCallId && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {message.toolCallId}
                  </span>
                </>
              )}
            </div>
            <pre className="max-h-56 overflow-auto rounded-lg border border-slate-800 bg-[#0B111E] p-3 font-mono text-xs leading-relaxed text-emerald-200/90">
              {message.content}
            </pre>
          </div>
        </div>
      </div>
    );
  }

  if (message.role === 'user') {
    return (
      <div className="py-5">
        <div className="mx-auto flex max-w-4xl items-start gap-3.5 px-4">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-800/80 text-slate-300 mt-0.5">
            <User className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-center gap-2 text-xs leading-relaxed text-slate-400">
              <span className="font-medium text-slate-200">{t.chat.you}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {formatTime(message.createdAt)}
              </span>
            </div>
            {message.attachments && message.attachments.length > 0 && (
              <div className="flex flex-wrap gap-2.5 pt-0.5">
                {message.attachments.map((att) => (
                  <figure
                    key={att.id}
                    className="overflow-hidden rounded-lg border border-slate-700/90 bg-[#0D1422]"
                  >
                    <img
                      src={att.dataUrl}
                      alt={att.name}
                      referrerPolicy="no-referrer"
                      className="h-32 w-auto max-w-[240px] object-cover"
                    />
                    <figcaption className="max-w-[240px] truncate border-t border-slate-800 px-2 py-1 font-mono text-[10px] text-slate-400">
                      {att.name}
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
            <div className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-slate-100">
              {message.content}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const localizedHint = getStatusHint(message.error?.status);
  const hasToolCalls = Boolean(message.toolCalls && message.toolCalls.length > 0);

  return (
    <div className="border-y border-slate-800/50 bg-[#0C121E]/70 py-6">
      <div className="mx-auto flex max-w-4xl items-start gap-3.5 px-4">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-sky-500/30 bg-sky-500/10 text-sky-400 mt-0.5">
          <Terminal className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          {/* Clean unboxed provenance metadata */}
          <div className="mb-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-relaxed text-slate-400">
            <span className="font-mono font-medium text-slate-200">
              {message.modelId || t.chat.assistant}
            </span>
            {message.provider && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  {message.provider === 'gemini'
                    ? 'Gemini Free Tier'
                    : 'OpenRouter :free'}
                </span>
              </>
            )}
            {message.outputFormatUsed && message.outputFormatUsed !== 'text' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-sky-300">
                  {message.outputFormatUsed}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {formatTime(message.createdAt)}
            </span>
            {message.failoverFrom && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <ArrowLeftRight className="h-3 w-3 shrink-0" />
                  <span>{t.chat.failoverFrom(message.failoverFrom)}</span>
                </span>
              </>
            )}
          </div>

          {/* Collapsible Thinking Process Accordion */}
          {(formattedAssistant.reasoning || isStreamingThinking) && (
            <ThinkingAccordion
              reasoning={formattedAssistant.reasoning}
              isStreamingThinking={
                isStreamingThinking ||
                (isStreaming &&
                  Boolean(formattedAssistant.extractedMonologue) &&
                  !formattedAssistant.visibleContent)
              }
              durationMs={message.reasoningDurationMs}
            />
          )}

          {/* Markdown Content */}
          {formattedAssistant.visibleContent ? (
            <MarkdownRenderer
              content={formattedAssistant.visibleContent}
              isStreaming={isStreaming}
              sanitizeDuplicates={isPlainTextOutput}
            />
          ) : isStreaming && !message.error && !hasToolCalls ? (
            <div className="flex items-center gap-2 text-sm leading-relaxed text-slate-400">
              <span className="inline-block h-2 w-2 rounded-full bg-sky-400 animate-pulse" />
              <span>{t.chat.streamingResponse}</span>
            </div>
          ) : null}

          {/* Structured JSON Syntax & Schema Validator */}
          {!isStreaming &&
            message.content &&
            message.outputFormatUsed &&
            message.outputFormatUsed !== 'text' && (
              <StructuredJsonInspector
                rawContent={message.content}
                outputFormatUsed={message.outputFormatUsed}
                activeSchemaText={activeSchemaText}
                onRetry={isLastAssistant ? onRegenerate : undefined}
              />
            )}

          {/* Interactive Tool Calls Inspector & Execution Sandbox */}
          {hasToolCalls && message.toolCalls && onSubmitToolResults && (
            <ToolCallsSandbox
              toolCalls={message.toolCalls}
              toolDefinitionsJsonText={activeToolsJsonText}
              alreadySubmitted={toolResultsAlreadySubmitted}
              isStreaming={isStreaming}
              onSubmitToolResults={onSubmitToolResults}
              onRetry={isLastAssistant ? onRegenerate : undefined}
            />
          )}

          {/* Honest Bilingual Error Banner */}
          {message.error && (
            <div className="mt-3 rounded-lg border border-red-500/35 bg-red-950/35 p-4 text-sm">
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="font-mono text-xs font-semibold text-red-300">
                    {message.error.title}
                  </div>
                  {localizedHint && (
                    <p className="text-xs leading-relaxed text-red-100">
                      {localizedHint}
                    </p>
                  )}
                  <p className="font-mono text-[11px] leading-relaxed text-red-200/80 break-words">
                    {message.error.detail}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1.5">
                    {message.error.status === 403 && onSwitchToOpenRouterFree && (
                      <button
                        type="button"
                        onClick={onSwitchToOpenRouterFree}
                        className="inline-flex items-center gap-1.5 rounded-md border border-sky-400/45 bg-sky-500/15 px-3 py-1.5 text-xs leading-relaxed font-medium text-sky-100 transition-colors hover:bg-sky-500/25 whitespace-nowrap"
                      >
                        <ArrowLeftRight className="h-3.5 w-3.5 shrink-0 text-sky-300" />
                        <span>{t.chat.switchToOpenRouterFree}</span>
                      </button>
                    )}
                    {(message.error.status === 401 ||
                      message.error.status === 402 ||
                      message.error.status === 403) && (
                      <button
                        type="button"
                        onClick={onOpenVault}
                        className="inline-flex items-center gap-1.5 rounded-md border border-red-400/40 bg-red-500/15 px-3 py-1.5 text-xs leading-relaxed font-medium text-red-100 transition-colors hover:bg-red-500/25 whitespace-nowrap"
                      >
                        <KeyRound className="h-3.5 w-3.5 shrink-0" />
                        <span>{t.chat.openVault}</span>
                      </button>
                    )}
                    {isLastAssistant && onRegenerate && !isStreaming && (
                      <button
                        type="button"
                        onClick={onRegenerate}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs leading-relaxed font-medium text-slate-200 transition-colors hover:bg-slate-700 whitespace-nowrap"
                      >
                        <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                        <span>{t.chat.retry}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Action bar for completed responses */}
          {!isStreaming &&
            (formattedAssistant.visibleContent || message.error || hasToolCalls) && (
            <div className="mt-3.5 flex items-center gap-2">
              {formattedAssistant.visibleContent && (
                <button
                  type="button"
                  onClick={handleCopyResponse}
                  className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs leading-relaxed font-medium text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span className="text-emerald-400">
                        {t.chat.copiedResponse}
                      </span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>{t.chat.copyResponse}</span>
                    </>
                  )}
                </button>
              )}
              {isLastAssistant && onRegenerate && (
                <button
                  type="button"
                  onClick={onRegenerate}
                  className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs leading-relaxed font-medium text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{t.chat.regenerate}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
