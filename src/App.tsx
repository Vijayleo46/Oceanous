import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  auth,
  createRevisionItem,
  deleteRevisionItem,
  ensureUserProfile,
  fetchCustomCurrentAffairs,
  fetchCustomQuestions,
  fetchUserProgress,
  saveMockAttempt,
  saveStudySession,
  saveTutorChat,
  syncLeaderboardEntry,
  toggleRevisionItem,
  updateUserProfileSettings,
  upsertQuestionProgress,
  type CustomCurrentAffairRecord,
  type CustomQuestionRecord,
  type MockAttemptRecord,
  type QuestionProgressRecord,
  type RevisionItemRecord,
  type StudySessionRecord,
  type SubjectName,
  type TutorChatRecord,
  type UserProfileRecord,
} from './lib/firebase';
import { PYQ_BANK, type PyqQuestion } from './data/questions';
import {
  CURRENT_AFFAIRS,
  FORMULA_CARDS,
  type CurrentAffairsCategory,
  type CurrentAffairsItem,
} from './data/studyContent';
import { pathToNavPage, ROUTE_PATHS, type NavPage } from './types/navigation';
import { OceanousLoader } from './components/MotionPrimitives';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { Breadcrumb } from './components/layout/Breadcrumb';
import { Footer } from './components/layout/Footer';
import { CommandPalette } from './components/ui/CommandPalette';
import { LandingPage } from './components/pages/LandingPage';
import { SubjectsPage } from './components/pages/SubjectsPage';
import { DashboardPage } from './components/pages/DashboardPage';
import { PyqLibraryPage, type FocusTopicSeed } from './components/pages/PyqLibraryPage';
import { RepeatedTrendsPage } from './components/pages/RepeatedTrendsPage';
import { MockTestsPage, type MockTestSeed } from './components/pages/MockTestsPage';
import { ExamSimulatorPage } from './components/pages/ExamSimulatorPage';
import { AiTutorPage } from './components/pages/AiTutorPage';
import { FormulaLibraryPage } from './components/pages/FormulaLibraryPage';
import { CurrentAffairsPage } from './components/pages/CurrentAffairsPage';
import { SmartAnalyticsPage } from './components/pages/SmartAnalyticsPage';
import { RevisionHubPage, type HubTab } from './components/pages/RevisionHubPage';
import { SearchPage } from './components/pages/SearchPage';
import { ProfilePage } from './components/pages/ProfilePage';
import { SettingsPage } from './components/pages/SettingsPage';
import { AdminPage } from './components/pages/AdminPage';

const DEFAULT_PROFILE: UserProfileRecord = {
  userId: 'guest',
  displayName: 'Sonarahh',
  examDate: '2026-07-15',
  dailyTargetQuestions: 60,
  dailyTargetMinutes: 180,
  theme: 'light',
  fontSize: 'standard',
  language: 'English',
  notificationsEnabled: true,
  reducedMotion: false,
  highContrast: false,
};

function mapCustomCategory(cat: CustomCurrentAffairRecord['category']): CurrentAffairsCategory {
  if (cat === 'Schemes') return 'Government Schemes';
  if (cat === 'International') return 'International News';
  return cat;
}

