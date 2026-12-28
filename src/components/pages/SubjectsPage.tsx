import { useEffect, useMemo, useState } from 'react';
import { Check, RotateCcw, Sparkles, X } from 'lucide-react';
import {
  getQuestionInsight,
  PYQ_BANK,
  REPEATED_TRENDS,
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

interface InlineAiExplanation {
  stepByStep: string[];
  shortcutTrick: string;
  formulaUsed: string;
  easierMethod: string;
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
  onAttemptQuestion,
  onStartTopicTest,
}: SubjectsPageProps) {
  const [activeSubject, setActiveSubject] = useState<SubjectName>(initialSubject);
  const [selectedQuizTopic, setSelectedQuizTopic] = useState<string>('All');
  const [quizSeed, setQuizSeed] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [aiExplainLoadingId, setAiExplainLoadingId] = useState<string | null>(null);
  const [aiExplainByQ, setAiExplainByQ] = useState<Record<string, InlineAiExplanation>>({});
  const [aiErrorByQ, setAiErrorByQ] = useState<Record<string, string>>({});

  useEffect(() => {
    setActiveSubject(initialSubject);
    setSelectedQuizTopic('All');
    setQuizAnswers({});
  }, [initialSubject]);

  const subjectData = useMemo(() => {
    const syllabus = SSC_CHSL_SYLLABUS.find((s) => s.id === activeSubject);
    const highWeightTopics = (syllabus?.topics || []).filter((t) => t.weightage === 'High');
    const concepts = REPEATED_TRENDS.filter((t) => t.subject === activeSubject);
    const subjectQs = PYQ_BANK.filter((q) => q.subject === activeSubject);

    // Frequently tested question patterns grouped by topic
    const patternMap: Record<
      string,
      { topic: string; maxRepeat: number; count: number; sampleQ: PyqQuestion }
    > = {};
    for (const q of subjectQs) {
      if (!patternMap[q.topic]) {
        patternMap[q.topic] = {
          topic: q.topic,
          maxRepeat: q.repeatFrequency,
          count: 1,
          sampleQ: q,
        };
      } else {
        patternMap[q.topic].count += 1;
        if (q.repeatFrequency > patternMap[q.topic].maxRepeat) {
          patternMap[q.topic].maxRepeat = q.repeatFrequency;
          patternMap[q.topic].sampleQ = q;
        }
      }
    }
    const frequentPatterns = Object.values(patternMap)
      .sort((a, b) => b.maxRepeat - a.maxRepeat)
      .slice(0, 6);

    const formulaCategory = SUBJECT_TO_FORMULA_CAT[activeSubject];
    const importantFormulas = FORMULA_CARDS.filter((f) => f.category === formulaCategory);

    // Short concept revision (condensed takeaways + shortcuts from highest-frequency patterns)
    const shortConceptRevision = [...subjectQs]
      .sort((a, b) => b.repeatFrequency - a.repeatFrequency)
      .slice(0, 5)
      .map((q) => ({
        id: q.id,
        topic: q.topic,
        summary: getQuestionInsight(q).conceptSummary,
        shortcut: q.shortcut,
      }));

    // Common mistakes (top exam traps to avoid)
    const commonMistakes = [...subjectQs]
      .sort((a, b) => b.repeatFrequency - a.repeatFrequency)
      .slice(0, 5)
      .map((q) => ({
        id: q.id,
        topic: q.topic,
        mistake: getQuestionInsight(q).commonMistake,
      }));

    const availableQuizTopics = Array.from(new Set(subjectQs.map((q) => q.topic)));

    const topicFilteredQs =
      selectedQuizTopic === 'All'
        ? subjectQs
        : subjectQs.filter((q) => q.topic === selectedQuizTopic);

    const sortedForQuiz = [...topicFilteredQs].sort(
      (a, b) => b.repeatFrequency - a.repeatFrequency,
    );
    const offset = (quizSeed * 5) % Math.max(1, sortedForQuiz.length);
    const rotated = [...sortedForQuiz.slice(offset), ...sortedForQuiz.slice(0, offset)];
    const revisionQuiz = rotated.slice(0, 5);

    return {
      syllabus,
      highWeightTopics,
      concepts,
      frequentPatterns,
      shortConceptRevision,
      importantFormulas,
      commonMistakes,
      availableQuizTopics,
      revisionQuiz,
    };
  }, [activeSubject, selectedQuizTopic, quizSeed]);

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

  const handleRequestAiExplain = async (q: PyqQuestion) => {
    setAiExplainLoadingId(q.id);
    setAiErrorByQ((prev) => ({ ...prev, [q.id]: '' }));
    try {
      const resp = await fetch('/api/ai/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: q.subject,
          question: `${q.question} (Correct option: ${q.options[q.correctIndex]}). Give a simple exam-ready explanation and shortcut.`,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'AI explanation unavailable.');
      }
      setAiExplainByQ((prev) => ({
        ...prev,
        [q.id]: {
          stepByStep: Array.isArray(data.stepByStep) ? data.stepByStep : [],
          shortcutTrick: data.shortcutTrick || q.shortcut,
          formulaUsed: data.formulaUsed || q.formulaOrRule,
          easierMethod: data.easierMethod || '',
        },
      }));
    } catch (err) {
      setAiErrorByQ((prev) => ({
        ...prev,
        [q.id]: err instanceof Error ? err.message : 'Unable to reach AI Coach.',
      }));
    } finally {
      setAiExplainLoadingId(null);
    }
  };

  return (
    <div className="space-y-8 pb-10">
      {/* Header + 4-Subject Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
        <div>
          <p className="text-xs font-mono text-[var(--accent-gold-text)]">
            Last 48 Hours · Subject High-Value Revision
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight mt-1">
            {subjectData.syllabus?.officialTitle || activeSubject}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            High-weightage trends, frequently tested patterns, short concept revision, important
            formulas, common mistakes, and topic-wise quizzes with AI explanation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 ocean-glass rounded-lg w-fit shrink-0">
          {SUBJECTS.map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => {
                setActiveSubject(subj);
                setSelectedQuizTopic('All');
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

      {/* 1. High-Weightage Concepts & 2. Frequently Tested Question Patterns */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 ocean-glass rounded-[22px] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
            <h2 className="text-base font-semibold">1. High-Weightage Concepts</h2>
            <span className="text-xs font-mono text-[var(--accent-gold-text)]">
              PYQ Trends (2018–2025)
            </span>
          </div>
          <div className="divide-y divide-[var(--border-hairline)]">
            {subjectData.highWeightTopics.map((t) => (
              <div
                key={t.topic}
                className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4"
              >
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
                    Drill Topic
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 ocean-glass rounded-[22px] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
            <h2 className="text-base font-semibold">2. Frequently Tested Question Patterns</h2>
            <span className="text-xs font-mono text-[var(--text-muted)]">Sorted by Frequency</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {subjectData.frequentPatterns.map((ft) => (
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
      </section>

      {/* 3. Short Concept Revision, 4. Important Formulas, 5. Common Mistakes */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 ocean-glass rounded-[22px] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
            <h2 className="text-base font-semibold">3. Short Concept Revision</h2>
            <span className="text-xs font-mono text-[var(--accent-gold-text)]">Quick Recall</span>
          </div>
          <div className="divide-y divide-[var(--border-hairline)]">
            {subjectData.shortConceptRevision.map((sc) => (
              <div key={sc.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                <div className="text-[11px] font-mono text-[var(--accent-gold-text)]">{sc.topic}</div>
                <p className="text-xs font-medium text-[var(--text-primary)] leading-relaxed">
                  {sc.summary}
                </p>
                <p className="text-[11px] text-[var(--text-secondary)]">Shortcut: {sc.shortcut}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 ocean-glass rounded-[22px] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
            <h2 className="text-base font-semibold">4. Important Formulas</h2>
            <span className="text-xs font-mono text-[var(--accent-gold-text)]">
              {SUBJECT_TO_FORMULA_CAT[activeSubject]}
            </span>
          </div>
          <div className="space-y-3.5">
            {subjectData.importantFormulas.map((card) => (
              <div
                key={card.id}
                className="p-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2"
              >
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  {card.title} · <span className="text-[var(--accent-gold-text)]">{card.topic}</span>
                </div>
                <pre className="text-xs font-mono whitespace-pre-wrap text-[var(--text-primary)] bg-[var(--bg-section)] dark:bg-black/20 p-3 rounded-xl border border-[var(--border-hairline)]">
                  {card.formula}
                </pre>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  Example: {card.example}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 ocean-glass rounded-[22px] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
            <h2 className="text-base font-semibold">5. Common Mistakes</h2>
            <span className="text-xs font-mono text-[#D64545]">Avoid −0.5 Traps</span>
          </div>
          <div className="divide-y divide-[var(--border-hairline)]">
            {subjectData.commonMistakes.map((cm) => (
              <div key={cm.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                <div className="text-[11px] font-mono text-[#D64545]">{cm.topic}</div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{cm.mistake}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Topic-Wise Revision Quiz & 7. AI Explanation After Every Answer */}
      <section className="ocean-glass-elevated rounded-[22px] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
          <div>
            <h2 className="text-base font-semibold">
              6. Topic-Wise Revision Quiz ({activeSubject})
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              One-click answer with instant breakdown and optional AI Coach deep explanation after
              every answer.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedQuizTopic}
              onChange={(e) => {
                setSelectedQuizTopic(e.target.value);
                setQuizAnswers({});
              }}
              aria-label="Filter quiz by topic"
              className="ocean-input rounded-lg px-3 py-1.5 text-xs"
            >
              <option value="All">All High-Yield Topics</option>
              {subjectData.availableQuizTopics.map((topic) => (
                <option key={topic} value={topic}>
                  {topic}
                </option>
              ))}
            </select>
            <span className="text-xs font-mono text-[var(--accent-gold-text)] tabular-nums">
              {quizScore.correct} / {quizScore.total} Correct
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
              Next Set
            </button>
          </div>
        </div>

        <div className="space-y-6">
          {subjectData.revisionQuiz.map((q, idx) => {
            const picked = quizAnswers[q.id];
            const answered = picked !== undefined;
            const insight = getQuestionInsight(q);
            const aiData = aiExplainByQ[q.id];
            const aiLoading = aiExplainLoadingId === q.id;
            const aiErr = aiErrorByQ[q.id];

            return (
              <div
                key={q.id}
                className="pt-5 border-t border-[var(--border-hairline)] first:border-t-0 first:pt-0 space-y-3"
              >
                <div className="text-xs font-mono text-[var(--accent-gold-text)]">
                  Q{idx + 1} · {q.topic} · Repeated {q.repeatFrequency}×
                </div>
                <p className="text-base font-medium leading-relaxed text-[var(--text-primary)]">
                  {q.question}
                </p>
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
                        className={`text-left px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm transition-colors flex items-center justify-between gap-2 ${cls}`}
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

                {/* 7. Instant Explanation + AI Deep Explanation After Every Answer */}
                {answered && (
                  <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`font-semibold ${
                          picked === q.correctIndex ? 'text-[#1E8E5A]' : 'text-[#D64545]'
                        }`}
                      >
                        {picked === q.correctIndex ? 'Correct (+2.0)' : 'Incorrect (−0.5)'} · Answer:{' '}
                        {String.fromCharCode(65 + q.correctIndex)}. {q.options[q.correctIndex]}
                      </span>
                      <button
                        type="button"
                        disabled={aiLoading}
                        onClick={() => void handleRequestAiExplain(q)}
                        className="px-3 py-1 rounded-lg ocean-btn-gold inline-flex items-center gap-1.5 text-[11px] disabled:opacity-50"
                      >
                        <Sparkles className="w-3 h-3" />
                        {aiLoading ? 'Generating AI Breakdown...' : 'AI Explain Simply'}
                      </button>
                    </div>

                    <p className="text-[var(--text-secondary)] leading-relaxed">
                      <span className="font-semibold text-[var(--text-primary)]">Explanation: </span>
                      {q.explanation}
                    </p>
                    <p className="text-[var(--accent-gold-text)] font-mono">
                      Shortcut: {q.shortcut}
                    </p>
                    <p className="text-[#D64545]">Common Mistake: {insight.commonMistake}</p>

                    {aiErr && <p className="text-[#D64545]">{aiErr}</p>}

                    {aiData && (
                      <div className="pt-2.5 border-t border-[var(--border-hairline)] space-y-1.5">
                        <div className="font-semibold text-[var(--accent-gold-text)] inline-flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5" /> AI Coach Breakdown
                        </div>
                        <ol className="list-decimal pl-4 space-y-1 text-[var(--text-secondary)]">
                          {aiData.stepByStep.map((s, sIdx) => (
                            <li key={sIdx}>{s}</li>
                          ))}
                        </ol>
                        {aiData.easierMethod && (
                          <p className="text-[var(--text-primary)]">
                            <span className="font-semibold">Easier Intuition: </span>
                            {aiData.easierMethod}
                          </p>
                        )}
                      </div>
                    )}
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
