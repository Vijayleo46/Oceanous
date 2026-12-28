import { useState } from 'react';
import { motion } from 'framer-motion';
import { Bot, CheckCircle2, ChevronDown, ChevronUp, XCircle } from 'lucide-react';
import type { PyqQuestion } from '../../data/questions';
import type { QuestionProgressRecord } from '../../lib/firebase';
import { BookmarkButton } from './BookmarkButton';

interface QuestionCardProps {
  question: PyqQuestion;
  progress?: QuestionProgressRecord;
  onAttemptQuestion: (question: PyqQuestion, selectedIndex: number) => Promise<void>;
  onToggleBookmark: (question: PyqQuestion) => Promise<void>;
  onToggleFavourite: (question: PyqQuestion) => Promise<void>;
  onAskAiTutor: (questionText: string, subject: string) => void;
}

export function QuestionCard({
  question: q,
  progress,
  onAttemptQuestion,
  onToggleBookmark,
  onToggleFavourite,
  onAskAiTutor,
}: QuestionCardProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(
    progress && progress.lastSelectedIndex >= 0 ? progress.lastSelectedIndex : null,
  );
  const [expanded, setExpanded] = useState(false);

  const selected =
    selectedIdx ??
    (progress && progress.lastSelectedIndex >= 0 ? progress.lastSelectedIndex : null);
  const isAnswered = selected !== null;
  const isCorrect = selected === q.correctIndex;

  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="ocean-glass rounded-[22px] p-6 sm:p-7 space-y-5 hover:border-[var(--border-strong)] transition-colors"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <div className="text-xs font-mono text-[var(--accent-gold-text)]">
            {q.subject} · {q.topic} · {q.year} · {q.difficulty}
          </div>
          <h2 className="text-base font-medium leading-relaxed font-sans">{q.question}</h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <BookmarkButton
            active={Boolean(progress?.bookmarked)}
            variant="bookmark"
            onClick={() => void onToggleBookmark(q)}
          />
          <BookmarkButton
            active={Boolean(progress?.favourite)}
            variant="favourite"
            onClick={() => void onToggleFavourite(q)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {q.options.map((opt, idx) => {
          const isPicked = selected === idx;
          const showCorrect = isAnswered && idx === q.correctIndex;
          const showWrong = isAnswered && isPicked && idx !== q.correctIndex;

          let optionCls =
            'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--accent-gold)] text-[var(--text-primary)]';
          if (showCorrect) {
            optionCls =
              'border-[#1E8E5A] bg-[#1E8E5A]/10 text-[#1E8E5A] font-medium';
          } else if (showWrong) {
            optionCls =
              'border-[#D64545] bg-[#D64545]/10 text-[#D64545] font-medium';
          }

          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setSelectedIdx(idx);
                setExpanded(true);
                void onAttemptQuestion(q, idx);
              }}
              className={`text-left px-4 py-3 rounded-[14px] border text-xs sm:text-sm transition-colors flex items-center justify-between gap-2 ${optionCls}`}
            >
              <span>
                <span className="font-mono text-xs mr-2 opacity-75">
                  ({String.fromCharCode(65 + idx)})
                </span>
                {opt}
              </span>
              {showCorrect && <CheckCircle2 className="w-4 h-4 shrink-0 text-[#1E8E5A]" strokeWidth={1.5} />}
              {showWrong && <XCircle className="w-4 h-4 shrink-0 text-[#D64545]" strokeWidth={1.5} />}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border-hairline)]">
        <div className="flex items-center gap-4 text-xs">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1"
          >
            {expanded ? (
              <ChevronUp className="w-3.5 h-3.5" strokeWidth={1.5} />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.5} />
            )}
            {expanded ? 'Hide Explanation' : 'View Explanation & Shortcut'}
          </button>

          {isAnswered && (
            <span className={`font-mono ${isCorrect ? 'text-[#1E8E5A]' : 'text-[#D64545]'}`}>
              {isCorrect ? 'Correct (+2.0)' : 'Incorrect (-0.5)'}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onAskAiTutor(q.question, q.subject)}
          className="px-3.5 py-1.5 rounded-[14px] ocean-btn-gold text-xs inline-flex items-center gap-1.5"
        >
          <Bot className="w-3.5 h-3.5" strokeWidth={1.5} />
          AI Explanation
        </button>
      </div>

      {expanded && (
        <div className="rounded-[16px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 space-y-2 text-xs leading-relaxed">
          <div>
            <span className="font-semibold text-[#1E8E5A]">
              Correct Answer: ({String.fromCharCode(65 + q.correctIndex)}) {q.options[q.correctIndex]}
            </span>
          </div>
          <p className="text-[var(--text-secondary)]">{q.explanation}</p>
          <p className="text-[var(--accent-gold-text)] font-mono">Shortcut: {q.shortcut}</p>
        </div>
      )}
    </motion.article>
  );
}
