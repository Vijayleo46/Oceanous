import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Check, RotateCcw, X } from 'lucide-react';
import {
  PYQ_BANK,
  REPEATED_TRENDS,
  TOPIC_REVISION_SETS,
  type PyqQuestion,
} from '../../data/questions';
import { FORMULA_CARDS, type FormulaCategory } from '../../data/studyContent';
import { SSC_CHSL_SYLLABUS } from '../../data/syllabus';
import type { RevisionItemRecord, SubjectName } from '../../lib/firebase';

interface SubjectsPageProps {
  initialSubject?: SubjectName;
  revisionItems?: RevisionItemRecord[];
  onAttemptQuestion: (question: PyqQuestion, selectedIndex: number) => Promise<void>;
  onStartTopicTest: (subject: SubjectName, topicKeyword: string) => void;
}

const SUBJECTS: SubjectName[] = [
  'English',
  'Reasoning',
  'Quantitative Aptitude',
  'General Awareness',
];

const SUBJECT_TO_FORMULA_CAT: Record<SubjectName, FormulaCategory> = {
  'Quantitative Aptitude': 'Maths Formulas',
  English: 'English Grammar Rules',
  Reasoning: 'Reasoning Shortcuts',
  'General Awareness': 'Static GK Notes',
};

export function SubjectsPage({
  initialSubject = 'English',
  revisionItems = [],
  onAttemptQuestion,
  onStartTopicTest,
}: SubjectsPageProps) {
  const [activeSubject, setActiveSubject] = useState<SubjectName>(initialSubject);
  const [quizSeed, setQuizSeed] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  useEffect(() => {
    setActiveSubject(initialSubject);
  }, [initialSubject]);

  const subjectData = useMemo(() => {
    const syllabus = SSC_CHSL_SYLLABUS.find((s) => s.id === activeSubject);
    const highWeightTopics = (syllabus?.topics || []).filter((t) => t.weightage === 'High');

    const concepts = REPEATED_TRENDS.filter((t) => t.subject === activeSubject);

    const subjectQs = PYQ_BANK.filter((q) => q.subject === activeSubject);

    // Frequently Tested Question Types grouped by topic
    const typeMap: Record<
      string,
      { topic: string; maxRepeat: number; count: number; sampleQ: PyqQuestion }
    > = {};
    for (const q of subjectQs) {
      if (!typeMap[q.topic]) {
        typeMap[q.topic] = {
          topic: q.topic,
          maxRepeat: q.repeatFrequency,
          count: 1,
          sampleQ: q,
        };
      } else {
        typeMap[q.topic].count += 1;
        if (q.repeatFrequency > typeMap[q.topic].maxRepeat) {
          typeMap[q.topic].maxRepeat = q.repeatFrequency;
          typeMap[q.topic].sampleQ = q;
        }
      }
    }
    const frequentTypes = Object.values(typeMap)
      .sort((a, b) => b.maxRepeat - a.maxRepeat)
      .slice(0, 6);

    const formulaCategory = SUBJECT_TO_FORMULA_CAT[activeSubject];
    const formulaSheet = FORMULA_CARDS.filter((f) => f.category === formulaCategory);

    // Short Tricks from top recurring questions
    const shortTricks = [...subjectQs]
      .sort((a, b) => b.repeatFrequency - a.repeatFrequency)
      .slice(0, 6)
      .map((q) => ({
        id: q.id,
        topic: q.topic,
        shortcut: q.shortcut,
        rule: q.formulaOrRule,
      }));

    // Quick Notes (user notes for this subject + curated exam notes)
    const userNotes = revisionItems.filter(
      (n) => n.kind === 'note' && n.subject === activeSubject,
    );
    const quickNotes = formulaSheet.map((f) => ({
      id: f.id,
      title: f.title,
      note: f.examNote,
    }));

    // Topic Tests
    const topicSets = TOPIC_REVISION_SETS.filter((s) => s.subject === activeSubject);

    // 5-question Revision Quiz (rotating based on quizSeed)
    const sortedForQuiz = [...subjectQs].sort((a, b) => b.repeatFrequency - a.repeatFrequency);
    const offset = (quizSeed * 5) % Math.max(1, sortedForQuiz.length);
    const rotated = [...sortedForQuiz.slice(offset), ...sortedForQuiz.slice(0, offset)];
    const revisionQuiz = rotated.slice(0, 5);

    return {
      syllabus,
      highWeightTopics,
      concepts,
      frequentTypes,
      formulaSheet,
      shortTricks,
      userNotes,
      quickNotes,
      topicSets,
      revisionQuiz,
    };
  }, [activeSubject, revisionItems, quizSeed]);

  const quizScore = useMemo(() => {
    let correct = 0;
    let answered = 0;
    for (const q of subjectData.revisionQuiz) {
      if (quizAnswers[q.id] !== undefined) {
        answered++;
        if (quizAnswers[q.id] === q.correctIndex) correct++;
      }
    }
    return { correct, answered, total: subjectData.revisionQuiz.length };
  }, [subjectData.revisionQuiz, quizAnswers]);

  return (
    <div className="space-y-8 pb-10">
      {/* Header + 4-Subject Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
        <div>
          <p className="text-xs font-mono text-[var(--accent-gold-text)]">
            OCEANOUS · Subject Final Revision Hub
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight mt-1">
            {subjectData.syllabus?.officialTitle || activeSubject}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Focused exclusively on most important concepts, high-weightage topics, formula sheets, short tricks, topic tests, and rapid revision quizzes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 ocean-glass rounded-lg w-fit shrink-0">
          {SUBJECTS.map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => {
                setActiveSubject(subj);
                setQuizAnswers({});
              }}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeSubject === subj
                  ? 'ocean-btn-gold-active'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {subj}
            </button>
          ))}
        </div>
      </div>

      {/* 1. Most Important Concepts & 2. High-weightage Topics */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 ocean-glass rounded-[22px] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
            <h2 className="text-base font-semibold">1. Most Important Concepts</h2>
            <span className="text-xs font-mono text-[var(--accent-gold-text)]">2018–2025 Shifts</span>
          </div>
          {subjectData.concepts.length === 0 ? (
            <div className="space-y-3">
              {subjectData.frequentTypes.slice(0, 3).map((ft) => (
                <div key={ft.topic} className="pb-3 border-b border-[var(--border-hairline)] last:border-b-0">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span>{ft.topic}</span>
                    <span className="font-mono text-[var(--accent-gold-text)]">{ft.maxRepeat}×</span>
                  </div>
                  <p className="text-xs font-mono text-[var(--text-secondary)] mt-1">
                    {ft.sampleQ.formulaOrRule}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {subjectData.concepts.map((c) => (
                <div
                  key={c.id}
                  className="pb-3.5 border-b border-[var(--border-hairline)] last:border-b-0 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[var(--text-primary)]">
                      {c.concept}
                    </span>
                    <span className="text-xs font-mono text-[var(--accent-gold-text)] shrink-0">
                      {c.frequency2018to2025}× · {c.probability}
                    </span>
                  </div>
                  <p className="text-xs font-mono text-[var(--text-primary)]">{c.importantFormula}</p>
                  <p className="text-xs text-[var(--text-secondary)]">{c.examTip}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 ocean-glass rounded-[22px] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
            <h2 className="text-base font-semibold">2. High-Weightage Topics</h2>
            <span className="text-xs font-mono text-[var(--text-muted)]">
              Tier-1: {subjectData.syllabus?.tier1Questions} Qs / {subjectData.syllabus?.maxMarks} Marks
            </span>
          </div>
          <div className="divide-y divide-[var(--border-hairline)]">
            {subjectData.highWeightTopics.map((t) => (
              <div key={t.topic} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-sm font-medium text-[var(--text-primary)]">{t.topic}</div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {t.subtopics.join(' · ')}
                  </div>
                </div>
                <div className="text-right shrink-0 space-y-1">
                  <div className="text-xs font-mono text-[var(--accent-gold-text)]">
                    {t.avgQuestionsInTier1}
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartTopicTest(activeSubject, t.topic.split('&')[0].trim())}
                    className="text-xs text-[var(--text-primary)] hover:text-[var(--accent-gold-text)] underline underline-offset-4"
                  >
                    Practice
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Frequently Tested Question Types & 4. Quick Notes */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 ocean-glass rounded-[22px] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
            <h2 className="text-base font-semibold">3. Frequently Tested Question Types</h2>
            <span className="text-xs font-mono text-[var(--text-muted)]">Sorted by Frequency</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {subjectData.frequentTypes.map((ft) => (
              <button
                key={ft.topic}
                type="button"
                onClick={() => onStartTopicTest(activeSubject, ft.topic.split(' ')[0])}
                className="text-left p-4 rounded-xl border border-[var(--border-hairline)] hover:border-[var(--accent-gold)] bg-[var(--bg-surface)] transition-colors space-y-1.5"
              >
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-[var(--accent-gold-text)]">Tested {ft.maxRepeat}×</span>
                  <span className="text-[var(--text-muted)]">{ft.count} Core Qs</span>
                </div>
                <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                  {ft.topic}
                </div>
                <div className="text-xs text-[var(--text-secondary)] truncate">
                  {ft.sampleQ.formulaOrRule}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 ocean-glass rounded-[22px] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
            <h2 className="text-base font-semibold">4. Quick Notes</h2>
            <span className="text-xs font-mono text-[var(--text-muted)]">Last-Hour Reminders</span>
          </div>
          <div className="space-y-3">
            {subjectData.userNotes.map((un) => (
              <div key={un.id} className="pb-2.5 border-b border-[var(--border-hairline)] space-y-1">
                <div className="text-xs font-semibold text-[var(--accent-gold-text)]">
                  Saved Note · {un.title}
                </div>
                {un.content && (
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{un.content}</p>
                )}
              </div>
            ))}
            {subjectData.quickNotes.map((qn) => (
              <div
                key={qn.id}
                className="pb-2.5 border-b border-[var(--border-hairline)] last:border-b-0 space-y-1"
              >
                <div className="text-xs font-semibold text-[var(--text-primary)]">{qn.title}</div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{qn.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Short Formula Sheet & 6. Short Tricks */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 ocean-glass rounded-[22px] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
            <h2 className="text-base font-semibold">5. Short Formula / Rule Sheet</h2>
            <span className="text-xs font-mono text-[var(--accent-gold-text)]">
              {SUBJECT_TO_FORMULA_CAT[activeSubject]}
            </span>
          </div>
          <div className="space-y-3.5">
            {subjectData.formulaSheet.map((card) => (
              <div
                key={card.id}
                className="p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2"
              >
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-[var(--accent-gold-text)]">{card.topic}</span>
                </div>
                <div className="text-sm font-semibold text-[var(--text-primary)]">{card.title}</div>
                <pre className="text-xs font-mono whitespace-pre-wrap text-[var(--text-primary)] bg-[#FAF9F6] dark:bg-black/20 p-2.5 rounded-lg border border-[var(--border-hairline)]">
                  {card.formula}
                </pre>
                <div className="text-xs text-[var(--text-secondary)]">Example: {card.example}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 ocean-glass rounded-[22px] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
            <h2 className="text-base font-semibold">6. Short Tricks &amp; 15-Second Methods</h2>
            <span className="text-xs font-mono text-[var(--text-muted)]">Speed Multipliers</span>
          </div>
          <div className="divide-y divide-[var(--border-hairline)]">
            {subjectData.shortTricks.map((st) => (
              <div key={st.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                <div className="text-[11px] font-mono text-[var(--accent-gold-text)]">{st.topic}</div>
                <p className="text-xs font-medium text-[var(--text-primary)] leading-relaxed">
                  {st.shortcut}
                </p>
                <p className="text-[11px] font-mono text-[var(--text-muted)]">{st.rule}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Topic Test */}
      <section className="ocean-glass rounded-[22px] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
          <div>
            <h2 className="text-base font-semibold">7. Topic Tests</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Launch focused topic drills inside {activeSubject} with step-by-step after-answer review.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onStartTopicTest(activeSubject, '')}
            className="px-4 py-2 text-xs rounded-lg ocean-btn-gold inline-flex items-center gap-1.5"
          >
            All {activeSubject} Questions <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {subjectData.topicSets.map((ts) => (
            <div
              key={ts.id}
              className="p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-col justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="text-[11px] font-mono text-[var(--accent-gold-text)]">
                  {ts.tier1Yield} · {ts.sprintTarget}
                </div>
                <div className="text-sm font-semibold">{ts.title}</div>
              </div>
              <button
                type="button"
                onClick={() => onStartTopicTest(activeSubject, ts.searchKeyword)}
                className="w-fit px-3.5 py-1.5 text-xs rounded-lg ocean-btn-gold"
              >
                Start Topic Test
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 8. Revision Quiz (Instant 5-Q Interactive Check) */}
      <section className="ocean-glass-elevated rounded-[22px] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
          <div>
            <h2 className="text-base font-semibold">8. {activeSubject} Rapid Revision Quiz (5 Qs)</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Instant recall check on the highest-frequency concepts in {activeSubject}.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-[var(--accent-gold-text)] tabular-nums">
              Score: {quizScore.correct} / {quizScore.total} ({quizScore.answered} answered)
            </span>
            <button
              type="button"
              onClick={() => {
                setQuizSeed((s) => s + 1);
                setQuizAnswers({});
              }}
              className="px-3.5 py-1.5 text-xs rounded-lg ocean-btn-outline inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
              New 5-Q Quiz
            </button>
          </div>
        </div>

        <div className="space-y-5">
          {subjectData.revisionQuiz.map((q, idx) => {
            const picked = quizAnswers[q.id];
            const answered = picked !== undefined;
            return (
              <div
                key={q.id}
                className="pt-4 border-t border-[var(--border-hairline)] first:border-t-0 first:pt-0 space-y-3"
              >
                <div className="text-xs font-mono text-[var(--accent-gold-text)]">
                  Q{idx + 1} · {q.topic} · Repeated {q.repeatFrequency}×
                </div>
                <p className="text-sm sm:text-base font-medium leading-relaxed">{q.question}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt, oIdx) => {
                    const isPicked = picked === oIdx;
                    const isRight = oIdx === q.correctIndex;
                    let cls = 'border-[var(--border-hairline)] hover:border-[var(--accent-gold)]';
                    if (answered) {
                      if (isRight) cls = 'border-[#1E8E5A] bg-[#1E8E5A]/10';
                      else if (isPicked) cls = 'border-[#D64545] bg-[#D64545]/10';
                    }
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={async () => {
                          setQuizAnswers((prev) => ({ ...prev, [q.id]: oIdx }));
                          await onAttemptQuestion(q, oIdx);
                        }}
                        className={`text-left px-3.5 py-2.5 rounded-lg border text-xs transition-colors flex items-center justify-between gap-2 ${cls}`}
                      >
                        <span>
                          {String.fromCharCode(65 + oIdx)}. {opt}
                        </span>
                        {answered && isRight && <Check className="w-3.5 h-3.5 text-[#1E8E5A]" />}
                        {answered && isPicked && !isRight && (
                          <X className="w-3.5 h-3.5 text-[#D64545]" />
                        )}
                      </button>
                    );
                  })}
                </div>
                {answered && (
                  <div className="text-xs space-y-1 text-[var(--text-secondary)]">
                    <p>
                      <span className="font-semibold text-[var(--text-primary)]">Shortcut: </span>
                      {q.shortcut}
                    </p>
                    <p>{q.explanation}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
