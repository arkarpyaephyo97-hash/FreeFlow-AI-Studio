import React, { useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';
import { Highlight, themes } from 'prism-react-renderer';
import { Check, Copy } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { sanitizeAdjacentDuplicateWords } from '../lib/textSanitizer';

interface MarkdownRendererProps {
  content: string;
  isStreaming?: boolean;
  sanitizeDuplicates?: boolean;
}

const SAFE_URL_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

function sanitizeUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('#') || trimmed.startsWith('/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (SAFE_URL_PROTOCOLS.has(parsed.protocol)) {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function CodeBlock({
  code,
  language,
}: {
  code: string;
  language: string;
}) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard write unavailable
    }
  };

  const normalizedLang = language || 'text';

  return (
    <div className="my-4 overflow-hidden rounded-lg border border-slate-800 bg-[#0B111E]">
      <div className="flex items-center justify-between border-b border-slate-800/80 bg-[#0F172A]/80 px-3.5 py-2">
        <span className="font-mono text-xs text-slate-400">
          {normalizedLang}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs leading-relaxed font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 whitespace-nowrap shrink-0"
          aria-label={t.chat.copyCode}
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span className="text-emerald-400">{t.chat.copied}</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>{t.chat.copyCode}</span>
            </>
          )}
        </button>
      </div>
      <div className="overflow-x-auto p-3.5 text-[13px] leading-relaxed font-mono">
        <Highlight
          theme={themes.nightOwl}
          code={code.replace(/\n$/, '')}
          language={normalizedLang}
        >
          {({ tokens, getLineProps, getTokenProps }) => (
            <pre className="m-0 bg-transparent p-0 font-mono">
              {tokens.map((line, i) => (
                <div key={i} {...getLineProps({ line })} className="table-row">
                  <span className="table-cell select-none pr-4 text-right text-xs text-slate-600 tabular-nums">
                    {i + 1}
                  </span>
                  <span className="table-cell">
                    {line.map((token, key) => (
                      <span key={key} {...getTokenProps({ token })} />
                    ))}
                  </span>
                </div>
              ))}
            </pre>
          )}
        </Highlight>
      </div>
    </div>
  );
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = React.memo(
  ({ content, isStreaming = false, sanitizeDuplicates = true }) => {
    const renderedContent = useMemo(
      () =>
        sanitizeDuplicates
          ? sanitizeAdjacentDuplicateWords(content, { isStreaming })
          : content,
      [content, isStreaming, sanitizeDuplicates]
    );

    return (
      <div className="prose-freeflow max-w-none text-[15px] leading-7 text-slate-200 break-words">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[rehypeSanitize]}
          urlTransform={sanitizeUrl}
          components={{
            h1: ({ children }) => (
              <h1 className="mt-6 mb-3 text-xl font-semibold tracking-tight text-white">
                {children}
              </h1>
            ),
            h2: ({ children }) => (
              <h2 className="mt-5 mb-2.5 text-lg font-semibold tracking-tight text-white">
                {children}
              </h2>
            ),
            h3: ({ children }) => (
              <h3 className="mt-4 mb-2 text-base font-semibold text-slate-100">
                {children}
              </h3>
            ),
            p: ({ children }) => (
              <p className="mb-3.5 last:mb-0 text-slate-200">{children}</p>
            ),
            ul: ({ children }) => (
              <ul className="mb-3.5 list-disc space-y-1.5 pl-5 text-slate-200">
                {children}
              </ul>
            ),
            ol: ({ children }) => (
              <ol className="mb-3.5 list-decimal space-y-1.5 pl-5 text-slate-200">
                {children}
              </ol>
            ),
            li: ({ children }) => <li className="leading-7">{children}</li>,
            blockquote: ({ children }) => (
              <blockquote className="my-4 rounded-lg border border-slate-800 bg-slate-900/60 px-4 py-3 text-slate-300">
                {children}
              </blockquote>
            ),
            hr: () => <hr className="my-5 border-slate-800" />,
            a: ({ href, children }) => {
              const safeHref = href ? sanitizeUrl(href) : '';
              if (!safeHref) {
                return <span className="text-slate-400">{children}</span>;
              }
              return (
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sky-400 underline decoration-sky-400/40 underline-offset-4 transition-colors hover:text-sky-300 hover:decoration-sky-300"
                >
                  {children}
                </a>
              );
            },
            table: ({ children }) => (
              <div className="my-4 overflow-x-auto rounded-lg border border-slate-800">
                <table className="w-full border-collapse text-left text-sm">
                  {children}
                </table>
              </div>
            ),
            thead: ({ children }) => (
              <thead className="border-b border-slate-800 bg-slate-900/80 text-xs font-semibold text-slate-300">
                {children}
              </thead>
            ),
            th: ({ children }) => (
              <th className="px-3.5 py-2.5 font-medium">{children}</th>
            ),
            td: ({ children }) => (
              <td className="border-t border-slate-800/70 px-3.5 py-2.5 text-slate-300">
                {children}
              </td>
            ),
            code: ({ className, children }) => {
              const match = /language-([\w+-]+)/.exec(className || '');
              const text = String(children ?? '');
              const isBlock = Boolean(match) || text.includes('\n');
              if (isBlock) {
                return (
                  <CodeBlock
                    code={text}
                    language={match ? match[1] : 'text'}
                  />
                );
              }
              return (
                <code className="rounded bg-slate-800/90 px-1.5 py-0.5 font-mono text-[13px] text-sky-300">
                  {children}
                </code>
              );
            },
            pre: ({ children }) => <>{children}</>,
          }}
        >
          {renderedContent}
        </ReactMarkdown>
      </div>
    );
  }
);

MarkdownRenderer.displayName = 'MarkdownRenderer';