export default function App() {
  const [showLoader, setShowLoader] = useState(true);
  const [activePage, setActivePage] = useState<NavPage>(() => pathToNavPage(window.location.pathname));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  // Firebase Auth & Synced State
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncingData, setSyncingData] = useState(false);

  const [profile, setProfile] = useState<UserProfileRecord>(() => {
    try {
      const savedPrefs = localStorage.getItem('oceanous_prefs_v2');
      if (savedPrefs) {
        return { ...DEFAULT_PROFILE, ...JSON.parse(savedPrefs) };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_PROFILE;
  });

  const [progressMap, setProgressMap] = useState<Record<string, QuestionProgressRecord>>(() => {
    try {
      const raw = localStorage.getItem('oceanous_progress_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [mockAttempts, setMockAttempts] = useState<MockAttemptRecord[]>(() => {
    try {
      const raw = localStorage.getItem('oceanous_mocks_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [studySessions, setStudySessions] = useState<StudySessionRecord[]>(() => {
    try {
      const raw = localStorage.getItem('oceanous_sessions_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [tutorHistory, setTutorHistory] = useState<TutorChatRecord[]>(() => {
    try {
      const raw = localStorage.getItem('oceanous_tutor_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [revisionItems, setRevisionItems] = useState<RevisionItemRecord[]>(() => {
    try {
      const raw = localStorage.getItem('oceanous_revision_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [customQuestionsRaw, setCustomQuestionsRaw] = useState<CustomQuestionRecord[]>([]);
  const [customAffairsRaw, setCustomAffairsRaw] = useState<CustomCurrentAffairRecord[]>([]);

  const [tutorPromptSeed, setTutorPromptSeed] = useState<{
    question: string;
    subject: string;
  } | null>(null);
  const [pyqFocusSeed, setPyqFocusSeed] = useState<FocusTopicSeed | null>(null);
  const [revisionTabSeed, setRevisionTabSeed] = useState<HubTab>('wrong');
  const [subjectSeed, setSubjectSeed] = useState<SubjectName>('English');
  const [mockTestSeed, setMockTestSeed] = useState<MockTestSeed | null>(null);

  const isVerifiedAuth = Boolean(user && user.emailVerified);
  const isAdmin = Boolean(isVerifiedAuth && user?.email === 'vijaymartin72@gmail.com');

  // Browser URL sync
  useEffect(() => {
    const onPopState = () => {
      setActivePage(pathToNavPage(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTo = useCallback((page: NavPage) => {
    setActivePage(page);
    setMobileMenuOpen(false);
    const targetPath = ROUTE_PATHS[page] || '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Apply theme, font-size, reduced-motion, and high-contrast to <html>
  useEffect(() => {
    const html = document.documentElement;
    const isDark = (profile.theme || 'light') === 'dark';
    html.classList.toggle('dark', isDark);

    html.classList.remove('font-scale-compact', 'font-scale-standard', 'font-scale-large');
    html.classList.add(`font-scale-${profile.fontSize || 'standard'}`);

    html.classList.toggle('reduce-motion', Boolean(profile.reducedMotion));
    html.classList.toggle('high-contrast', Boolean(profile.highContrast));

    try {
      localStorage.setItem(
        'oceanous_prefs_v2',
        JSON.stringify({
          theme: profile.theme || 'light',
          fontSize: profile.fontSize || 'standard',
          language: profile.language || 'English',
          notificationsEnabled: profile.notificationsEnabled ?? true,
          reducedMotion: Boolean(profile.reducedMotion),
          highContrast: Boolean(profile.highContrast),
        }),
      );
    } catch {
      // ignore storage errors
    }
  }, [
    profile.theme,
    profile.fontSize,
    profile.language,
    profile.notificationsEnabled,
    profile.reducedMotion,
    profile.highContrast,
  ]);

  const loadCustomContent = useCallback(async (adminAccess = false) => {
    try {
      const [qs, cas] = await Promise.all([
        fetchCustomQuestions(adminAccess),
        fetchCustomCurrentAffairs(adminAccess),
      ]);
      setCustomQuestionsRaw(qs);
      setCustomAffairsRaw(cas);
    } catch {
      // silent if offline or rules prevent unpublished read
    }
  }, []);

  useEffect(() => {
    void loadCustomContent(isAdmin);
  }, [isAdmin, loadCustomContent]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser || !nextUser.emailVerified) {
        return;
      }

      setSyncingData(true);
      try {
        const userProf = await ensureUserProfile(nextUser);
        setProfile((prev) => ({ ...prev, ...userProf }));
        const data = await fetchUserProgress(nextUser.uid);
        setProgressMap(data.progressMap);
        setMockAttempts(data.mockAttempts);
        setStudySessions(data.studySessions);
        setTutorHistory(data.tutorChats);
        setRevisionItems(data.revisionItems);
      } catch (err) {
        console.error('Failed loading user data:', err);
        setAuthError(err instanceof Error ? err.message : 'Unable to load saved progress.');
      } finally {
        setSyncingData(false);
      }
    });
    return () => unsub();
  }, []);

  // Persist local scholar data seamlessly when unauthenticated
  useEffect(() => {
    if (isVerifiedAuth) return;
    try {
      localStorage.setItem('oceanous_progress_v1', JSON.stringify(progressMap));
      localStorage.setItem('oceanous_mocks_v1', JSON.stringify(mockAttempts));
      localStorage.setItem('oceanous_sessions_v1', JSON.stringify(studySessions));
      localStorage.setItem('oceanous_tutor_v1', JSON.stringify(tutorHistory));
      localStorage.setItem('oceanous_revision_v1', JSON.stringify(revisionItems));
    } catch {
      // ignore storage errors
    }
  }, [isVerifiedAuth, progressMap, mockAttempts, studySessions, tutorHistory, revisionItems]);

  // Keyboard shortcut Cmd/Ctrl + K
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchModalOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleUpdateSettings = useCallback(
    async (updates: Partial<UserProfileRecord>) => {
      setProfile((prev) => ({ ...prev, ...updates }));
      if (isVerifiedAuth && user) {
        await updateUserProfileSettings(user.uid, updates);
      }
    },
    [isVerifiedAuth, user],
  );

  const handleLogStudySession = useCallback(
    async (subject: SubjectName | 'Mixed Revision', minutes: number, notes: string) => {
      const dateKey = new Date().toISOString().slice(0, 10);
      if (isVerifiedAuth && user) {
        const saved = await saveStudySession(user.uid, { subject, minutes, dateKey, notes });
        setStudySessions((prev) => [saved, ...prev]);
      } else {
        setStudySessions((prev) => [
          {
            id: `local_${Date.now()}`,
            userId: 'guest',
            subject,
            minutes,
            dateKey,
            notes,
          },
          ...prev,
        ]);
      }
    },
    [isVerifiedAuth, user],
  );

  const handleAttemptQuestion = useCallback(
    async (question: PyqQuestion, selectedIndex: number) => {
      const isCorrect = selectedIndex === question.correctIndex;
      const existing = progressMap[question.id];

      if (isVerifiedAuth && user) {
        const updated = await upsertQuestionProgress(
          user.uid,
          {
            questionId: question.id,
            subject: question.subject,
            topic: question.topic,
            attemptResult: { isCorrect, selectedIndex },
          },
          existing,
        );
        setProgressMap((prev) => ({ ...prev, [question.id]: updated }));
      } else {
        setProgressMap((prev) => {
          const cur = prev[question.id];
          const next: QuestionProgressRecord = cur
            ? {
                ...cur,
                attempts: cur.attempts + 1,
                correctCount: cur.correctCount + (isCorrect ? 1 : 0),
                lastWrong: !isCorrect,
                lastSelectedIndex: selectedIndex,
              }
            : {
                userId: 'guest',
                questionId: question.id,
                subject: question.subject,
                topic: question.topic,
                bookmarked: false,
                favourite: false,
                attempts: 1,
                correctCount: isCorrect ? 1 : 0,
                lastWrong: !isCorrect,
                lastSelectedIndex: selectedIndex,
              };
          return { ...prev, [question.id]: next };
        });
      }
    },
    [progressMap, isVerifiedAuth, user],
  );

  const handleToggleBookmark = useCallback(
    async (question: PyqQuestion) => {
      const existing = progressMap[question.id];
      const nextVal = !existing?.bookmarked;
      if (isVerifiedAuth && user) {
        const updated = await upsertQuestionProgress(
          user.uid,
          {
            questionId: question.id,
            subject: question.subject,
            topic: question.topic,
            bookmarked: nextVal,
          },
          existing,
        );
        setProgressMap((prev) => ({ ...prev, [question.id]: updated }));
      } else {
        setProgressMap((prev) => {
          const cur = prev[question.id];
          return {
            ...prev,
            [question.id]: cur
              ? { ...cur, bookmarked: nextVal }
              : {
                  userId: 'guest',
                  questionId: question.id,
                  subject: question.subject,
                  topic: question.topic,
                  bookmarked: nextVal,
                  favourite: false,
                  attempts: 0,
                  correctCount: 0,
                  lastWrong: false,
                  lastSelectedIndex: -1,
                },
          };
        });
      }
    },
    [progressMap, isVerifiedAuth, user],
  );

  const handleToggleFavourite = useCallback(
    async (question: PyqQuestion) => {
      const existing = progressMap[question.id];
      const nextVal = !existing?.favourite;
      if (isVerifiedAuth && user) {
        const updated = await upsertQuestionProgress(
          user.uid,
          {
            questionId: question.id,
            subject: question.subject,
            topic: question.topic,
            favourite: nextVal,
          },
          existing,
        );
        setProgressMap((prev) => ({ ...prev, [question.id]: updated }));
      } else {
        setProgressMap((prev) => {
          const cur = prev[question.id];
          return {
            ...prev,
            [question.id]: cur
              ? { ...cur, favourite: nextVal }
              : {
                  userId: 'guest',
                  questionId: question.id,
                  subject: question.subject,
                  topic: question.topic,
                  bookmarked: false,
                  favourite: nextVal,
                  attempts: 0,
                  correctCount: 0,
                  lastWrong: false,
                  lastSelectedIndex: -1,
                },
          };
        });
      }
    },
    [progressMap, isVerifiedAuth, user],
  );

  const handleSaveMockOrSimAttempt = useCallback(
    async (
      attempt: Omit<MockAttemptRecord, 'id' | 'userId' | 'createdAt'>,
      questionResults: Array<{ question: PyqQuestion; selectedIndex: number }>,
    ) => {
      if (isVerifiedAuth && user) {
        const savedAttempt = await saveMockAttempt(user.uid, attempt);
        setMockAttempts((prev) => [savedAttempt, ...prev]);
      } else {
        setMockAttempts((prev) => [
          { ...attempt, id: `local_${Date.now()}`, userId: 'guest' },
          ...prev,
        ]);
      }

      for (const item of questionResults) {
        await handleAttemptQuestion(item.question, item.selectedIndex);
      }
    },
    [isVerifiedAuth, user, handleAttemptQuestion],
  );

  const handleSaveTutorChat = useCallback(
    async (entry: {
      subject: string;
      question: string;
      explanation: string;
      shortcutTrick: string;
    }) => {
      if (isVerifiedAuth && user) {
        const saved = await saveTutorChat(user.uid, entry);
        setTutorHistory((prev) => [saved, ...prev]);
      } else {
        setTutorHistory((prev) => [
          { ...entry, id: `local_${Date.now()}`, userId: 'guest' },
          ...prev,
        ]);
      }
    },
    [isVerifiedAuth, user],
  );

  const handleCreateRevisionItem = useCallback(
    async (item: {
      kind: 'note' | 'checklist';
      title: string;
      content: string;
      completed: boolean;
      subject: string;
    }) => {
      if (isVerifiedAuth && user) {
        const saved = await createRevisionItem(user.uid, item);
        setRevisionItems((prev) => [saved, ...prev]);
      } else {
        setRevisionItems((prev) => [
          { ...item, id: `local_${Date.now()}`, userId: 'guest' },
          ...prev,
        ]);
      }
    },
    [isVerifiedAuth, user],
  );

  const handleToggleRevisionItem = useCallback(
    async (id: string, completed: boolean) => {
      setRevisionItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, completed } : item)),
      );
      if (isVerifiedAuth && user && !id.startsWith('local_')) {
        await toggleRevisionItem(user.uid, id, completed);
      }
    },
    [isVerifiedAuth, user],
  );

  const handleDeleteRevisionItem = useCallback(
    async (id: string) => {
      setRevisionItems((prev) => prev.filter((item) => item.id !== id));
      if (isVerifiedAuth && user && !id.startsWith('local_')) {
        await deleteRevisionItem(user.uid, id);
      }
    },
    [isVerifiedAuth, user],
  );

  const heroStats = useMemo(() => {
    const entries = Object.values(progressMap);
    const solvedCount = entries.filter((e) => e.attempts > 0).length;
    const wrongCount = entries.filter((e) => e.lastWrong).length;
    const totalAtt = entries.reduce((a, b) => a + b.attempts, 0);
    const totalCor = entries.reduce((a, b) => a + b.correctCount, 0);
    const accuracy = totalAtt > 0 ? (totalCor / totalAtt) * 100 : 0;
    const totalMins = studySessions.reduce((a, b) => a + b.minutes, 0);
    const xp = solvedCount * 20 + mockAttempts.length * 100 + Math.round(totalMins * 1.5);
    const streakDays = new Set(studySessions.map((s) => s.dateKey)).size;
    return { solvedCount, wrongCount, accuracy, xp, streakDays };
  }, [progressMap, mockAttempts.length, studySessions]);

  // Sync scholar standing to public non-PII leaderboard when verified user updates progress
  useEffect(() => {
    if (!isVerifiedAuth || !user || syncingData) return;
    if (heroStats.solvedCount === 0 && mockAttempts.length === 0) return;

    const rankTitle =
      heroStats.xp >= 1500
        ? 'Grandmaster Scholar'
        : heroStats.xp >= 750
          ? 'Tier-1 Strategist'
          : heroStats.xp >= 250
            ? 'Focused Challenger'
            : 'Oceanous Initiate';

    const timer = window.setTimeout(() => {
      void syncLeaderboardEntry(user.uid, {
        displayName: user.displayName || profile.displayName,
        xp: heroStats.xp,
        accuracy: heroStats.accuracy,
        solvedCount: heroStats.solvedCount,
        streakDays: heroStats.streakDays,
        rankTitle,
      }).catch(() => {
        // ignore if parent profile doc is still creating
      });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [
    isVerifiedAuth,
    user,
    syncingData,
    heroStats.xp,
    heroStats.accuracy,
    heroStats.solvedCount,
    heroStats.streakDays,
    mockAttempts.length,
    profile.displayName,
  ]);

  const extraPyqQuestions = useMemo<PyqQuestion[]>(
    () =>
      customQuestionsRaw
        .filter((q) => q.published)
        .map((q) => ({
          id: q.questionId,
          subject: q.subject,
          topic: q.topic,
          year: q.year,
          shift: 'Admin Verified Set',
          difficulty: q.difficulty === 'Challenging' ? 'Tricky' : q.difficulty,
          repeatFrequency: 1,
          question: q.question,
          options: q.options,
          correctIndex: (q.correctIndex >= 0 && q.correctIndex <= 3 ? q.correctIndex : 0) as
            | 0
            | 1
            | 2
            | 3,
          explanation: q.explanation,
          shortcut: q.shortcut || 'Standard SSC method',
          formulaOrRule: q.topic,
          similarPatternIds: [],
        })),
    [customQuestionsRaw],
  );

  const extraCurrentAffairs = useMemo<CurrentAffairsItem[]>(
    () =>
      customAffairsRaw
        .filter((c) => c.published)
        .map((c) => ({
          id: c.itemId,
          category: mapCustomCategory(c.category),
          month: c.month,
          title: c.title,
          summary: c.summary,
          examAngle: c.examAngle,
        })),
    [customAffairsRaw],
  );

  const searchResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return { pyqs: [], formulas: [], ca: [] };
    return {
      pyqs: [...extraPyqQuestions, ...PYQ_BANK]
        .filter(
          (item) =>
            item.question.toLowerCase().includes(q) || item.topic.toLowerCase().includes(q),
        )
        .slice(0, 4),
      formulas: FORMULA_CARDS.filter(
        (item) =>
          item.title.toLowerCase().includes(q) || item.formula.toLowerCase().includes(q),
      ).slice(0, 3),
      ca: [...extraCurrentAffairs, ...CURRENT_AFFAIRS]
        .filter(
          (item) =>
            item.title.toLowerCase().includes(q) || item.summary.toLowerCase().includes(q),
        )
        .slice(0, 3),
    };
  }, [globalQuery, extraPyqQuestions, extraCurrentAffairs]);

  const notifications = useMemo(() => {
    const list: Array<{ id: string; title: string; detail: string; actionPage: NavPage }> = [];
    if (heroStats.wrongCount > 0) {
      list.push({
        id: 'wrong-queue',
        title: `${heroStats.wrongCount} incorrect PYQs in queue`,
        detail: 'Review mistake log in Revision Hub.',
        actionPage: 'revision',
      });
    }
    const daysLeft = Math.max(
      0,
      Math.ceil((new Date(`${profile.examDate}T09:00:00`).getTime() - Date.now()) / 86400000),
    );
    list.push({
      id: 'countdown',
      title: `${daysLeft} days to SSC CHSL target`,
      detail: `Daily target: ${profile.dailyTargetQuestions} Qs · ${profile.dailyTargetMinutes} min`,
      actionPage: 'dashboard',
    });
    if (mockAttempts.length === 0) {
      list.push({
        id: 'first-mock',
        title: 'Take your baseline CBT Mock',
        detail: 'Calibrate rank prediction and pacing speed.',
        actionPage: 'mocks',
      });
    }
    return list;
  }, [
    heroStats.wrongCount,
    profile.examDate,
    profile.dailyTargetQuestions,
    profile.dailyTargetMinutes,
    mockAttempts.length,
  ]);

  return (
    <div className="min-h-screen ocean-canvas flex flex-col overflow-x-clip">
      <AnimatePresence>
        {showLoader && <OceanousLoader onDone={() => setShowLoader(false)} />}
      </AnimatePresence>

      <Navbar
        activePage={activePage}
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)}
        onNavigate={navigateTo}
        onOpenSearch={() => setSearchModalOpen(true)}
        theme={profile.theme || 'light'}
        onToggleTheme={() =>
          void handleUpdateSettings({
            theme: (profile.theme || 'light') === 'dark' ? 'light' : 'dark',
          })
        }
        user={user}
        displayName={profile.displayName}
        isAdmin={isAdmin}
        notifications={notifications}
      />

      <div className="flex-1 max-w-[1440px] w-full mx-auto flex">
        <Sidebar
          activePage={activePage}
          showDesktop={activePage !== 'landing'}
          mobileMenuOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onNavigate={navigateTo}
          onOpenSearch={() => setSearchModalOpen(true)}
          user={user}
          displayName={profile.displayName}
          syncingData={syncingData}
        />

        <main className="flex-1 min-w-0 px-4 sm:px-8 py-8">
          <Breadcrumb activePage={activePage} onNavigate={navigateTo} />

          {authError && (
            <div className="mb-6 p-4 rounded-[18px] border border-[#D64545]/40 bg-[#D64545]/10 text-xs text-[#D64545] flex items-center justify-between gap-4">
              <span>{authError}</span>
              <button type="button" onClick={() => setAuthError(null)} className="underline">
                Dismiss
              </button>
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={activePage}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              {activePage === 'landing' && (
                <LandingPage
                  displayName={profile.displayName}
                  onNavigate={navigateTo}
                  progressMap={progressMap}
                  mockAttempts={mockAttempts}
                  studySessions={studySessions}
                  dailyTargetQuestions={profile.dailyTargetQuestions}
                  dailyTargetMinutes={profile.dailyTargetMinutes}
                  onStartFocusPractice={(opts) => {
                    setPyqFocusSeed({
                      subject: opts.subject ?? 'All',
                      topic: opts.topic,
                      questionId: opts.questionId,
                      mostImportantOnly: opts.mostImportantOnly ?? false,
                      openRecap: false,
                      nonce: Date.now(),
                    });
                    navigateTo('pyq');
                  }}
                  onOpenRevisionTab={(tab) => {
                    setRevisionTabSeed(tab);
                    navigateTo('revision');
                  }}
                  onStartMockLength={(testId) => {
                    setMockTestSeed({ testId, nonce: Date.now() });
                    navigateTo('mocks');
                  }}
                  onOpenSubject={(subj) => {
                    setSubjectSeed(subj);
                    navigateTo('subjects');
                  }}
                />
              )}

              {activePage === 'subjects' && (
                <SubjectsPage
                  initialSubject={subjectSeed}
                  revisionItems={revisionItems}
                  onAttemptQuestion={handleAttemptQuestion}
                  onStartTopicTest={(subj, topicKeyword) => {
                    setPyqFocusSeed({
                      subject: subj,
                      topic: topicKeyword,
                      mostImportantOnly: true,
                      openRecap: true,
                      nonce: Date.now(),
                    });
                    navigateTo('pyq');
                  }}
                />
              )}

              {activePage === 'dashboard' && (
                <DashboardPage
                  profile={profile}
                  progressMap={progressMap}
                  mockAttempts={mockAttempts}
                  studySessions={studySessions}
                  isAuthenticated={isVerifiedAuth}
                  currentUserId={user?.uid}
                  revisionCount={revisionItems.length}
                  onUpdateTargets={handleUpdateSettings}
                  onLogStudySession={handleLogStudySession}
                  onNavigate={navigateTo}
                  onPracticeTopic={(subj, topicKeyword) => {
                    setPyqFocusSeed({
                      subject: subj,
                      topic: topicKeyword,
                      mostImportantOnly: true,
                      openRecap: true,
                      nonce: Date.now(),
                    });
                    navigateTo('pyq');
                  }}
                />
              )}

              {activePage === 'pyq' && (
                <PyqLibraryPage
                  progressMap={progressMap}
                  extraQuestions={extraPyqQuestions}
                  initialFocusTopic={pyqFocusSeed}
                  onAttemptQuestion={handleAttemptQuestion}
                  onToggleBookmark={handleToggleBookmark}
                  onToggleFavourite={handleToggleFavourite}
                  onAskAiTutor={(question, subject) => {
                    setTutorPromptSeed({ question, subject });
                    navigateTo('tutor');
                  }}
                />
              )}

              {activePage === 'trends' && (
                <RepeatedTrendsPage
                  onOpenPyqBySubject={() => navigateTo('pyq')}
                  onPracticeTopicSet={(subj, keyword) => {
                    setPyqFocusSeed({
                      subject: subj,
                      topic: keyword,
                      mostImportantOnly: false,
                      openRecap: true,
                      nonce: Date.now(),
                    });
                    navigateTo('pyq');
                  }}
                  onAskAiTutor={(question, subject) => {
                    setTutorPromptSeed({ question, subject });
                    navigateTo('tutor');
                  }}
                />
              )}

              {activePage === 'mocks' && (
                <MockTestsPage
                  mockAttempts={mockAttempts}
                  progressMap={progressMap}
                  initialTestSeed={mockTestSeed}
                  onSaveMockAttempt={handleSaveMockOrSimAttempt}
                />
              )}

              {activePage === 'simulator' && (
                <ExamSimulatorPage onSaveSimulatorAttempt={handleSaveMockOrSimAttempt} />
              )}

              {activePage === 'tutor' && (
                <AiTutorPage
                  initialPrompt={tutorPromptSeed}
                  tutorHistory={tutorHistory}
                  progressMap={progressMap}
                  onSaveTutorChat={handleSaveTutorChat}
                />
              )}

              {activePage === 'revision' && (
                <RevisionHubPage
                  progressMap={progressMap}
                  revisionItems={revisionItems}
                  initialTab={revisionTabSeed}
                  onAttemptQuestion={handleAttemptQuestion}
                  onToggleBookmark={handleToggleBookmark}
                  onToggleFavourite={handleToggleFavourite}
                  onCreateRevisionItem={handleCreateRevisionItem}
                  onToggleRevisionItem={handleToggleRevisionItem}
                  onDeleteRevisionItem={handleDeleteRevisionItem}
                  onPracticeTopic={(subj, topicKeyword) => {
                    setPyqFocusSeed({
                      subject: subj,
                      topic: topicKeyword,
                      mostImportantOnly: true,
                      openRecap: true,
                      nonce: Date.now(),
                    });
                    navigateTo('pyq');
                  }}
                />
              )}

              {activePage === 'formulas' && <FormulaLibraryPage />}

              {activePage === 'current-affairs' && (
                <CurrentAffairsPage extraItems={extraCurrentAffairs} />
              )}

              {activePage === 'analytics' && (
                <SmartAnalyticsPage
                  progressMap={progressMap}
                  mockAttempts={mockAttempts}
                  studySessions={studySessions}
                  examDate={profile.examDate}
                  dailyTargetQuestions={profile.dailyTargetQuestions}
                  dailyTargetMinutes={profile.dailyTargetMinutes}
                  onStartRevisionMistakes={() => {
                    setRevisionTabSeed('wrong');
                    navigateTo('revision');
                  }}
                  onPracticeTopic={(subj, topicKeyword) => {
                    setPyqFocusSeed({
                      subject: subj,
                      topic: topicKeyword,
                      mostImportantOnly: true,
                      openRecap: true,
                      nonce: Date.now(),
                    });
                    navigateTo('pyq');
                  }}
                />
              )}

              {activePage === 'search' && (
                <SearchPage
                  onNavigate={navigateTo}
                  progressMap={progressMap}
                  extraQuestions={extraPyqQuestions}
                  extraCurrentAffairs={extraCurrentAffairs}
                />
              )}

              {activePage === 'profile' && (
                <ProfilePage
                  profile={profile}
                  progressMap={progressMap}
                  mockAttempts={mockAttempts}
                  studySessions={studySessions}
                />
              )}

              {activePage === 'settings' && (
                <SettingsPage profile={profile} onUpdateSettings={handleUpdateSettings} />
              )}

              {activePage === 'admin' && (
                <AdminPage
                  isAuthenticated={isVerifiedAuth}
                  isAdmin={isAdmin}
                  userId={user?.uid ?? null}
                  customQuestions={customQuestionsRaw}
                  customCurrentAffairs={customAffairsRaw}
                  onRefreshCustomContent={() => loadCustomContent(isAdmin)}
                  onNavigate={navigateTo}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <CommandPalette
        open={searchModalOpen}
        query={globalQuery}
        onQueryChange={setGlobalQuery}
        onClose={() => setSearchModalOpen(false)}
        onNavigate={navigateTo}
        results={searchResults}
      />

      <Footer onNavigate={navigateTo} />
    </div>
  );
}
