import { useMemo, useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import { getQuestionMeta, PYQ_BANK, type Difficulty, type PyqQuestion } from '../../data/questions';
import { CURRENT_AFFAIRS, FORMULA_CARDS, type CurrentAffairsItem } from '../../data/studyContent';
import type { QuestionProgressRecord, SubjectName } from '../../lib/firebase';
import type { NavPage } from '../../types/navigation';

interface SearchPageProps {
  onNavigate: (page: NavPage) => void;
  progressMap: Record<string, QuestionProgressRecord>;
  extraQuestions?: PyqQuestion[];
  extraCurrentAffairs?: CurrentAffairsItem[];
}

type ResourceType = 'All' | 'PYQ' | 'Original Practice' | 'Formula' | 'Current Affairs';
type SolveStatusFilter = 'All' | 'Solved' | 'Unsolved';

export function SearchPage({
  onNavigate,
  progressMap,
  extraQuestions = [],
  extraCurrentAffairs = [],
}: SearchPageProps) {
  const [queryText, setQueryText] = useState('');
  const [subject, setSubject] = useState<'All' | SubjectName>('All');
  const [difficulty, setDifficulty] = useState<'All' | Difficulty>('All');
  const [year, setYear] = useState<string>('All');
  const [questionType, setQuestionType] = useState<ResourceType>('All');
  const [topicFilter, setTopicFilter] = useState('');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [solveStatus, setSolveStatus] = useState<SolveStatusFilter>('All');

  const combinedQuestions = useMemo(() => [...extraQuestions, ...PYQ_BANK], [extraQuestions]);
  const combinedAffairs = useMemo(
    () => [...extraCurrentAffairs, ...CURRENT_AFFAIRS],
    [extraCurrentAffairs],
  );

  const years = useMemo(() => {
    const uniq = Array.from(new Set(combinedQuestions.map((q) => q.year))).sort((a, b) => b - a);
    return ['All', ...uniq.map(String)];
  }, [combinedQuestions]);

  const results = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const top = topicFilter.trim().toLowerCase();

    const includeQuestions =
      questionType === 'All' || questionType === 'PYQ' || questionType === 'Original Practice';

    const pyqs = includeQuestions
      ? combinedQuestions.filter((item) => {
          const meta = getQuestionMeta(item);
          const prog = progressMap[item.id];
          const isSolved = Boolean(prog && prog.attempts > 0);
          const isBookmarked = Boolean(prog?.bookmarked);

          if (questionType === 'PYQ' && meta.source !== 'PYQ') return false;
          if (questionType === 'Original Practice' && meta.source !== 'Original Practice') {
            return false;
          }
          if (subject !== 'All' && item.subject !== subject) return false;
          if (difficulty !== 'All' && item.difficulty !== difficulty) return false;
          if (year !== 'All' && String(item.year) !== year) return false;
          if (bookmarkedOnly && !isBookmarked) return false;
          if (solveStatus === 'Solved' && !isSolved) return false;
          if (solveStatus === 'Unsolved' && isSolved) return false;
          if (
            top &&
            !item.topic.toLowerCase().includes(top) &&
            !meta.subtopic.toLowerCase().includes(top)
          ) {
            return false;
          }
          if (
            q &&
            !item.question.toLowerCase().includes(q) &&
            !item.topic.toLowerCase().includes(q) &&
            !item.explanation.toLowerCase().includes(q) &&
            !meta.tags.some((t) => t.toLowerCase().includes(q))
          ) {
            return false;
          }
          return true;
        })
      : [];

    const formulas =
      !bookmarkedOnly &&
      solveStatus === 'All' &&
      (questionType === 'All' || questionType === 'Formula')
        ? FORMULA_CARDS.filter((item) => {
            if (top && !item.topic.toLowerCase().includes(top)) return false;
            if (
              q &&
              !item.title.toLowerCase().includes(q) &&
              !item.formula.toLowerCase().includes(q) &&
              !item.topic.toLowerCase().includes(q)
            ) {
              return false;
            }
            return true;
          })
        : [];

    const ca =
      !bookmarkedOnly &&
      solveStatus === 'All' &&
      (questionType === 'All' || questionType === 'Current Affairs')
        ? combinedAffairs.filter((item) => {
            if (top && !item.category.toLowerCase().includes(top)) return false;
            if (
              q &&
              !item.title.toLowerCase().includes(q) &&
              !item.summary.toLowerCase().includes(q)
            ) {
              return false;
            }
            return true;
          })
        : [];

    return { pyqs, formulas, ca };
  }, [
    combinedQuestions,
    combinedAffairs,
    progressMap,
    queryText,
    subject,
    difficulty,
    year,
    questionType,
    topicFilter,
    bookmarkedOnly,
    solveStatus,
  ]);

  const totalCount = results.pyqs.length + results.formulas.length + results.ca.length;

  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-[var(--border-hairline)]">
        <p className="text-xs font-mono text-[var(--accent-gold-text)]">OCEANOUS · AI Data Engine Search</p>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight mt-1">
          Instant Search &amp; Multi-Filter Explorer
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Filter by subject, topic, difficulty, year, keyword, question type, bookmark status, and solved/unsolved state.
        </p>
      </div>

      {/* Multi-Filter Controls */}
      <div className="ocean-glass rounded-[22px] p-5 space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Keyword search (e.g. Sattriya, sec θ, Article 17, Divisibility, Trigonometry)..."
            className="w-full ocean-input rounded-lg pl-10 pr-4 py-2.5 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value as 'All' | SubjectName)}
            aria-label="Filter by subject"
            className="ocean-input rounded-lg px-3 py-2 text-xs"
          >
            <option value="All">All Subjects</option>
            <option value="English">English</option>
            <option value="Reasoning">General Intelligence &amp; Reasoning</option>
            <option value="Quantitative Aptitude">Quantitative Aptitude</option>
            <option value="General Awareness">General Awareness</option>
          </select>

          <input
            type="text"
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            placeholder="Topic (e.g. Algebra, Polity)"
            className="ocean-input rounded-lg px-3 py-2 text-xs"
          />

          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as 'All' | Difficulty)}
            aria-label="Filter by difficulty"
            className="ocean-input rounded-lg px-3 py-2 text-xs"
          >
            <option value="All">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Moderate">Medium</option>
            <option value="Tricky">Hard</option>
          </select>

          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            aria-label="Filter by year"
            className="ocean-input rounded-lg px-3 py-2 text-xs"
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y === 'All' ? 'All Years' : y}
              </option>
            ))}
          </select>

          <select
            value={questionType}
            onChange={(e) => setQuestionType(e.target.value as ResourceType)}
            aria-label="Filter by question type"
            className="ocean-input rounded-lg px-3 py-2 text-xs"
          >
            <option value="All">All Resource Types</option>
            <option value="PYQ">PYQ Questions</option>
            <option value="Original Practice">Original Practice</option>
            <option value="Formula">Formulas &amp; Rules</option>
            <option value="Current Affairs">Current Affairs</option>
          </select>

          <select
            value={solveStatus}
            onChange={(e) => setSolveStatus(e.target.value as SolveStatusFilter)}
            aria-label="Filter by solve status"
            className="ocean-input rounded-lg px-3 py-2 text-xs"
          >
            <option value="All">All Status (Solved + Unsolved)</option>
            <option value="Solved">Solved Only</option>
            <option value="Unsolved">Unsolved Only</option>
          </select>

          <label className="flex items-center gap-2 px-3 py-2 ocean-input rounded-lg text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={bookmarkedOnly}
              onChange={(e) => setBookmarkedOnly(e.target.checked)}
              className="accent-[#C8A96A]"
            />
            <span>Bookmarked Only</span>
          </label>

          <button
            type="button"
            onClick={() => {
              setQueryText('');
              setSubject('All');
              setDifficulty('All');
              setYear('All');
              setQuestionType('All');
              setTopicFilter('');
              setBookmarkedOnly(false);
              setSolveStatus('All');
            }}
            className="px-3 py-2 rounded-lg ocean-btn-outline text-xs"
          >
            Reset All Filters
          </button>
        </div>
      </div>

      <div className="text-xs font-mono text-[var(--text-secondary)]">
        {totalCount} matching entries
      </div>

      {/* Results */}
      <div className="space-y-4">
        {results.pyqs.map((q) => {
          const meta = getQuestionMeta(q);
          const prog = progressMap[q.id];
          return (
            <div
              key={q.id}
              onClick={() => onNavigate('pyq')}
              className="ocean-glass rounded-[22px] p-5 cursor-pointer hover:border-[var(--accent-gold)] transition-colors space-y-2"
            >
              <div className="flex items-center justify-between text-xs text-[var(--accent-gold-text)] font-mono">
                <span>
                  {meta.source} · {q.subject} · {q.topic} · {q.year} · {meta.difficultyLabel}
                  {prog?.attempts ? ' · Solved' : ' · Unsolved'}
                  {prog?.bookmarked ? ' · Bookmarked' : ''}
                </span>
                <ArrowUpRight className="w-4 h-4" />
              </div>
              <div className="text-sm font-medium">{q.question}</div>
            </div>
          );
        })}

        {results.formulas.map((f) => (
          <div
            key={f.id}
            onClick={() => onNavigate('formulas')}
            className="ocean-glass rounded-[22px] p-5 cursor-pointer hover:border-[var(--accent-gold)] transition-colors space-y-2"
          >
            <div className="flex items-center justify-between text-xs text-[var(--accent-gold-text)] font-mono">
              <span>
                Formula · {f.category} · {f.topic}
              </span>
              <ArrowUpRight className="w-4 h-4" />
            </div>
            <div className="text-sm font-medium">{f.title}</div>
            <div className="text-xs font-mono text-[var(--text-secondary)]">{f.formula}</div>
          </div>
        ))}

        {results.ca.map((c) => (
          <div
            key={c.id}
            onClick={() => onNavigate('current-affairs')}
            className="ocean-glass rounded-[22px] p-5 cursor-pointer hover:border-[var(--accent-gold)] transition-colors space-y-2"
          >
            <div className="flex items-center justify-between text-xs text-[var(--accent-gold-text)] font-mono">
              <span>
                Current Affairs · {c.category} · {c.month}
              </span>
              <ArrowUpRight className="w-4 h-4" />
            </div>
            <div className="text-sm font-medium">{c.title}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
