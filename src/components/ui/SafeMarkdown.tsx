import React from 'react';

interface SafeMarkdownProps {
  content: string;
  className?: string;
}

/**
 * Pure React Markdown + Math equation renderer.
 * Uses zero dangerouslySetInnerHTML so AI responses stay completely safe.
 */
function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  // Matches: **bold**, `code`, $inline math$, *italic*
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\$[^$\n]+\$|\*[^*\n]+\*)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let tokenIdx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      parts.push(text.slice(lastIdx, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-${tokenIdx++}`;

    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={key} className="font-semibold text-[var(--text-primary)]">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={key}
          className="px-1.5 py-0.5 rounded-md bg-[var(--bg-section)] border border-[var(--border-hairline)] font-mono text-[0.9em] text-[var(--text-primary)]"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('$') && token.endsWith('$')) {
      parts.push(
        <span
          key={key}
          className="inline-block px-1.5 py-0.5 rounded-md bg-[var(--bg-section)] border border-[var(--accent-gold-light)]/70 font-mono text-[0.92em] text-[var(--accent-gold-text)]"
        >
          {formatMathSymbols(token.slice(1, -1))}
        </span>,
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    } else {
      parts.push(token);
    }

    lastIdx = regex.lastIndex;
  }

  if (lastIdx < text.length) {
    parts.push(text.slice(lastIdx));
  }

  return parts;
}

function formatMathSymbols(raw: string): string {
  return raw
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1 / $2)')
    .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
    .replace(/\\theta/g, 'θ')
    .replace(/\\pi/g, 'π')
    .replace(/\\times/g, '×')
    .replace(/\\div/g, '÷')
    .replace(/\\Rightarrow|\\implies/g, '⇒')
    .replace(/\\Leftrightarrow/g, '⇔')
    .replace(/\\leq|\\le/g, '≤')
    .replace(/\\geq|\\ge/g, '≥')
    .replace(/\\neq|\\ne/g, '≠')
    .replace(/\\pm/g, '±')
    .replace(/\^2/g, '²')
    .replace(/\^3/g, '³')
    .replace(/\^4/g, '⁴')
    .replace(/\\sum/g, 'Σ')
    .replace(/\\left|\\right/g, '')
    .trim();
}

export function SafeMarkdown({ content, className = '' }: SafeMarkdownProps) {
  if (!content) return null;

  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code / formula block
    if (trimmed.startsWith('```')) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      blocks.push(
        <pre
          key={`code-${i}`}
          className="my-3 p-4 rounded-2xl bg-[var(--bg-section)] border border-[var(--border-hairline)] font-mono text-xs sm:text-sm text-[var(--text-primary)] overflow-x-auto whitespace-pre-wrap leading-relaxed"
        >
          {codeLines.join('\n')}
        </pre>,
      );
      continue;
    }

    // Display math block $$...$$
    if (trimmed.startsWith('$$')) {
      if (trimmed.endsWith('$$') && trimmed.length > 4) {
        blocks.push(
          <div
            key={`math-${i}`}
            className="my-3 px-4 py-3 rounded-2xl bg-[var(--bg-section)] border border-[var(--accent-gold-light)]/80 font-mono text-sm text-[var(--text-primary)] text-center overflow-x-auto"
          >
            {formatMathSymbols(trimmed.slice(2, -2))}
          </div>,
        );
        i += 1;
        continue;
      }
      const mathLines: string[] = [trimmed.slice(2)];
      i += 1;
      while (i < lines.length && !lines[i].trim().endsWith('$$')) {
        mathLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) {
        mathLines.push(lines[i].trim().slice(0, -2));
        i += 1;
      }
      blocks.push(
        <div
          key={`mathb-${i}`}
          className="my-3 px-4 py-3 rounded-2xl bg-[var(--bg-section)] border border-[var(--accent-gold-light)]/80 font-mono text-sm text-[var(--text-primary)] text-center overflow-x-auto"
        >
          {formatMathSymbols(mathLines.join(' ').trim())}
        </div>,
      );
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      blocks.push(<hr key={`hr-${i}`} className="my-4 border-[var(--border-hairline)]" />);
      i += 1;
      continue;
    }

    // Headings
    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      if (level === 1) {
        blocks.push(
          <h2
            key={`h1-${i}`}
            className="font-display text-xl font-semibold text-[var(--text-primary)] mt-4 mb-2"
          >
            {renderInline(text, `h1-${i}`)}
          </h2>,
        );
      } else if (level === 2) {
        blocks.push(
          <h3
            key={`h2-${i}`}
            className="text-xs font-mono uppercase tracking-[0.12em] text-[var(--accent-gold-text)] mt-5 mb-2 flex items-center gap-2 border-b border-[var(--border-hairline)] pb-1.5"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-gold)] inline-block shrink-0" />
            {renderInline(text, `h2-${i}`)}
          </h3>,
        );
      } else {
        blocks.push(
          <h4
            key={`h3-${i}`}
            className="text-sm font-semibold text-[var(--text-primary)] mt-3 mb-1.5"
          >
            {renderInline(text, `h3-${i}`)}
          </h4>,
        );
      }
      i += 1;
      continue;
    }

    // Unordered list
    if (/^([-*•])\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^([-*•])\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^([-*•])\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="my-2 space-y-1.5 pl-4 text-sm text-[var(--text-secondary)]">
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed list-disc marker:text-[var(--accent-gold)]">
              {renderInline(item, `ul-${i}-${idx}`)}
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ol
          key={`ol-${i}`}
          className="my-2 space-y-1.5 pl-5 text-sm text-[var(--text-secondary)] list-decimal marker:text-[var(--accent-gold-text)] marker:font-mono"
        >
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInline(item, `ol-${i}-${idx}`)}
            </li>
          ))}
        </ol>,
      );
      continue;
    }

    // Paragraph (gather contiguous non-special lines)
    const paraLines: string[] = [trimmed];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,3}\s|[-*•]\s|\d+\.\s|```|\$\$|-{3,}$)/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push(
      <p key={`p-${i}`} className="my-2 text-sm text-[var(--text-secondary)] leading-relaxed">
        {renderInline(paraLines.join(' '), `p-${i}`)}
      </p>,
    );
  }

  return <div className={`space-y-0.5 ${className}`}>{blocks}</div>;
}
