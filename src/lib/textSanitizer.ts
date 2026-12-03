/**
 * Lightweight, Markdown-safe text sanitizer and leaked meta-monologue extractor
 * for assistant responses:
 * 1. Collapses both glued ("thethe" -> "the") and spaced/punctuated
 *    ("the, the" -> "the") duplicate words outside code blocks, inline code, and URLs.
 * 2. Detects leading internal planning/roleplay chatter ("Let me parse this conversation",
 *    "Actually, looking at this more carefully", "I'm the code-review assistant", etc.)
 *    and moves it into the collapsible thinking/reasoning block.
 */

// Whole-token glued duplicate words (case-insensitive)
const FINAL_GLUED_DUPLICATE_RE =
  /(?<![A-Za-z0-9'])([A-Za-z0-9']{2,})\1+(?![A-Za-z0-9'])/gi;
const STREAMING_GLUED_DUPLICATE_RE =
  /(?<![A-Za-z0-9'])([A-Za-z0-9']{2,})\1+(?![A-Za-z0-9'])(?=[\s\S])/gi;

// Spaced / trailing-punctuated adjacent duplicate words on the same line (case-insensitive)
const FINAL_SPACED_DUPLICATE_RE =
  /(?<![A-Za-z0-9'])([A-Za-z0-9']+)(?:[,.;:!?]?[ \t]+\1(?![A-Za-z0-9']))+/gi;
const STREAMING_SPACED_DUPLICATE_RE =
  /(?<![A-Za-z0-9'])([A-Za-z0-9']+)(?:[,.;:!?]?[ \t]+\1(?![A-Za-z0-9'])(?=[\s\S]))+/gi;

const FENCE_OPEN_RE = /^[ \t]{0,3}(`{3,}|~{3,})/;
const URL_SPLIT_RE = /(https?:\/\/[^\s)<>]+)/gi;

// Legitimate English reduplicative words that should never be halved
const LEGITIMATE_REDUPLICATIVES = new Set([
  'mama',
  'papa',
  'cocoa',
  'murmur',
  'tartar',
  'bonbon',
  'dodo',
  'tutu',
  'yoyo',
  'couscous',
  'cancan',
  'beriberi',
  'booboo',
  'chacha',
  'haha',
  'hehe',
  'hoho',
  'dada',
  'nana',
  'gaga',
  'baba',
  'momo',
  'fufu',
  'lulu',
]);

function collapseDuplicatesInPlainText(
  segment: string,
  isStreaming: boolean
): string {
  if (!segment) return segment;

  // Preserve URLs intact while sanitizing surrounding prose
  const chunks = segment.split(URL_SPLIT_RE);
  const gluedPattern = isStreaming
    ? STREAMING_GLUED_DUPLICATE_RE
    : FINAL_GLUED_DUPLICATE_RE;
  const spacedPattern = isStreaming
    ? STREAMING_SPACED_DUPLICATE_RE
    : FINAL_SPACED_DUPLICATE_RE;

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    if (!chunk) continue;
    // Odd indices from capturing split are URLs
    if (i % 2 === 1) continue;

    // Pass 1: collapse glued repeats (e.g. "thethe" -> "the", "HelloHello" -> "Hello")
    const afterGlued = chunk.replace(
      gluedPattern,
      (fullMatch, unit: string) => {
        if (!/[A-Za-z]/.test(unit)) return fullMatch;
        if (LEGITIMATE_REDUPLICATIVES.has(fullMatch.toLowerCase())) {
          return fullMatch;
        }
        return unit;
      }
    );

    // Pass 2: collapse spaced/punctuated repeats (e.g. "the, the" -> "the", "is is" -> "is")
    chunks[i] = afterGlued.replace(
      spacedPattern,
      (fullMatch, unit: string) => {
        if (!/[A-Za-z0-9]/.test(unit)) return fullMatch;
        return unit;
      }
    );
  }

  return chunks.join('');
}

function sanitizeLineOutsideInlineCode(
  line: string,
  isStreaming: boolean
): string {
  if (!line.includes('`')) {
    return collapseDuplicatesInPlainText(line, isStreaming);
  }

  let out = '';
  let i = 0;
  const len = line.length;

  while (i < len) {
    const tickStart = line.indexOf('`', i);
    if (tickStart === -1) {
      out += collapseDuplicatesInPlainText(line.slice(i), isStreaming);
      break;
    }

    if (tickStart > i) {
      out += collapseDuplicatesInPlainText(line.slice(i, tickStart), isStreaming);
    }

    let tickEnd = tickStart;
    while (tickEnd < len && line[tickEnd] === '`') {
      tickEnd++;
    }
    const tickCount = tickEnd - tickStart;

    // Find matching closing sequence of exact same backtick length
    let searchPos = tickEnd;
    let closeStart = -1;
    while (searchPos < len) {
      const candidate = line.indexOf('`', searchPos);
      if (candidate === -1) break;
      let candidateEnd = candidate;
      while (candidateEnd < len && line[candidateEnd] === '`') {
        candidateEnd++;
      }
      if (candidateEnd - candidate === tickCount) {
        closeStart = candidate;
        break;
      }
      searchPos = candidateEnd;
    }

    if (closeStart === -1) {
      // Unclosed backtick span (e.g., mid-stream inline code) — preserve verbatim
      out += line.slice(tickStart);
      break;
    }

    const closeEnd = closeStart + tickCount;
    out += line.slice(tickStart, closeEnd);
    i = closeEnd;
  }

  return out;
}

export interface SanitizeTextOptions {
  /**
   * Set to true while tokens are actively streaming so a trailing word
   * that may still receive suffix characters is not prematurely collapsed.
   */
  isStreaming?: boolean;
}

export function sanitizeAdjacentDuplicateWords(
  text: string,
  options: SanitizeTextOptions = {}
): string {
  if (!text) return text;
  const isStreaming = Boolean(options.isStreaming);

  // Split preserving exact line endings (\r\n or \n)
  const parts = text.split(/(\r?\n)/);
  let activeFenceChar: '`' | '~' | null = null;
  let activeFenceLen = 0;

  for (let idx = 0; idx < parts.length; idx += 2) {
    const line = parts[idx];
    const isLastLine = idx + 2 >= parts.length;

    if (activeFenceChar !== null) {
      const closeMatch = new RegExp(
        `^[ \\t]{0,3}${activeFenceChar}{${activeFenceLen},}[ \\t]*$`
      ).exec(line);
      if (closeMatch) {
        activeFenceChar = null;
        activeFenceLen = 0;
      }
      continue;
    }

    const openMatch = FENCE_OPEN_RE.exec(line);
    if (openMatch) {
      const marker = openMatch[1];
      activeFenceChar = marker[0] as '`' | '~';
      activeFenceLen = marker.length;
      continue;
    }

    // Only apply streaming trailing-word guard on the very last line;
    // all earlier lines are already terminated by a newline.
    parts[idx] = sanitizeLineOutsideInlineCode(line, isStreaming && isLastLine);
  }

  return parts.join('');
}

// Strong openers that indicate raw leaked internal planning / roleplay monologue
const LEAKED_MONOLOGUE_OPENER_PATTERNS: RegExp[] = [
  /^(?:let\s+me|let's|i\s+need\s+to|i\s+should|i'll|first,?\s+let\s+me)\s+(?:parse|analyze|examine|inspect|read|re-?read|review|look\s+at|break\s+down|understand|figure\s+out|check|unpack)\s+(?:this\s+(?:conversation|prompt|message|request|query|input|turn)|what\s+the\s+user|the\s+(?:user(?:'s)?|prompt|conversation|request|message|system\s+prompt|instructions?))\b/i,
  /^(?:actually,?\s+(?:looking\s+at|wait|hold\s+on|let\s+me|on\s+second\s+thought|reading|checking|thinking\s+about|re-?reading)|wait,?\s+(?:let\s+me|looking\s+at|hold\s+on|the\s+user|i\s+should|i\s+need\s+to|no,)|hold\s+on,?\s+(?:let\s+me|looking\s+at|the\s+user)|hmm+,?\s+(?:let\s+me|looking\s+at|the\s+user|okay|wait|actually)|okay,?\s+(?:so\s+)?(?:let\s+me|let's\s+see|the\s+user|looking\s+at|i\s+need\s+to|i\s+should)|alright,?\s+(?:let\s+me|let's\s+see|the\s+user|looking\s+at))\b/i,
  /^(?:i'?m|i\s+am|as)\s+the\s+(?:code[- ]?review|coding|burmese|translation|translator|concise|ai|helpful|technical|software\s+engineering)\s+assistant\b/i,
  /^(?:my\s+(?:role|job|task|goal|instructions?)\s+(?:here\s+)?is\s+to|according\s+to\s+(?:my|the)\s+system\s+prompt|the\s+system\s+prompt\s+(?:says|tells|instructs|asks|specifies)|per\s+my\s+(?:instructions|system\s+prompt))\b/i,
  /^(?:the\s+user\s+(?:is\s+(?:asking|saying|sending|testing|greeting|requesting|providing|trying)|just\s+(?:said|sent|asked|wrote|pasted|provided)|wants\s+(?:me\s+)?to|has\s+(?:asked|sent|provided|shared)|didn'?t\s+(?:provide|share|give)|gave\s+me)|looking\s+at\s+(?:this\s+(?:more\s+carefully|conversation|prompt|message)|the\s+(?:conversation|user(?:'s)?|prompt|message|history)))\b/i,
  /^(?:so\s+)?i\s+(?:should|will|need\s+to|ought\s+to)\s+(?:respond|reply|answer|greet|keep\s+my\s+(?:response|reply|answer)|just\s+(?:say|reply|respond|answer|greet)|acknowledge\s+(?:the\s+user|this))\b/i,
  /^(?:thinking|internal\s+monologue|thought\s+process|scratchpad|reasoning)\s*:/i,
];

// Continuation lines that belong to an already-detected leading leaked monologue block
const LEAKED_MONOLOGUE_CONTINUATION_PATTERNS: RegExp[] = [
  ...LEAKED_MONOLOGUE_OPENER_PATTERNS,
  /^(?:so,?\s+|therefore,?\s+|since\s+the\s+user|however,?\s+the\s+user|in\s+this\s+case,?\s+the\s+user|they\s+(?:just|only|didn'?t|want|asked|sent|said)|no\s+code\s+(?:was|has\s+been)\s+provided|let(?:'s|\s+me)\s+(?:just|keep|make\s+sure|respond|reply|draft|write|formulate)|i'?ll\s+(?:just|keep\s+it|respond|reply|ask\s+them|greet)|best\s+to\s+(?:keep|just|respond|reply)|my\s+response\s+should|that\s+way\s+i|i\s+don'?t\s+need\s+to\s+(?:overthink|review))\b/i,
];

const MARKDOWN_STRUCTURAL_START_RE =
  /^[ \t]{0,3}(?:```|~~~|#{1,6}\s|[-*+]\s|\d+\.\s|>\s|\|)/;
const RESPONSE_LABEL_ONLY_RE =
  /^(?:\*\*|__)?(?:final\s+)?(?:response|answer|reply)(?:\*\*|__)?\s*:\s*$/i;
const RESPONSE_LABEL_PREFIX_RE =
  /^(?:\*\*|__)?(?:final\s+)?(?:response|answer|reply)(?:\*\*|__)?\s*:\s*/i;
const INLINE_RESPONSE_SPLIT_RE =
  /\s+(?:\*\*|__)?(?:final\s+)?(?:response|answer|reply)(?:\*\*|__)?\s*:\s+/i;
const HORIZONTAL_RULE_RE = /^[ \t]{0,3}(?:---+|\*\*\*+|___+)[ \t]*$/;

function matchesAny(text: string, patterns: RegExp[]): boolean {
  return patterns.some((re) => re.test(text));
}

export interface ExtractedMonologueResult {
  leakedMonologue: string;
  visibleContent: string;
}

/**
 * Detects leading raw internal planning/roleplay chatter at the start of an
 * assistant message and separates it from the visible response so it can be
 * moved into the collapsible reasoning/thinking block.
 */
export function extractLeakedMonologue(text: string): ExtractedMonologueResult {
  if (!text || !text.trim()) {
    return { leakedMonologue: '', visibleContent: text };
  }

  const lines = text.split(/\r?\n/);

  // Find the first non-empty line
  let firstIdx = 0;
  while (firstIdx < lines.length && !lines[firstIdx].trim()) {
    firstIdx++;
  }
  if (firstIdx >= lines.length) {
    return { leakedMonologue: '', visibleContent: text };
  }

  const firstLine = lines[firstIdx].trim();
  if (
    MARKDOWN_STRUCTURAL_START_RE.test(lines[firstIdx]) ||
    !matchesAny(firstLine, LEAKED_MONOLOGUE_OPENER_PATTERNS)
  ) {
    return { leakedMonologue: '', visibleContent: text };
  }

  // Handle single-line inline split like "Let me parse this conversation. Response: Hello!"
  const inlineSplit = INLINE_RESPONSE_SPLIT_RE.exec(lines[firstIdx]);
  if (inlineSplit && inlineSplit.index > 0) {
    const monoPart = lines[firstIdx].slice(0, inlineSplit.index).trim();
    const firstVisible = lines[firstIdx]
      .slice(inlineSplit.index + inlineSplit[0].length)
      .trimStart();
    const restLines = lines.slice(firstIdx + 1);
    const visibleContent = [firstVisible, ...restLines].join('\n').trimStart();
    return {
      leakedMonologue: monoPart,
      visibleContent,
    };
  }

  const leakedLines: string[] = [lines[firstIdx]];
  let cursor = firstIdx + 1;

  while (cursor < lines.length) {
    const rawLine = lines[cursor];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      // Peek ahead past blank lines to see if monologue continues
      let nextNonEmpty = cursor + 1;
      while (nextNonEmpty < lines.length && !lines[nextNonEmpty].trim()) {
        nextNonEmpty++;
      }
      if (nextNonEmpty >= lines.length) {
        cursor = nextNonEmpty;
        break;
      }

      const peekRaw = lines[nextNonEmpty];
      const peekTrimmed = peekRaw.trim();

      if (
        RESPONSE_LABEL_ONLY_RE.test(peekTrimmed) ||
        HORIZONTAL_RULE_RE.test(peekRaw)
      ) {
        cursor = nextNonEmpty + 1;
        break;
      }

      if (
        !MARKDOWN_STRUCTURAL_START_RE.test(peekRaw) &&
        matchesAny(peekTrimmed, LEAKED_MONOLOGUE_CONTINUATION_PATTERNS)
      ) {
        leakedLines.push('');
        cursor = nextNonEmpty;
        continue;
      }

      // Blank line ends the leaked monologue and the real answer starts at nextNonEmpty
      cursor = nextNonEmpty;
      break;
    }

    if (
      RESPONSE_LABEL_ONLY_RE.test(trimmed) ||
      HORIZONTAL_RULE_RE.test(rawLine)
    ) {
      cursor += 1;
      break;
    }

    if (MARKDOWN_STRUCTURAL_START_RE.test(rawLine)) {
      break;
    }

    const lineInlineSplit = INLINE_RESPONSE_SPLIT_RE.exec(rawLine);
    if (
      lineInlineSplit &&
      lineInlineSplit.index > 0 &&
      matchesAny(trimmed, LEAKED_MONOLOGUE_CONTINUATION_PATTERNS)
    ) {
      leakedLines.push(rawLine.slice(0, lineInlineSplit.index).trim());
      const firstVisible = rawLine
        .slice(lineInlineSplit.index + lineInlineSplit[0].length)
        .trimStart();
      const rest = lines.slice(cursor + 1);
      return {
        leakedMonologue: leakedLines.join('\n').trim(),
        visibleContent: [firstVisible, ...rest].join('\n').trimStart(),
      };
    }

    if (matchesAny(trimmed, LEAKED_MONOLOGUE_CONTINUATION_PATTERNS)) {
      leakedLines.push(rawLine);
      cursor += 1;
      continue;
    }

    // First non-monologue line begins the visible response
    break;
  }

  // Skip any blank lines immediately before the visible content
  while (cursor < lines.length && !lines[cursor].trim()) {
    cursor++;
  }

  const remainingLines = lines.slice(cursor);
  if (remainingLines.length > 0 && RESPONSE_LABEL_PREFIX_RE.test(remainingLines[0].trim())) {
    remainingLines[0] = remainingLines[0].replace(RESPONSE_LABEL_PREFIX_RE, '');
  }

  return {
    leakedMonologue: leakedLines.join('\n').trim(),
    visibleContent: remainingLines.join('\n').trimStart(),
  };
}

export interface FormattedAssistantOutput {
  visibleContent: string;
  reasoning: string;
  extractedMonologue: string;
}

/**
 * Combines duplicate-word sanitization and leaked meta-monologue extraction
 * for plain-text assistant output, cleanly merging any leaked planning lines
 * into the collapsible reasoning block without duplication.
 */
export function formatAssistantMessage(
  content: string,
  existingReasoning = '',
  options: SanitizeTextOptions = {}
): FormattedAssistantOutput {
  const cleaned = sanitizeAdjacentDuplicateWords(content, options);
  const { leakedMonologue, visibleContent } = extractLeakedMonologue(cleaned);

  if (!leakedMonologue) {
    return {
      visibleContent: cleaned,
      reasoning: existingReasoning,
      extractedMonologue: '',
    };
  }

  const trimmedExisting = existingReasoning.trim();
  let mergedReasoning = leakedMonologue;
  if (trimmedExisting) {
    mergedReasoning = trimmedExisting.includes(leakedMonologue)
      ? trimmedExisting
      : `${trimmedExisting}\n\n${leakedMonologue}`;
  }

  return {
    visibleContent,
    reasoning: mergedReasoning,
    extractedMonologue: leakedMonologue,
  };
}
