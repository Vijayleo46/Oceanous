import { useEffect, useMemo, useState } from 'react';
import { Bot, Check, Clock, Layers, Send, Sparkles, Timer, X } from 'lucide-react';
import { PYQ_BANK } from '../../data/questions';
import { SSC_CHSL_SYLLABUS } from '../../data/syllabus';
import type { QuestionProgressRecord, SubjectName, TutorChatRecord } from '../../lib/firebase';

interface AiTutorResponse {
  stepByStep: string[];
  shortcutTrick: string;
  formulaUsed: string;
  easierMethod: string;
  similarQuestions: Array<{
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
}

interface GeneratedPracticeQuestion {
  subtopic: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  shortcut: string;
  timeRequiredSeconds: number;
  tags: string[];
}

interface GeneratedPracticeResponse {
  setTitle: string;
  questions: GeneratedPracticeQuestion[];
}

interface AiCoachPlan {
  diagnosis: string;
  topicsToRevise: Array<{
    subject: string;
    topic: string;
    priority: string;
    reason: string;
    targetQuestions: number;
  }>;
  dailyImprovementPlan: Array<{
    dayLabel: string;
    focus: string;
    actionItem: string;
    minutes: number;
  }>;
  practiceQuestions: Array<{
    subject: string;
    topic: string;
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
}

interface AiMistakeRecs {
  patternDiagnosis: string;
  recommendations: Array<{
    subject: string;
    topic: string;
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
    shortcut: string;
  }>;
}

interface AiTutorPageProps {
  initialPrompt?: { question: string; subject: string } | null;
  tutorHistory: TutorChatRecord[];
  progressMap?: Record<string, QuestionProgressRecord>;
  onSaveTutorChat: (entry: {
    subject: string;
    question: string;
    explanation: string;
    shortcutTrick: string;
  }) => Promise<void>;
}

const STARTER_PROMPTS = [
  {
    subject: 'Quantitative Aptitude',
    question: 'If x + 1/x = 4, find x⁴ + 1/x⁴ using the fastest exam shortcut.',
  },
  {
    subject: 'English',
    question:
      'Explain the difference between "No sooner...than" and "Hardly...when" for SSC CHSL Error Spotting.',
  },
  {
    subject: 'Reasoning',
    question:
      'How do I quickly solve 3-number set analogy questions like (6, 9, 45) in under 20 seconds?',
  },
  {
    subject: 'General Awareness',
    question: 'Give a memory trick for the 42nd, 44th, and 86th Constitutional Amendments.',
  },
];

function formatTimer(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function AiTutorPage({
  initialPrompt,
  tutorHistory,
  progressMap = {},
  onSaveTutorChat,
}: AiTutorPageProps) {
  const [activeTab, setActiveTab] = useState<'solver' | 'generator' | 'coach-plan'>('solver');

  // Doubt Solver state
  const [subject, setSubject] = useState(initialPrompt?.subject || 'Quantitative Aptitude');
  const [question, setQuestion] = useState(initialPrompt?.question || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiTutorResponse | null>(null);
  const [practiceAnswers, setPracticeAnswers] = useState<Record<number, number>>({});

  // Syllabus Practice & Topic Quiz Generator state
  const [genSubject, setGenSubject] = useState<SubjectName>('Quantitative Aptitude');
  const availableTopics = useMemo(
    () => SSC_CHSL_SYLLABUS.find((s) => s.id === genSubject)?.topics ?? [],
    [genSubject],
  );
  const [genTopic, setGenTopic] = useState<string>(
    SSC_CHSL_SYLLABUS.find((s) => s.id === 'Quantitative Aptitude')?.topics[0]?.topic || '',
  );
  const [genDifficulty, setGenDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [genMode, setGenMode] = useState<'practice' | 'quiz'>('practice');
  const [genCount, setGenCount] = useState<3 | 5>(3);
  const [genLoading, setGenLoading] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [genSet, setGenSet] = useState<GeneratedPracticeResponse | null>(null);
  const [genAnswers, setGenAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizSecondsLeft, setQuizSecondsLeft] = useState<number>(0);

  // Mistake Analysis & 48-Hour Personalized Revision Plan state
  const [planLoading, setPlanLoading] = useState(false);
  const [mistakeLoading, setMistakeLoading] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);
  const [coachPlan, setCoachPlan] = useState<AiCoachPlan | null>(null);
  const [coachRecs, setCoachRecs] = useState<AiMistakeRecs | null>(null);
  const [coachPlanAnswers, setCoachPlanAnswers] = useState<Record<number, number>>({});
  const [coachRecAnswers, setCoachRecAnswers] = useState<Record<number, number>>({});

  useEffect(() => {
    if (initialPrompt?.question) {
      setActiveTab('solver');
      setQuestion(initialPrompt.question);
      setSubject(initialPrompt.subject || 'Quantitative Aptitude');
    }
  }, [initialPrompt]);

  useEffect(() => {
    const firstTopic = availableTopics[0]?.topic || 'Mixed Syllabus';
    setGenTopic(firstTopic);
  }, [availableTopics]);

  useEffect(() => {
    if (activeTab !== 'generator' || genMode !== 'quiz' || !genSet || quizSubmitted) {
      return;
    }
    if (quizSecondsLeft <= 0) {
      setQuizSubmitted(true);
      return;
    }
    const timer = window.setInterval(() => {
      setQuizSecondsLeft((prev) => {
        if (prev <= 1) {
          setQuizSubmitted(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeTab, genMode, genSet, quizSubmitted, quizSecondsLeft]);

  const studentDiagnostics = useMemo(() => {
    const entries = Object.values(progressMap).filter((e) => e.attempts > 0);
    const wrongEntries = entries.filter((e) => e.lastWrong);

    const topicPerf: Record<
      string,
      { subject: string; topic: string; attempts: number; correct: number; wrongCount: number }
    > = {};
    for (const e of entries) {
      const key = `${e.subject}::${e.topic}`;
      if (!topicPerf[key]) {
        topicPerf[key] = {
          subject: e.subject,
          topic: e.topic,
          attempts: 0,
          correct: 0,
          wrongCount: 0,
        };
      }
      topicPerf[key].attempts += e.attempts;
      topicPerf[key].correct += e.correctCount;
      if (e.lastWrong) topicPerf[key].wrongCount += 1;
    }

    const wrongTopics = Object.values(topicPerf)
      .map((t) => ({ ...t, acc: Math.round((t.correct / t.attempts) * 100) }))
      .filter((t) => t.acc < 75 || t.wrongCount > 0)
      .sort((a, b) => a.acc - b.acc);

    const accuracyBySubject: Record<string, number> = {};
    for (const subj of ['Quantitative Aptitude', 'Reasoning', 'English', 'General Awareness']) {
      const subItems = entries.filter((e) => e.subject === subj);
      const att = subItems.reduce((a, b) => a + b.attempts, 0);
      const cor = subItems.reduce((a, b) => a + b.correctCount, 0);
      accuracyBySubject[subj] = att > 0 ? Math.round((cor / att) * 100) : 0;
    }

    const missedSummaries = wrongEntries.slice(0, 5).map((w) => {
      const match = PYQ_BANK.find((q) => q.id === w.questionId);
      return match
        ? `${match.subject} (${match.topic}): ${match.question}`
        : `${w.subject} (${w.topic})`;
    });

    return { wrongEntries, wrongTopics, accuracyBySubject, missedSummaries };
  }, [progressMap]);

  const askTutor = async (qText: string, subj: string) => {
    const trimmed = qText.trim();
    if (trimmed.length < 4) {
      setError('Please enter a question of at least 4 characters.');
      return;
    }
    setLoading(true);
    setError(null);
    setPracticeAnswers({});

    try {
      const resp = await fetch('/api/ai/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmed, subject: subj }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'AI Coach request failed.');
      }
      const typed = data as AiTutorResponse;
      setResult(typed);

      await onSaveTutorChat({
        subject: subj,
        question: trimmed,
        explanation: typed.stepByStep.join('\n'),
        shortcutTrick: typed.shortcutTrick,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI Coach.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void askTutor(question, subject);
  };

  const handleGenerateSet = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenLoading(true);
    setGenError(null);
    setGenSet(null);
    setGenAnswers({});
    setQuizSubmitted(false);

    try {
      const subjectLabel =
        SSC_CHSL_SYLLABUS.find((s) => s.id === genSubject)?.officialTitle || genSubject;
      const resp = await fetch('/api/ai/generate-practice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: subjectLabel,
          topic: genTopic,
          difficulty: genDifficulty,
          count: genCount,
          mode: genMode,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to generate practice questions.');
      }
      const typed = data as GeneratedPracticeResponse;
      setGenSet(typed);

      if (genMode === 'quiz') {
        const totalSecs = typed.questions.reduce(
          (sum, q) => sum + Math.max(25, Number(q.timeRequiredSeconds) || 40),
          0,
        );
        setQuizSecondsLeft(totalSecs);
      }
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Unable to generate questions.');
    } finally {
      setGenLoading(false);
    }
  };

  const handleCreate48HourPlan = async () => {
    setPlanLoading(true);
    setCoachError(null);
    setCoachPlanAnswers({});
    try {
      const payloadTopics =
        studentDiagnostics.wrongTopics.length > 0
          ? studentDiagnostics.wrongTopics.slice(0, 6)
          : [
              { subject: 'Quantitative Aptitude', topic: 'Algebra & Trigonometry', wrongCount: 2 },
              { subject: 'English', topic: 'Error Spotting & Active/Passive', wrongCount: 2 },
              { subject: 'Reasoning', topic: 'Number Analogy & Coding', wrongCount: 1 },
            ];

      const resp = await fetch('/api/ai/weak-area-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wrongTopics: payloadTopics,
          accuracyBySubject: studentDiagnostics.accuracyBySubject,
          daysRemaining: 2,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Unable to generate 48-hour plan.');
      setCoachPlan(data as AiCoachPlan);
    } catch (err) {
      setCoachError(err instanceof Error ? err.message : 'Unable to reach AI Coach.');
    } finally {
      setPlanLoading(false);
    }
  };

  const handleAnalyzeMistakes = async () => {
    setMistakeLoading(true);
    setCoachError(null);
    setCoachRecAnswers({});
    try {
      const resp = await fetch('/api/ai/similar-recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          missedQuestions:
            studentDiagnostics.missedSummaries.length > 0
              ? studentDiagnostics.missedSummaries
              : ['Algebraic reciprocal powers and conditional grammar pairs'],
          weakTopics: studentDiagnostics.wrongTopics.slice(0, 4),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Unable to analyze mistakes.');
      setCoachRecs(data as AiMistakeRecs);
    } catch (err) {
      setCoachError(err instanceof Error ? err.message : 'Unable to reach AI Coach.');
    } finally {
      setMistakeLoading(false);
    }
  };

  const genScoreStats = useMemo(() => {
    if (!genSet) {
      return { attempted: 0, correct: 0, wrong: 0, marks: 0, maxMarks: 0 };
    }
    let attempted = 0;
    let correct = 0;
    let wrong = 0;
    genSet.questions.forEach((q, idx) => {
      const chosen = genAnswers[idx];
      if (chosen !== undefined) {
        attempted += 1;
        if (chosen === q.correctIndex) correct += 1;
        else wrong += 1;
      }
    });
    const marks = correct * 2 - wrong * 0.5;
    const maxMarks = genSet.questions.length * 2;
    return { attempted, correct, wrong, marks, maxMarks };
  }, [genSet, genAnswers]);

  return (
    <div className="space-y-6 pb-10">
      <div className="pb-6 border-b border-[var(--border-hairline)] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-[var(--accent-gold-text)]">
            Last 48 Hours · Intelligent Revision Engine
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight mt-1">
            AI Coach
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-2xl">
            Explain concepts simply, learn shortcut methods, generate original practice questions,
            analyze mistakes, and build personalized 48-hour revision plans.
          </p>
        </div>

        <div className="inline-flex flex-wrap rounded-lg border border-[var(--border-hairline)] p-1 bg-[var(--bg-surface)] self-start gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('solver')}
            className={`px-3.5 py-1.5 text-xs rounded-md transition-colors inline-flex items-center gap-1.5 ${
              activeTab === 'solver'
                ? 'ocean-btn-gold-active font-medium'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Explain &amp; Shortcuts
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('generator')}
            className={`px-3.5 py-1.5 text-xs rounded-md transition-colors inline-flex items-center gap-1.5 ${
              activeTab === 'generator'
                ? 'ocean-btn-gold-active font-medium'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Generate Practice
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('coach-plan')}
            className={`px-3.5 py-1.5 text-xs rounded-md transition-colors inline-flex items-center gap-1.5 ${
              activeTab === 'coach-plan'
                ? 'ocean-btn-gold-active font-medium'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            Mistake Analysis &amp; 48h Plan
          </button>
        </div>
      </div>

      {activeTab === 'solver' && (
        <>
          <form onSubmit={handleSubmit} className="ocean-glass rounded-[22px] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="text-xs font-medium text-[var(--text-secondary)]">
                Subject Context
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="ocean-input rounded-lg px-3 py-1.5 text-xs"
              >
                <option value="Quantitative Aptitude">Quantitative Aptitude</option>
                <option value="Reasoning">General Intelligence &amp; Reasoning</option>
                <option value="English">English</option>
                <option value="General Awareness">General Awareness</option>
              </select>
            </div>

            <textarea
              rows={3}
              maxLength={1500}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Paste any SSC CHSL question, concept, or formula doubt..."
              className="w-full ocean-input rounded-lg px-4 py-3 text-sm resize-y"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-3">
                {STARTER_PROMPTS.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setSubject(item.subject);
                      setQuestion(item.question);
                      void askTutor(item.question, item.subject);
                    }}
                    className="text-xs text-[var(--text-secondary)] hover:text-[var(--accent-gold-text)] underline underline-offset-4"
                  >
                    Try: {item.subject}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 text-xs rounded-lg ocean-btn-gold disabled:opacity-50 inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                {loading ? 'Solving...' : 'Explain with AI Coach'}
              </button>
            </div>

            {error && <p className="text-xs text-[#D64545]">{error}</p>}
          </form>

          {result && (
            <div className="space-y-5">
              <div className="ocean-glass rounded-[22px] p-6 space-y-5">
                <div className="flex items-center gap-2 text-xs font-mono text-[var(--accent-gold-text)]">
                  <Sparkles className="w-4 h-4" />
                  Simple Concept Breakdown &amp; Shortcut
                </div>

                <div className="space-y-2">
                  <h2 className="text-sm font-semibold">Step-by-Step Explanation</h2>
                  <ol className="space-y-2 list-decimal pl-5 text-sm text-[var(--text-secondary)] leading-relaxed">
                    {result.stepByStep.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-[var(--border-hairline)]">
                  <div className="space-y-1">
                    <div className="text-xs font-medium text-[#1E8E5A]">Shortcut Method</div>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {result.shortcutTrick}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <div className="text-xs font-medium text-[var(--accent-gold-text)]">
                      Formula / Rule
                    </div>
                    <p className="text-xs font-mono leading-relaxed">{result.formulaUsed}</p>
                  </div>
                  <div className="space-y-1">
                    <div className="text-xs font-medium">Simple Intuition</div>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {result.easierMethod}
                    </p>
                  </div>
                </div>
              </div>

              {result.similarQuestions?.length > 0 && (
                <div className="ocean-glass rounded-[22px] p-6 space-y-4">
                  <h3 className="text-base font-semibold">Practice Similar Questions</h3>
                  <div className="space-y-5">
                    {result.similarQuestions.map((sq, qIdx) => {
                      const chosen = practiceAnswers[qIdx];
                      const answered = chosen !== undefined;
                      return (
                        <div
                          key={qIdx}
                          className="pt-4 border-t border-[var(--border-hairline)] first:border-t-0 first:pt-0 space-y-3"
                        >
                          <p className="text-sm font-medium">
                            {qIdx + 1}. {sq.prompt}
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {sq.options.map((opt, optIdx) => {
                              const isChosen = chosen === optIdx;
                              const isRight = optIdx === sq.correctIndex;
                              let cls =
                                'border-[var(--border-hairline)] hover:border-[var(--accent-gold)]';
                              if (answered) {
                                if (isRight) cls = 'border-[#1E8E5A] bg-[#1E8E5A]/10';
                                else if (isChosen) cls = 'border-[#D64545] bg-[#D64545]/10';
                              }
                              return (
                                <button
                                  key={optIdx}
                                  type="button"
                                  onClick={() =>
                                    setPracticeAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                                  }
                                  className={`text-left px-3.5 py-2.5 rounded-lg border text-xs transition-colors flex items-center justify-between gap-2 ${cls}`}
                                >
                                  <span>
                                    {String.fromCharCode(65 + optIdx)}. {opt}
                                  </span>
                                  {answered && isRight && (
                                    <Check className="w-3.5 h-3.5 text-[#1E8E5A]" />
                                  )}
                                  {answered && isChosen && !isRight && (
                                    <X className="w-3.5 h-3.5 text-[#D64545]" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                          {answered && (
                            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                              {sq.explanation}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {tutorHistory.length > 0 && (
            <div className="ocean-glass rounded-[22px] p-6 space-y-4">
              <h2 className="text-base font-semibold">Saved Coach Notes</h2>
              <div className="space-y-3">
                {tutorHistory.slice(0, 5).map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="pt-3 border-t border-[var(--border-hairline)] first:border-t-0 first:pt-0 space-y-1.5"
                  >
                    <div className="text-xs text-[var(--accent-gold-text)] font-mono">
                      {item.subject}
                    </div>
                    <div className="text-sm font-medium">{item.question}</div>
                    {item.shortcutTrick && (
                      <div className="text-xs text-[var(--text-secondary)]">
                        Shortcut: {item.shortcutTrick}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {activeTab === 'generator' && (
        <div className="space-y-6">
          <form onSubmit={handleGenerateSet} className="ocean-glass rounded-[22px] p-6 space-y-5">
            <div>
              <h2 className="text-base font-semibold">
                Generate Original SSC CHSL Practice Questions
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Ethical AI-generated questions aligned strictly to official SSC CHSL syllabus
                (+2.0 / −0.5).
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs text-[var(--text-secondary)]">Subject</label>
                <select
                  value={genSubject}
                  onChange={(e) => setGenSubject(e.target.value as SubjectName)}
                  className="w-full ocean-input rounded-lg px-3 py-2 text-xs"
                >
                  {SSC_CHSL_SYLLABUS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.officialTitle}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5 lg:col-span-2">
                <label className="text-xs text-[var(--text-secondary)]">Official Topic</label>
                <select
                  value={genTopic}
                  onChange={(e) => setGenTopic(e.target.value)}
                  className="w-full ocean-input rounded-lg px-3 py-2 text-xs"
                >
                  {availableTopics.map((t) => (
                    <option key={t.topic} value={t.topic}>
                      {t.topic} ({t.avgQuestionsInTier1})
                    </option>
                  ))}
                  <option value="Mixed Syllabus">Mixed Syllabus (All Topics)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-[var(--text-secondary)]">Difficulty</label>
                <select
                  value={genDifficulty}
                  onChange={(e) => setGenDifficulty(e.target.value as 'Easy' | 'Medium' | 'Hard')}
                  className="w-full ocean-input rounded-lg px-3 py-2 text-xs"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-[var(--text-secondary)]">Questions</label>
                <select
                  value={genCount}
                  onChange={(e) => setGenCount(Number(e.target.value) as 3 | 5)}
                  className="w-full ocean-input rounded-lg px-3 py-2 text-xs"
                >
                  <option value={3}>3 Questions</option>
                  <option value={5}>5 Questions</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[var(--border-hairline)]">
              <div className="flex items-center gap-2">
                <span className="text-xs text-[var(--text-secondary)] mr-1">Mode:</span>
                <button
                  type="button"
                  onClick={() => setGenMode('practice')}
                  className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${
                    genMode === 'practice'
                      ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-soft)] text-[var(--accent-gold-text)] font-medium'
                      : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
                  }`}
                >
                  Practice Set
                </button>
                <button
                  type="button"
                  onClick={() => setGenMode('quiz')}
                  className={`px-3 py-1.5 text-xs rounded-lg border transition-colors inline-flex items-center gap-1.5 ${
                    genMode === 'quiz'
                      ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-soft)] text-[var(--accent-gold-text)] font-medium'
                      : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
                  }`}
                >
                  <Timer className="w-3.5 h-3.5" />
                  Timed Topic Quiz
                </button>
              </div>

              <button
                type="submit"
                disabled={genLoading}
                className="px-5 py-2 text-xs rounded-lg ocean-btn-gold disabled:opacity-50 inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {genLoading
                  ? 'Generating Original Set...'
                  : genMode === 'quiz'
                    ? 'Start Timed Topic Quiz'
                    : 'Generate Practice Questions'}
              </button>
            </div>

            {genError && <p className="text-xs text-[#D64545]">{genError}</p>}
          </form>

          {genSet && (
            <div className="ocean-glass rounded-[22px] p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
                <div>
                  <div className="text-xs font-mono text-[var(--accent-gold-text)]">
                    {genSubject} · {genTopic} · {genDifficulty}
                  </div>
                  <h3 className="text-lg font-semibold mt-0.5">{genSet.setTitle}</h3>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs">
                  {genMode === 'quiz' && (
                    <div
                      className={`font-mono px-3 py-1.5 rounded-lg border inline-flex items-center gap-1.5 ${
                        quizSecondsLeft <= 30 && !quizSubmitted
                          ? 'border-[#D64545]/60 text-[#D64545]'
                          : 'border-[var(--border-hairline)] text-[var(--accent-gold-text)]'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      {quizSubmitted ? 'Quiz Finished' : formatTimer(quizSecondsLeft)}
                    </div>
                  )}

                  {(genMode === 'practice' || quizSubmitted) && (
                    <div className="font-mono text-xs text-[var(--text-secondary)]">
                      Score:{' '}
                      <span
                        className={
                          genScoreStats.marks >= 0
                            ? 'text-[#1E8E5A] font-semibold'
                            : 'text-[#D64545] font-semibold'
                        }
                      >
                        {genScoreStats.marks.toFixed(1)} / {genScoreStats.maxMarks}
                      </span>{' '}
                      · {genScoreStats.correct} right · {genScoreStats.wrong} wrong
                    </div>
                  )}

                  {genMode === 'quiz' && !quizSubmitted && (
                    <button
                      type="button"
                      onClick={() => setQuizSubmitted(true)}
                      className="px-4 py-1.5 text-xs rounded-lg ocean-btn-gold font-medium"
                    >
                      Submit Quiz ({genScoreStats.attempted}/{genSet.questions.length})
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-6">
                {genSet.questions.map((q, qIdx) => {
                  const chosen = genAnswers[qIdx];
                  const reveal = genMode === 'practice' ? chosen !== undefined : quizSubmitted;

                  return (
                    <div
                      key={qIdx}
                      className="pt-5 border-t border-[var(--border-hairline)] first:border-t-0 first:pt-0 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                        <span className="font-mono text-[var(--accent-gold-text)]">
                          Q{qIdx + 1} · {q.subtopic}
                        </span>
                        <span className="font-mono">
                          Target {q.timeRequiredSeconds}s · +2.0 / −0.5
                        </span>
                      </div>

                      <p className="text-sm font-medium leading-relaxed">{q.prompt}</p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {q.options.map((opt, optIdx) => {
                          const isChosen = chosen === optIdx;
                          const isRight = optIdx === q.correctIndex;

                          let cls =
                            'border-[var(--border-hairline)] hover:border-[var(--accent-gold)]';
                          if (reveal) {
                            if (isRight) cls = 'border-[#1E8E5A] bg-[#1E8E5A]/10';
                            else if (isChosen) cls = 'border-[#D64545] bg-[#D64545]/10';
                          } else if (isChosen) {
                            cls = 'border-[var(--accent-gold)] bg-[var(--accent-gold-soft)]';
                          }

                          return (
                            <button
                              key={optIdx}
                              type="button"
                              disabled={genMode === 'quiz' && quizSubmitted}
                              onClick={() =>
                                setGenAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                              }
                              className={`text-left px-3.5 py-2.5 rounded-lg border text-xs transition-colors flex items-center justify-between gap-2 ${cls}`}
                            >
                              <span>
                                {String.fromCharCode(65 + optIdx)}. {opt}
                              </span>
                              {reveal && isRight && <Check className="w-3.5 h-3.5 text-[#1E8E5A]" />}
                              {reveal && isChosen && !isRight && (
                                <X className="w-3.5 h-3.5 text-[#D64545]" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {reveal && (
                        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-2 text-xs">
                          <div className="text-[var(--text-secondary)] leading-relaxed">
                            <span className="font-semibold text-[var(--text-primary)]">
                              Explanation:{' '}
                            </span>
                            {q.explanation}
                          </div>
                          <div className="text-[#1E8E5A]">
                            <span className="font-semibold">Shortcut Method: </span>
                            {q.shortcut}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'coach-plan' && (
        <div className="space-y-6">
          <div className="ocean-glass rounded-[22px] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
              <div>
                <h2 className="text-base font-semibold">
                  Mistake Analysis &amp; Personalized 48-Hour Revision Plan
                </h2>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Analyzes your {studentDiagnostics.wrongEntries.length} active mistakes and weak
                  topics to generate targeted revision priorities.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={mistakeLoading}
                  onClick={handleAnalyzeMistakes}
                  className="px-4 py-2 text-xs rounded-lg ocean-btn-outline disabled:opacity-50 inline-flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#C6A769]" strokeWidth={1.35} />
                  {mistakeLoading ? 'Analyzing Mistakes...' : 'Analyze Mistakes'}
                </button>
                <button
                  type="button"
                  disabled={planLoading}
                  onClick={handleCreate48HourPlan}
                  className="px-4 py-2 text-xs rounded-lg ocean-btn-gold disabled:opacity-50 inline-flex items-center gap-1.5"
                >
                  <Bot className="w-3.5 h-3.5" />
                  {planLoading ? 'Building 48h Plan...' : 'Create 48-Hour Plan'}
                </button>
              </div>
            </div>

            {coachError && <p className="text-xs text-[#D64545]">{coachError}</p>}

            {!coachPlan && !coachRecs && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2">
                  <div className="font-semibold text-[var(--accent-gold-text)]">
                    Current Weak Topic Snapshot
                  </div>
                  {studentDiagnostics.wrongTopics.length === 0 ? (
                    <p className="text-[var(--text-secondary)]">
                      No weak topics flagged yet — click Analyze Mistakes or Create 48-Hour Plan to
                      generate a high-yield blueprint.
                    </p>
                  ) : (
                    studentDiagnostics.wrongTopics.slice(0, 4).map((t) => (
                      <div key={`${t.subject}-${t.topic}`} className="flex justify-between">
                        <span>
                          {t.topic} ({t.subject})
                        </span>
                        <span className="font-mono text-[#D64545]">{t.acc}%</span>
                      </div>
                    ))
                  )}
                </div>
                <div className="p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2">
                  <div className="font-semibold text-[#1E8E5A]">Subject Accuracy Baseline</div>
                  {Object.entries(studentDiagnostics.accuracyBySubject).map(([subj, acc]) => (
                    <div key={subj} className="flex justify-between">
                      <span>{subj}</span>
                      <span className="font-mono">{acc}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {coachRecs && (
              <div className="space-y-4 pt-2">
                <div className="p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs space-y-1">
                  <div className="font-semibold text-[var(--accent-gold-text)]">
                    Root-Cause Mistake Diagnosis
                  </div>
                  <p className="text-[var(--text-secondary)] leading-relaxed">
                    {coachRecs.patternDiagnosis}
                  </p>
                </div>

                <div className="space-y-4">
                  {coachRecs.recommendations.map((rec, idx) => {
                    const picked = coachRecAnswers[idx];
                    const answered = picked !== undefined;
                    return (
                      <div
                        key={idx}
                        className="p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2.5 text-xs"
                      >
                        <div className="font-mono text-[var(--accent-gold-text)]">
                          Repair Q{idx + 1} · {rec.subject} · {rec.topic}
                        </div>
                        <p className="text-sm font-medium">{rec.prompt}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {rec.options.map((opt, oIdx) => (
                            <button
                              key={oIdx}
                              type="button"
                              onClick={() =>
                                setCoachRecAnswers((prev) => ({ ...prev, [idx]: oIdx }))
                              }
                              className={`text-left px-3 py-2 rounded-lg border transition-colors ${
                                answered
                                  ? oIdx === rec.correctIndex
                                    ? 'border-[#1E8E5A] bg-[#1E8E5A]/10'
                                    : picked === oIdx
                                      ? 'border-[#D64545] bg-[#D64545]/10'
                                      : 'border-[var(--border-hairline)] opacity-60'
                                  : 'border-[var(--border-hairline)] hover:border-[var(--accent-gold)]'
                              }`}
                            >
                              {String.fromCharCode(65 + oIdx)}. {opt}
                            </button>
                          ))}
                        </div>
                        {answered && (
                          <div className="space-y-1 text-[var(--text-secondary)] pt-1">
                            <p>{rec.explanation}</p>
                            <p className="font-mono text-[#1E8E5A]">Shortcut: {rec.shortcut}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {coachPlan && (
              <div className="space-y-5 pt-2">
                <div className="p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs space-y-1">
                  <div className="font-semibold text-[var(--accent-gold-text)]">
                    Personalized 48-Hour Strategy
                  </div>
                  <p className="text-[var(--text-secondary)] leading-relaxed">
                    {coachPlan.diagnosis}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-2">
                    <div className="font-semibold">Recommended Revision Topics</div>
                    {coachPlan.topicsToRevise.map((t, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-1"
                      >
                        <div className="flex justify-between font-medium">
                          <span>{t.topic}</span>
                          <span className="font-mono text-[var(--accent-gold-text)]">
                            {t.priority} · {t.targetQuestions} Qs
                          </span>
                        </div>
                        <p className="text-[var(--text-secondary)]">{t.reason}</p>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <div className="font-semibold">Time-Blocked Execution Schedule</div>
                    {coachPlan.dailyImprovementPlan.map((d, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-1"
                      >
                        <div className="flex justify-between font-medium">
                          <span>
                            {d.dayLabel} · {d.focus}
                          </span>
                          <span className="font-mono text-[var(--accent-gold-text)]">
                            {d.minutes} min
                          </span>
                        </div>
                        <p className="text-[var(--text-secondary)]">{d.actionItem}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {coachPlan.practiceQuestions?.length > 0 && (
                  <div className="space-y-3 pt-2 border-t border-[var(--border-hairline)]">
                    <div className="text-xs font-semibold">Targeted Drill Set</div>
                    {coachPlan.practiceQuestions.map((pq, idx) => {
                      const picked = coachPlanAnswers[idx];
                      const answered = picked !== undefined;
                      return (
                        <div
                          key={idx}
                          className="p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2 text-xs"
                        >
                          <div className="font-mono text-[var(--accent-gold-text)]">
                            {pq.subject} · {pq.topic}
                          </div>
                          <p className="text-sm font-medium">{pq.prompt}</p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {pq.options.map((opt, oIdx) => (
                              <button
                                key={oIdx}
                                type="button"
                                onClick={() =>
                                  setCoachPlanAnswers((prev) => ({ ...prev, [idx]: oIdx }))
                                }
                                className={`text-left px-3 py-2 rounded-lg border transition-colors ${
                                  answered
                                    ? oIdx === pq.correctIndex
                                      ? 'border-[#1E8E5A] bg-[#1E8E5A]/10'
                                      : picked === oIdx
                                        ? 'border-[#D64545] bg-[#D64545]/10'
                                        : 'border-[var(--border-hairline)] opacity-60'
                                    : 'border-[var(--border-hairline)] hover:border-[var(--accent-gold)]'
                                }`}
                              >
                                {String.fromCharCode(65 + oIdx)}. {opt}
                              </button>
                            ))}
                          </div>
                          {answered && (
                            <p className="text-[var(--text-secondary)] pt-1">{pq.explanation}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
