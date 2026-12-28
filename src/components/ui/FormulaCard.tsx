import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy } from 'lucide-react';
import type { FormulaCardItem } from '../../data/studyContent';

interface FormulaCardProps {
  card: FormulaCardItem;
}

export function FormulaCard({ card }: FormulaCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${card.title}: ${card.formula}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="ocean-glass rounded-[22px] p-6 sm:p-7 flex flex-col justify-between gap-4 hover:border-[var(--accent-gold)] transition-colors"
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-mono text-[var(--accent-gold-text)]">
            {card.category} · {card.topic}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            aria-label={`Copy ${card.title}`}
            className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] inline-flex items-center gap-1"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#1E8E5A]" strokeWidth={1.5} />
            ) : (
              <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
            )}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        <h2 className="text-lg font-semibold">{card.title}</h2>

        <div className="p-4 rounded-[14px] ocean-input font-mono text-xs whitespace-pre-line leading-relaxed">
          {card.formula}
        </div>
      </div>

      <div className="space-y-1.5 text-xs pt-3 border-t border-[var(--border-hairline)]">
        <div className="text-[var(--text-secondary)]">
          <span className="font-medium text-[var(--text-primary)]">Example: </span>
          {card.example}
        </div>
        <div className="text-[var(--text-muted)]">{card.examNote}</div>
      </div>
    </motion.article>
  );
}
