import type { Answer, ExamPaper, Question, QuestionType, QuizMode } from '../types';

export interface QuizPrefs {
  shuffle: boolean;
  skipSA: boolean;
  activeTab: 'modules' | 'practice' | 'mock';
  probScope: 'all' | 'focus';
}

export interface CompletedExamRecord {
  pct: number;
  earned: number;
  total: number;
  completedAt: number;
}

export interface SavedAnswerRecord {
  qIndex: number;
  qNum: number;
  selected: string;
  correct: string;
  isCorrect: boolean;
  timeSpent: number;
  response?: string;
  pendingSelfGrade?: boolean;
}

export interface SavedSession {
  screen: 'quiz' | 'summary';
  courseId: string;
  mode: QuizMode;
  moduleFilter: string | null;
  tierFilter: string | null;
  typeFilter: QuestionType | 'all';
  currentIndex: number;
  elapsed: number;
  totalElapsed: number;
  examPaperNum?: number;
  poolNums: number[];
  answers: SavedAnswerRecord[];
}

export interface PersistedAppState {
  version: 1;
  updatedAt: number;
  prefs: QuizPrefs;
  completedExams: Record<string, Record<string, CompletedExamRecord>>;
  missedIds: Record<string, number[]>;
  session: SavedSession | null;
}

const STORAGE_KEY = 'cmpe-quiz:state:v1';

export const DEFAULT_PREFS: QuizPrefs = {
  shuffle: true,
  skipSA: false,
  activeTab: 'modules',
  probScope: 'focus',
};

export function createDefaultState(): PersistedAppState {
  return {
    version: 1,
    updatedAt: 0,
    prefs: { ...DEFAULT_PREFS },
    completedExams: {},
    missedIds: {},
    session: null,
  };
}

export function loadLocalState(): PersistedAppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    if (parsed.version !== 1) return createDefaultState();
    return {
      version: 1,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
      prefs: { ...DEFAULT_PREFS, ...(parsed.prefs || {}) },
      completedExams: parsed.completedExams || {},
      missedIds: parsed.missedIds || {},
      session: parsed.session ?? null,
    };
  } catch {
    return createDefaultState();
  }
}

export function saveLocalState(state: PersistedAppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota/private-mode storage errors
  }
}

export function mergeStates(local: PersistedAppState, remote: PersistedAppState | null): PersistedAppState {
  if (!remote || remote.version !== 1) return local;
  const primary = remote.updatedAt > local.updatedAt ? remote : local;
  const secondary = primary === remote ? local : remote;

  const completedExams: PersistedAppState['completedExams'] = { ...secondary.completedExams };
  for (const [cId, papers] of Object.entries(primary.completedExams)) {
    completedExams[cId] = { ...(completedExams[cId] || {}), ...papers };
    for (const [pNum, rec] of Object.entries(secondary.completedExams[cId] || {})) {
      const pRec = completedExams[cId][pNum];
      if (!pRec || rec.completedAt > pRec.completedAt) {
        completedExams[cId][pNum] = rec;
      }
    }
  }

  return {
    version: 1,
    updatedAt: Math.max(local.updatedAt, remote.updatedAt),
    prefs: primary.prefs,
    completedExams,
    missedIds: primary.missedIds,
    session: primary.session,
  };
}

export function serializeAnswers(answers: Answer[]): SavedAnswerRecord[] {
  return answers.map((a) => ({
    qIndex: a.qIndex,
    qNum: a.question.num,
    selected: a.selected,
    correct: a.correct,
    isCorrect: a.isCorrect,
    timeSpent: a.timeSpent,
    response: a.response,
    pendingSelfGrade: a.pendingSelfGrade,
  }));
}

export function rehydrateSessionPool(
  session: SavedSession,
  allQ: Question[],
  exams?: ExamPaper[],
): Question[] {
  if (session.mode === 'exam' && session.examPaperNum != null && exams) {
    const paper = exams.find((p) => p.paperNum === session.examPaperNum);
    if (paper) {
      return paper.sections.flatMap((sec) =>
        sec.questions.map((q) => ({ ...q, points: sec.pointsEach }))
      );
    }
  }
  const byNum = new Map<number, Question>();
  for (const q of allQ) byNum.set(q.num, q);
  return session.poolNums.map((n) => byNum.get(n)).filter((q): q is Question => !!q);
}

export function rehydrateAnswers(
  records: SavedAnswerRecord[],
  questions: Question[],
): Answer[] {
  const byNum = new Map<number, Question>();
  for (const q of questions) byNum.set(q.num, q);
  const out: Answer[] = [];
  for (const r of records) {
    const q = questions[r.qIndex] ?? byNum.get(r.qNum);
    if (!q) continue;
    out.push({
      qIndex: r.qIndex,
      question: q,
      selected: r.selected,
      correct: r.correct,
      isCorrect: r.isCorrect,
      timeSpent: r.timeSpent,
      response: r.response,
      pendingSelfGrade: r.pendingSelfGrade,
    });
  }
  return out;
}
