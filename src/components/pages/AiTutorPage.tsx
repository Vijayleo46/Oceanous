import { useEffect, useMemo, useState } from 'react';
import { Check, Clock, Layers, Send, Sparkles, Timer, X } from 'lucide-react';
import { SSC_CHSL_SYLLABUS } from '../../data/syllabus';
import type { SubjectName, TutorChatRecord } from '../../lib/firebase';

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

interface AiTutorPageProps {
  initialPrompt?: { question: string; subject: string } | null;
  tutorHistory: TutorChatRecord[];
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
  onSaveTutorChat,
}: AiTutorPageProps) {
  const [activeTab, setActiveTab] = useState<'solver' | 'generator'>('solver');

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

  // Countdown timer for Timed Topic Quiz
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
        throw new Error(data.error || 'AI Tutor request failed.');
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
      setError(err instanceof Error ? err.message : 'Unable to reach AI Tutor.');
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
        throw new Error(data.error || 'Failed to generate syllabus practice set.');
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
      setGenError(err instanceof Error ? err.message : 'Unable to generate syllabus questions.');
    } finally {
      setGenLoading(false);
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
    <div className="space-y-6">
      <div className="pb-6 border-b border-[var(--border-hairline)] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-[var(--accent-gold-text)]">
            OCEANOUS · AI Doubt Mentor &amp; Curriculum Engine
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight mt-1">AI Tutor</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-2xl">
            Ask doubts for step-by-step solutions and 15-second shortcuts, or generate original
            syllabus-aligned practice sets and timed topic quizzes.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[var(--border-hairline)] p-1 bg-[var(--bg-surface)] self-start">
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
            Doubt Solver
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
            Syllabus Practice &amp; Topic Quiz
          </button>
        </div>
      </div>

      {activeTab === 'solver' ? (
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
              placeholder="Paste an SSC CHSL question, grammar doubt, or math concept..."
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
                {loading ? 'Solving...' : 'Explain with AI Tutor'}
              </button>
            </div>

            {error && <p className="text-xs text-[#D64545]">{error}</p>}
          </form>

          {result && (
            <div className="space-y-5">
              <div className="ocean-glass rounded-[22px] p-6 space-y-5">
                <div className="flex items-center gap-2 text-xs font-mono text-[var(--accent-gold-text)]">
                  <Sparkles className="w-4 h-4" />
                  Structured Solution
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
                    <div className="text-xs font-medium text-[#1E8E5A]">Shortcut Trick</div>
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
                    <div className="text-xs font-medium">Easier Method</div>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {result.easierMethod}
                    </p>
                  </div>
                </div>
              </div>

              {result.similarQuestions?.length > 0 && (
                <div className="ocean-glass rounded-[22px] p-6 space-y-4">
                  <h3 className="text-base font-semibold">Generated Similar Practice Questions</h3>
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
              <h2 className="text-base font-semibold">Saved Tutor Explanations</h2>
              <div className="space-y-3">
                {tutorHistory.slice(0, 6).map((item, idx) => (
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
      ) : (
        <div className="space-y-6">
          <form onSubmit={handleGenerateSet} className="ocean-glass rounded-[22px] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold">
                  Syllabus-Based Practice &amp; Topic Quiz Generator
                </h2>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Generates strictly original SSC CHSL Tier-1 MCQs aligned to official syllabus
                  topics (+2.0 / -0.5 marking).
                </p>
              </div>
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
                  Practice Set (Instant Feedback)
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
                    : 'Generate Practice Set'}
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
                      Submit Timed Quiz ({genScoreStats.attempted}/{genSet.questions.length})
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-6">
                {genSet.questions.map((q, qIdx) => {
                  const chosen = genAnswers[qIdx];
                  const reveal =
                    genMode === 'practice' ? chosen !== undefined : quizSubmitted;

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
                          Est. {q.timeRequiredSeconds}s · +2.0 / -0.5 marks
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
                              Step-by-Step:{' '}
                            </span>
                            {q.explanation}
                          </div>
                          <div className="text-[#1E8E5A]">
                            <span className="font-semibold">Shortcut Method: </span>
                            {q.shortcut}
                          </div>
                          {q.tags?.length > 0 && (
                            <div className="text-[var(--text-secondary)] font-mono pt-1">
                              Tags: {q.tags.join(' · ')}
                            </div>
                          )}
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
    </div>
  );
}
