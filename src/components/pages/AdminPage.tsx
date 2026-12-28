import { useState } from 'react';
import { Lock, Plus, Shield, Trash2 } from 'lucide-react';
import {
  createCustomCurrentAffair,
  createCustomQuestion,
  deleteCustomCurrentAffair,
  deleteCustomQuestion,
  type CustomCurrentAffairRecord,
  type CustomQuestionRecord,
  type SubjectName,
} from '../../lib/firebase';
import type { NavPage } from '../../types/navigation';

interface AdminPageProps {
  isAuthenticated: boolean;
  isAdmin: boolean;
  userId: string | null;
  customQuestions: CustomQuestionRecord[];
  customCurrentAffairs: CustomCurrentAffairRecord[];
  onRefreshCustomContent: () => Promise<void>;
  onNavigate: (page: NavPage) => void;
}

export function AdminPage({
  isAuthenticated,
  isAdmin,
  userId,
  customQuestions,
  customCurrentAffairs,
  onRefreshCustomContent,
  onNavigate,
}: AdminPageProps) {
  const [tab, setTab] = useState<'questions' | 'affairs'>('questions');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Question form state
  const [subject, setSubject] = useState<SubjectName>('Quantitative Aptitude');
  const [topic, setTopic] = useState('Trigonometry');
  const [year, setYear] = useState(2025);
  const [difficulty, setDifficulty] = useState<'Easy' | 'Moderate' | 'Challenging'>('Moderate');
  const [questionText, setQuestionText] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctIndex, setCorrectIndex] = useState(0);
  const [explanation, setExplanation] = useState('');
  const [shortcut, setShortcut] = useState('');

  // Current affairs form state
  const [month, setMonth] = useState('March 2026');
  const [category, setCategory] = useState<CustomCurrentAffairRecord['category']>('Schemes');
  const [caTitle, setCaTitle] = useState('');
  const [caSummary, setCaSummary] = useState('');
  const [caOneLiner, setCaOneLiner] = useState('');
  const [caExamAngle, setCaExamAngle] = useState('');

  if (!isAuthenticated || !isAdmin || !userId) {
    return (
      <div className="max-w-xl mx-auto ocean-glass rounded-[24px] p-8 text-center space-y-4">
        <Lock className="w-8 h-8 text-[#C6A769] mx-auto" strokeWidth={1.35} />
        <h1 className="text-xl font-semibold">Admin Studio Protected</h1>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          Content publishing to official practice banks and current affairs capsules requires verified administrator credentials.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="px-5 py-2.5 text-xs rounded-xl ocean-btn-gold"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await createCustomQuestion(userId, {
        subject,
        topic,
        year,
        difficulty,
        question: questionText,
        options: [optA, optB, optC, optD],
        correctIndex,
        explanation,
        shortcut,
        published: true,
      });
      setQuestionText('');
      setOptA('');
      setOptB('');
      setOptC('');
      setOptD('');
      setExplanation('');
      setShortcut('');
      await onRefreshCustomContent();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish question.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddAffair = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await createCustomCurrentAffair(userId, {
        month,
        category,
        title: caTitle,
        summary: caSummary,
        oneLiner: caOneLiner,
        examAngle: caExamAngle,
        published: true,
      });
      setCaTitle('');
      setCaSummary('');
      setCaOneLiner('');
      setCaExamAngle('');
      await onRefreshCustomContent();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish current affairs capsule.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
        <div className="space-y-1">
          <p className="text-xs font-mono text-[var(--accent-gold-text)] inline-flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5" /> Curriculum &amp; Capsule Publisher
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold">Admin Content Studio</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Publish verified SSC CHSL practice questions and current affairs capsules directly to Firestore.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {(['questions', 'affairs'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-4 py-2 text-xs rounded-lg transition-colors ${
                tab === t ? 'ocean-btn-gold-active' : 'ocean-btn-outline'
              }`}
            >
              {t === 'questions'
                ? `Practice Questions (${customQuestions.length})`
                : `Current Affairs (${customCurrentAffairs.length})`}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="text-xs text-[#D64545]">{error}</p>}

      {tab === 'questions' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleAddQuestion} className="lg:col-span-6 ocean-glass rounded-[22px] p-6 space-y-4">
            <h2 className="text-base font-semibold">Publish Official-Pattern Question</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value as SubjectName)}
                className="ocean-input rounded-lg px-3 py-2"
              >
                <option value="English">English</option>
                <option value="Reasoning">Reasoning</option>
                <option value="Quantitative Aptitude">Quantitative Aptitude</option>
                <option value="General Awareness">General Awareness</option>
              </select>
              <input
                type="text"
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Topic"
                className="ocean-input rounded-lg px-3 py-2"
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  min={2018}
                  max={2026}
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="w-20 ocean-input rounded-lg px-2 py-2 font-mono"
                />
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as 'Easy' | 'Moderate' | 'Challenging')}
                  className="flex-1 ocean-input rounded-lg px-2 py-2"
                >
                  <option value="Easy">Easy</option>
                  <option value="Moderate">Moderate</option>
                  <option value="Challenging">Challenging</option>
                </select>
              </div>
            </div>

            <textarea
              required
              minLength={5}
              rows={3}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="Enter complete SSC CHSL question prompt..."
              className="w-full ocean-input rounded-lg px-3 py-2 text-xs"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <input
                type="text"
                required
                value={optA}
                onChange={(e) => setOptA(e.target.value)}
                placeholder="Option A"
                className="ocean-input rounded-lg px-3 py-2"
              />
              <input
                type="text"
                required
                value={optB}
                onChange={(e) => setOptB(e.target.value)}
                placeholder="Option B"
                className="ocean-input rounded-lg px-3 py-2"
              />
              <input
                type="text"
                required
                value={optC}
                onChange={(e) => setOptC(e.target.value)}
                placeholder="Option C"
                className="ocean-input rounded-lg px-3 py-2"
              />
              <input
                type="text"
                required
                value={optD}
                onChange={(e) => setOptD(e.target.value)}
                placeholder="Option D"
                className="ocean-input rounded-lg px-3 py-2"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <select
                value={correctIndex}
                onChange={(e) => setCorrectIndex(Number(e.target.value))}
                className="ocean-input rounded-lg px-3 py-2"
              >
                <option value={0}>Correct Answer: Option A</option>
                <option value={1}>Correct Answer: Option B</option>
                <option value={2}>Correct Answer: Option C</option>
                <option value={3}>Correct Answer: Option D</option>
              </select>
              <input
                type="text"
                value={shortcut}
                onChange={(e) => setShortcut(e.target.value)}
                placeholder="15-sec shortcut or rule"
                className="ocean-input rounded-lg px-3 py-2"
              />
            </div>

            <textarea
              required
              minLength={5}
              rows={2}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Step-by-step official explanation..."
              className="w-full ocean-input rounded-lg px-3 py-2 text-xs"
            />

            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs rounded-lg ocean-btn-gold inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              {saving ? 'Publishing...' : 'Publish to Question Bank'}
            </button>
          </form>

          <div className="lg:col-span-6 ocean-glass rounded-[22px] p-6 space-y-4">
            <h2 className="text-base font-semibold">Published Custom Questions</h2>
            {customQuestions.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">
                No custom questions published yet. Add one on the left to extend PYQ Explorer immediately.
              </p>
            ) : (
              <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                {customQuestions.map((q) => (
                  <div
                    key={q.id}
                    className="p-3.5 rounded-lg border border-[var(--border-hairline)] flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1 text-xs">
                      <div className="font-mono text-[var(--accent-gold-text)]">
                        {q.subject} · {q.topic} · {q.year}
                      </div>
                      <p className="font-medium">{q.question}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        void deleteCustomQuestion(q.id).then(onRefreshCustomContent);
                      }}
                      className="text-[var(--text-muted)] hover:text-[#D64545] p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleAddAffair} className="lg:col-span-6 ocean-glass rounded-[22px] p-6 space-y-4">
            <h2 className="text-base font-semibold">Publish Current Affairs Capsule</h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <input
                type="text"
                required
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                placeholder="March 2026"
                className="ocean-input rounded-lg px-3 py-2"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CustomCurrentAffairRecord['category'])}
                className="ocean-input rounded-lg px-3 py-2"
              >
                <option value="Schemes">Schemes</option>
                <option value="Awards">Awards</option>
                <option value="Sports">Sports</option>
                <option value="Science">Science</option>
                <option value="Economy">Economy</option>
                <option value="International">International</option>
              </select>
            </div>
            <input
              type="text"
              required
              minLength={3}
              value={caTitle}
              onChange={(e) => setCaTitle(e.target.value)}
              placeholder="Capsule headline..."
              className="w-full ocean-input rounded-lg px-3 py-2 text-xs"
            />
            <textarea
              required
              minLength={10}
              rows={3}
              value={caSummary}
              onChange={(e) => setCaSummary(e.target.value)}
              placeholder="Concise summary..."
              className="w-full ocean-input rounded-lg px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              minLength={5}
              value={caOneLiner}
              onChange={(e) => setCaOneLiner(e.target.value)}
              placeholder="One-liner recall fact..."
              className="w-full ocean-input rounded-lg px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              minLength={5}
              value={caExamAngle}
              onChange={(e) => setCaExamAngle(e.target.value)}
              placeholder="SSC CHSL exam angle..."
              className="w-full ocean-input rounded-lg px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs rounded-lg ocean-btn-gold inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              {saving ? 'Publishing...' : 'Publish Capsule'}
            </button>
          </form>

          <div className="lg:col-span-6 ocean-glass rounded-[22px] p-6 space-y-4">
            <h2 className="text-base font-semibold">Published Capsules</h2>
            {customCurrentAffairs.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">
                No custom capsules published yet.
              </p>
            ) : (
              <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                {customCurrentAffairs.map((c) => (
                  <div
                    key={c.id}
                    className="p-3.5 rounded-lg border border-[var(--border-hairline)] flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1 text-xs">
                      <div className="font-mono text-[var(--accent-gold-text)]">
                        {c.category} · {c.month}
                      </div>
                      <p className="font-medium">{c.title}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        void deleteCustomCurrentAffair(c.id).then(onRefreshCustomContent);
                      }}
                      className="text-[var(--text-muted)] hover:text-[#D64545] p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
