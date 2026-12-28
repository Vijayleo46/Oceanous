import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export type SubjectName =
  | 'English'
  | 'Reasoning'
  | 'Quantitative Aptitude'
  | 'General Awareness';

export interface UserProfileRecord {
  userId: string;
  displayName: string;
  examDate: string;
  dailyTargetQuestions: number;
  dailyTargetMinutes: number;
  theme?: 'dark' | 'light';
  fontSize?: 'compact' | 'standard' | 'large';
  language?: 'English' | 'Bilingual';
  notificationsEnabled?: boolean;
  reducedMotion?: boolean;
  highContrast?: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface QuestionProgressRecord {
  userId: string;
  questionId: string;
  subject: SubjectName;
  topic: string;
  bookmarked: boolean;
  favourite: boolean;
  attempts: number;
  correctCount: number;
  lastWrong: boolean;
  lastSelectedIndex: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface MockAttemptRecord {
  id?: string;
  userId: string;
  testId: string;
  testTitle: string;
  mode: 'full' | 'section' | 'simulator';
  score: number;
  maxScore: number;
  accuracy: number;
  correctCount: number;
  wrongCount: number;
  unattemptedCount: number;
  timeSpentSeconds: number;
  predictedRankBand: string;
  createdAt?: Timestamp;
}

export interface StudySessionRecord {
  id?: string;
  userId: string;
  subject: SubjectName | 'Mixed Revision';
  minutes: number;
  dateKey: string;
  notes: string;
  createdAt?: Timestamp;
}

export interface TutorChatRecord {
  id?: string;
  userId: string;
  subject: string;
  question: string;
  explanation: string;
  shortcutTrick: string;
  createdAt?: Timestamp;
}

export interface RevisionItemRecord {
  id?: string;
  userId: string;
  kind: 'note' | 'checklist';
  title: string;
  content: string;
  completed: boolean;
  subject: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface LeaderboardEntryRecord {
  userId: string;
  displayName: string;
  xp: number;
  accuracy: number;
  solvedCount: number;
  streakDays: number;
  rankTitle: string;
  updatedAt?: Timestamp;
}

export interface CustomQuestionRecord {
  id: string;
  questionId: string;
  subject: SubjectName;
  topic: string;
  year: number;
  difficulty: 'Easy' | 'Moderate' | 'Challenging';
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  shortcut: string;
  published: boolean;
  createdBy: string;
}

export interface CustomCurrentAffairRecord {
  id: string;
  itemId: string;
  month: string;
  category: 'Schemes' | 'Awards' | 'Sports' | 'Science' | 'Economy' | 'International';
  title: string;
  summary: string;
  oneLiner: string;
  examAngle: string;
  published: boolean;
  createdBy: string;
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  return result.user;
}

export async function signUpWithEmail(
  name: string,
  email: string,
  password: string,
): Promise<User> {
  const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const cleanName = name.trim().slice(0, 80) || 'Oceanous Scholar';
  await updateProfile(result.user, { displayName: cleanName });
  await sendEmailVerification(result.user);
  return result.user;
}

export async function resetUserPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function resendVerificationEmail(user: User): Promise<void> {
  await sendEmailVerification(user);
}

export async function reloadCurrentUser(): Promise<User | null> {
  if (!auth.currentUser) return null;
  await auth.currentUser.reload();
  return auth.currentUser;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
}

export async function ensureUserProfile(user: User): Promise<UserProfileRecord> {
  const uid = user.uid;
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfileRecord;
    }
    const defaultProfile = {
      userId: uid,
      displayName: (user.displayName || 'Oceanous Scholar').trim().slice(0, 80) || 'Oceanous Scholar',
      examDate: '2026-07-15',
      dailyTargetQuestions: 60,
      dailyTargetMinutes: 180,
      theme: 'dark' as const,
      fontSize: 'standard' as const,
      language: 'English' as const,
      notificationsEnabled: true,
      reducedMotion: false,
      highContrast: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, defaultProfile);
    return {
      ...defaultProfile,
      createdAt: undefined,
      updatedAt: undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileSettings(
  uid: string,
  updates: Partial<
    Pick<
      UserProfileRecord,
      | 'displayName'
      | 'examDate'
      | 'dailyTargetQuestions'
      | 'dailyTargetMinutes'
      | 'theme'
      | 'fontSize'
      | 'language'
      | 'notificationsEnabled'
      | 'reducedMotion'
      | 'highContrast'
    >
  >,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.examDate && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(updates.examDate)) {
      payload.examDate = updates.examDate;
    }
    if (typeof updates.dailyTargetQuestions === 'number') {
      payload.dailyTargetQuestions = Math.max(5, Math.min(500, Math.round(updates.dailyTargetQuestions)));
    }
    if (typeof updates.dailyTargetMinutes === 'number') {
      payload.dailyTargetMinutes = Math.max(15, Math.min(960, Math.round(updates.dailyTargetMinutes)));
    }
    if (typeof updates.displayName === 'string' && updates.displayName.trim()) {
      payload.displayName = updates.displayName.trim().slice(0, 80);
    }
    if (updates.theme === 'dark' || updates.theme === 'light') {
      payload.theme = updates.theme;
    }
    if (updates.fontSize === 'compact' || updates.fontSize === 'standard' || updates.fontSize === 'large') {
      payload.fontSize = updates.fontSize;
    }
    if (updates.language === 'English' || updates.language === 'Bilingual') {
      payload.language = updates.language;
    }
    if (typeof updates.notificationsEnabled === 'boolean') {
      payload.notificationsEnabled = updates.notificationsEnabled;
    }
    if (typeof updates.reducedMotion === 'boolean') {
      payload.reducedMotion = updates.reducedMotion;
    }
    if (typeof updates.highContrast === 'boolean') {
      payload.highContrast = updates.highContrast;
    }

    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserProgress(uid: string): Promise<{
  progressMap: Record<string, QuestionProgressRecord>;
  mockAttempts: MockAttemptRecord[];
  studySessions: StudySessionRecord[];
  tutorChats: TutorChatRecord[];
  revisionItems: RevisionItemRecord[];
}> {
  const progressPath = `users/${uid}/questionProgress`;
  const attemptsPath = `users/${uid}/mockAttempts`;
  const sessionsPath = `users/${uid}/studySessions`;
  const chatsPath = `users/${uid}/tutorChats`;
  const revisionPath = `users/${uid}/revisionItems`;

  let progressSnap;
  try {
    progressSnap = await getDocs(query(collection(db, 'users', uid, 'questionProgress'), limit(250)));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, progressPath);
  }

  let attemptsSnap;
  try {
    attemptsSnap = await getDocs(
      query(collection(db, 'users', uid, 'mockAttempts'), orderBy('createdAt', 'desc'), limit(40)),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, attemptsPath);
  }

  let sessionsSnap;
  try {
    sessionsSnap = await getDocs(
      query(collection(db, 'users', uid, 'studySessions'), orderBy('createdAt', 'desc'), limit(90)),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, sessionsPath);
  }

  let chatsSnap;
  try {
    chatsSnap = await getDocs(
      query(collection(db, 'users', uid, 'tutorChats'), orderBy('createdAt', 'desc'), limit(25)),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, chatsPath);
  }

  let revisionSnap;
  try {
    revisionSnap = await getDocs(
      query(collection(db, 'users', uid, 'revisionItems'), orderBy('createdAt', 'desc'), limit(60)),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, revisionPath);
  }

  const progressMap: Record<string, QuestionProgressRecord> = {};
  progressSnap.forEach((d) => {
    progressMap[d.id] = d.data() as QuestionProgressRecord;
  });

  const mockAttempts: MockAttemptRecord[] = [];
  attemptsSnap.forEach((d) => {
    mockAttempts.push({ id: d.id, ...(d.data() as MockAttemptRecord) });
  });

  const studySessions: StudySessionRecord[] = [];
  sessionsSnap.forEach((d) => {
    studySessions.push({ id: d.id, ...(d.data() as StudySessionRecord) });
  });

  const tutorChats: TutorChatRecord[] = [];
  chatsSnap.forEach((d) => {
    tutorChats.push({ id: d.id, ...(d.data() as TutorChatRecord) });
  });

  const revisionItems: RevisionItemRecord[] = [];
  revisionSnap.forEach((d) => {
    revisionItems.push({ id: d.id, ...(d.data() as RevisionItemRecord) });
  });

  return { progressMap, mockAttempts, studySessions, tutorChats, revisionItems };
}

export async function upsertQuestionProgress(
  uid: string,
  item: {
    questionId: string;
    subject: SubjectName;
    topic: string;
    bookmarked?: boolean;
    favourite?: boolean;
    attemptResult?: { isCorrect: boolean; selectedIndex: number };
  },
  existing?: QuestionProgressRecord,
): Promise<QuestionProgressRecord> {
  const qId = sanitizeId(item.questionId);
  const path = `users/${uid}/questionProgress/${qId}`;

  try {
    const ref = doc(db, 'users', uid, 'questionProgress', qId);

    if (!existing) {
      const nextAttempts = item.attemptResult ? 1 : 0;
      const nextCorrect = item.attemptResult?.isCorrect ? 1 : 0;
      const nextWrong = item.attemptResult ? !item.attemptResult.isCorrect : false;
      const nextIndex = item.attemptResult ? item.attemptResult.selectedIndex : -1;

      const record = {
        userId: uid,
        questionId: qId,
        subject: item.subject,
        topic: item.topic.slice(0, 120),
        bookmarked: Boolean(item.bookmarked),
        favourite: Boolean(item.favourite),
        attempts: nextAttempts,
        correctCount: nextCorrect,
        lastWrong: nextWrong,
        lastSelectedIndex: nextIndex,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(ref, record);
      return {
        ...record,
        createdAt: undefined,
        updatedAt: undefined,
      };
    }

    const updatePayload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };

    const nextState: QuestionProgressRecord = { ...existing };

    if (typeof item.bookmarked === 'boolean') {
      updatePayload.bookmarked = item.bookmarked;
      nextState.bookmarked = item.bookmarked;
    }
    if (typeof item.favourite === 'boolean') {
      updatePayload.favourite = item.favourite;
      nextState.favourite = item.favourite;
    }
    if (item.attemptResult) {
      const attempts = existing.attempts + 1;
      const correctCount = existing.correctCount + (item.attemptResult.isCorrect ? 1 : 0);
      const lastWrong = !item.attemptResult.isCorrect;
      const lastSelectedIndex = item.attemptResult.selectedIndex;

      updatePayload.attempts = attempts;
      updatePayload.correctCount = correctCount;
      updatePayload.lastWrong = lastWrong;
      updatePayload.lastSelectedIndex = lastSelectedIndex;

      nextState.attempts = attempts;
      nextState.correctCount = correctCount;
      nextState.lastWrong = lastWrong;
      nextState.lastSelectedIndex = lastSelectedIndex;
    }

    await updateDoc(ref, updatePayload);
    return nextState;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveMockAttempt(
  uid: string,
  attempt: Omit<MockAttemptRecord, 'id' | 'userId' | 'createdAt'>,
): Promise<MockAttemptRecord> {
  const attemptId = `attempt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `users/${uid}/mockAttempts/${attemptId}`;
  try {
    const clean = {
      userId: uid,
      testId: sanitizeId(attempt.testId),
      testTitle: attempt.testTitle.slice(0, 140),
      mode: attempt.mode,
      score: Number(attempt.score.toFixed(2)),
      maxScore: attempt.maxScore,
      accuracy: Number(attempt.accuracy.toFixed(1)),
      correctCount: attempt.correctCount,
      wrongCount: attempt.wrongCount,
      unattemptedCount: attempt.unattemptedCount,
      timeSpentSeconds: Math.max(0, Math.min(7200, Math.round(attempt.timeSpentSeconds))),
      predictedRankBand: attempt.predictedRankBand.slice(0, 80),
      createdAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'users', uid, 'mockAttempts', attemptId), clean);
    return {
      ...clean,
      id: attemptId,
      createdAt: undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveStudySession(
  uid: string,
  session: Omit<StudySessionRecord, 'id' | 'userId' | 'createdAt'>,
): Promise<StudySessionRecord> {
  const sessionId = `study_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `users/${uid}/studySessions/${sessionId}`;
  try {
    const clean = {
      userId: uid,
      subject: session.subject,
      minutes: Math.max(1, Math.min(600, Math.round(session.minutes))),
      dateKey: session.dateKey,
      notes: (session.notes || '').slice(0, 200),
      createdAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'users', uid, 'studySessions', sessionId), clean);
    return {
      ...clean,
      id: sessionId,
      createdAt: undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveTutorChat(
  uid: string,
  entry: Omit<TutorChatRecord, 'id' | 'userId' | 'createdAt'>,
): Promise<TutorChatRecord> {
  const chatId = `tutor_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `users/${uid}/tutorChats/${chatId}`;
  try {
    const clean = {
      userId: uid,
      subject: entry.subject.slice(0, 60) || 'General',
      question: entry.question.slice(0, 1000),
      explanation: entry.explanation.slice(0, 8000),
      shortcutTrick: (entry.shortcutTrick || '').slice(0, 1000),
      createdAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'users', uid, 'tutorChats', chatId), clean);
    return {
      ...clean,
      id: chatId,
      createdAt: undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createRevisionItem(
  uid: string,
  item: Omit<RevisionItemRecord, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
): Promise<RevisionItemRecord> {
  const itemId = `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `users/${uid}/revisionItems/${itemId}`;
  try {
    const clean = {
      userId: uid,
      kind: item.kind,
      title: item.title.trim().slice(0, 160),
      content: (item.content || '').trim().slice(0, 2000),
      completed: Boolean(item.completed),
      subject: item.subject.slice(0, 40) || 'General',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'users', uid, 'revisionItems', itemId), clean);
    return {
      ...clean,
      id: itemId,
      createdAt: undefined,
      updatedAt: undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleRevisionItem(
  uid: string,
  itemId: string,
  completed: boolean,
): Promise<void> {
  const path = `users/${uid}/revisionItems/${itemId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'revisionItems', itemId), {
      completed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteRevisionItem(uid: string, itemId: string): Promise<void> {
  const path = `users/${uid}/revisionItems/${itemId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'revisionItems', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncLeaderboardEntry(
  uid: string,
  entry: Omit<LeaderboardEntryRecord, 'userId' | 'updatedAt'>,
): Promise<void> {
  const path = `leaderboard/${uid}`;
  try {
    const clean = {
      userId: uid,
      displayName: (entry.displayName || 'Oceanous Scholar').trim().slice(0, 80) || 'Oceanous Scholar',
      xp: Math.max(0, Math.min(1000000, Math.round(entry.xp))),
      accuracy: Math.max(0, Math.min(100, Number(entry.accuracy.toFixed(1)))),
      solvedCount: Math.max(0, Math.min(100000, Math.round(entry.solvedCount))),
      streakDays: Math.max(0, Math.min(3650, Math.round(entry.streakDays))),
      rankTitle: (entry.rankTitle || 'Aspirant').slice(0, 60),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'leaderboard', uid), clean, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchLeaderboard(): Promise<LeaderboardEntryRecord[]> {
  const path = 'leaderboard';
  try {
    const snap = await getDocs(
      query(collection(db, 'leaderboard'), where('xp', '>=', 0), orderBy('xp', 'desc'), limit(20)),
    );
    const items: LeaderboardEntryRecord[] = [];
    snap.forEach((d) => {
      items.push(d.data() as LeaderboardEntryRecord);
    });
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchCustomQuestions(includeUnpublished = false): Promise<CustomQuestionRecord[]> {
  const path = 'questions';
  try {
    const q = includeUnpublished
      ? query(collection(db, 'questions'), orderBy('createdAt', 'desc'), limit(50))
      : query(collection(db, 'questions'), where('published', '==', true), limit(50));
    const snap = await getDocs(q);
    const items: CustomQuestionRecord[] = [];
    snap.forEach((d) => {
      const data = d.data() as Omit<CustomQuestionRecord, 'id'>;
      items.push({ id: d.id, ...data });
    });
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCustomQuestion(
  uid: string,
  input: Omit<CustomQuestionRecord, 'id' | 'questionId' | 'createdBy'>,
): Promise<CustomQuestionRecord> {
  const questionId = `cq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `questions/${questionId}`;
  try {
    const clean = {
      questionId,
      subject: input.subject,
      topic: input.topic.trim().slice(0, 120),
      year: Math.max(2018, Math.min(2026, Math.round(input.year))),
      difficulty: input.difficulty,
      question: input.question.trim().slice(0, 1200),
      options: input.options.map((o) => o.trim().slice(0, 400)) as [string, string, string, string],
      correctIndex: Math.max(0, Math.min(3, Math.round(input.correctIndex))),
      explanation: input.explanation.trim().slice(0, 2000),
      shortcut: input.shortcut.trim().slice(0, 600),
      published: Boolean(input.published),
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'questions', questionId), clean);
    return {
      id: questionId,
      questionId,
      subject: clean.subject,
      topic: clean.topic,
      year: clean.year,
      difficulty: clean.difficulty,
      question: clean.question,
      options: clean.options,
      correctIndex: clean.correctIndex,
      explanation: clean.explanation,
      shortcut: clean.shortcut,
      published: clean.published,
      createdBy: clean.createdBy,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCustomQuestion(questionId: string): Promise<void> {
  const path = `questions/${questionId}`;
  try {
    await deleteDoc(doc(db, 'questions', questionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchCustomCurrentAffairs(
  includeUnpublished = false,
): Promise<CustomCurrentAffairRecord[]> {
  const path = 'current_affairs';
  try {
    const q = includeUnpublished
      ? query(collection(db, 'current_affairs'), orderBy('createdAt', 'desc'), limit(50))
      : query(collection(db, 'current_affairs'), where('published', '==', true), limit(50));
    const snap = await getDocs(q);
    const items: CustomCurrentAffairRecord[] = [];
    snap.forEach((d) => {
      const data = d.data() as Omit<CustomCurrentAffairRecord, 'id'>;
      items.push({ id: d.id, ...data });
    });
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCustomCurrentAffair(
  uid: string,
  input: Omit<CustomCurrentAffairRecord, 'id' | 'itemId' | 'createdBy'>,
): Promise<CustomCurrentAffairRecord> {
  const itemId = `cca_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `current_affairs/${itemId}`;
  try {
    const clean = {
      itemId,
      month: input.month.trim().slice(0, 40),
      category: input.category,
      title: input.title.trim().slice(0, 180),
      summary: input.summary.trim().slice(0, 1200),
      oneLiner: input.oneLiner.trim().slice(0, 320),
      examAngle: input.examAngle.trim().slice(0, 400),
      published: Boolean(input.published),
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'current_affairs', itemId), clean);
    return {
      id: itemId,
      itemId,
      month: clean.month,
      category: clean.category,
      title: clean.title,
      summary: clean.summary,
      oneLiner: clean.oneLiner,
      examAngle: clean.examAngle,
      published: clean.published,
      createdBy: clean.createdBy,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCustomCurrentAffair(itemId: string): Promise<void> {
  const path = `current_affairs/${itemId}`;
  try {
    await deleteDoc(doc(db, 'current_affairs', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
