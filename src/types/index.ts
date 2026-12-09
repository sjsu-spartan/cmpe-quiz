export type QuestionType = 'mcq' | 'tf' | 'sa';
export type TypeFilter = QuestionType | 'all' | 'tf_mcq';

export function matchesTypeFilter(q: { type?: QuestionType }, filter: TypeFilter): boolean {
  const t = q.type ?? 'mcq';
  if (filter === 'all') return true;
  if (filter === 'tf_mcq') return t !== 'sa';
  return t === filter;
}

export interface Question {
  num: number;
  /** Defaults to 'mcq' when omitted, for backward compatibility with existing data files. */
  type?: QuestionType;
  question: string;
  /** Required for 'mcq'/'tf' questions; a letter -> choice-text map (2 entries for tf, usually 4 for mcq). */
  options?: Record<string, string>;
  /** Required for 'mcq'/'tf' questions; the correct option letter. */
  answer?: string;
  explanation?: string;
  /** True when the question is in its module's focus set (the shorter review set). */
  focus?: boolean;
  /** Optional plain-language retelling of the explanation, shown in its own box. */
  eli5?: string;
  /** Required for 'sa' (short-answer) questions; the worked answer/approach shown on reveal. */
  answerText?: string;
  tier: string;
  optionContext?: Record<string, string>;
  lectureReference?: string;
  studyGuideFile?: string;
  keyConcept?: string;
  /** Point value for this question within a specific mock-exam paper. Only set on
   * questions loaded from an exams-<course>.json paper; absent for the regular
   * practice-question banks, which score by count, not points. */
  points?: number;
  /** Outline module id (m1..m6) this question counts toward. Only set on mock-exam questions. */
  module?: string;
  /** Outline topic this question counts toward. Only set on mock-exam questions. */
  topic?: string;
}

export interface ExamSection {
  type: QuestionType;
  label: string;
  pointsEach: number;
  questions: Question[];
}

export interface ExamPaper {
  paperNum: number;
  totalPoints: number;
  totalQuestions: number;
  postMidtermShare: number;
  /** Questions per outline module (m1..m6), from generate_mock_exams.py. */
  moduleCounts?: Record<string, number>;
  /** Questions per topic, keyed "m1|Topic name". */
  topicCounts?: Record<string, number>;
  /** Module weights actually used for this paper, after dropping modules with no questions. */
  moduleWeights?: Record<string, number>;
  sections: ExamSection[];
}

export interface ExamModule {
  id: string;
  number: number;
  name: string;
  /** Fraction of the exam, from the instructor's outline (0.2 means 20%). */
  weight: number;
  phase: 'pre' | 'post';
  parts: number[];
  /** Outline bullets with their share of the exam. Present once a module is split into topics. */
  topics?: { name: string; parts: number[]; weight: number }[];
  gaps: string[];
}

export interface ExamModulesInfo {
  note: string;
  statedSplit: { pre: number; post: number };
  moduleSplit: { pre: number; post: number };
  midtermCutoff: number;
  modules: ExamModule[];
  outsideOutline: number[];
}

export interface FormulaItem {
  name: string;
  latex: string;
}

export interface FormulaSection {
  module: string;
  formulas: FormulaItem[];
}

export interface StudyGuide {
  id: string;
  file: string;
  label: string;
  group?: string;
  subgroup?: string;
}

export interface Course {
  id: string;
  code: string;
  name: string;
  description: string;
  questionFile?: string;
  questionFiles?: string[];
  formulaFile?: string;
  /** Path to an exams-<course>.json file of pre-generated mock-exam papers
   * (see tools/scripts/generate_mock_exams.py in the spartan-msai repo).
   * Omit for courses without mock exams; the Mock Exam UI section is hidden. */
  examFile?: string;
  enableShuffle: boolean;
  studyGuides: StudyGuide[];
}

export interface AppConfig {
  title: string;
  subtitle: string;
  enableBackButton: boolean;
  showFormulas: boolean;
  googleClientId?: string;
  courses: Course[];
}

export interface Answer {
  qIndex: number;
  question: Question;
  selected: string;
  correct: string;
  isCorrect: boolean;
  timeSpent: number;
  /** Free-text response typed during an exam-mode short-answer question. Only
   * set for exam mode; practice-mode SA uses the immediate self-grade flow
   * instead and never populates this. */
  response?: string;
  /** For exam-mode short-answer questions: true/false once self-graded on the
   * Results screen, undefined/null while awaiting grading. isCorrect stays
   * false until this is set, so the point total only reflects self-graded SA
   * answers, not unreviewed ones. */
  pendingSelfGrade?: boolean;
}

export type QuizMode = 'all' | 'quick' | 'tier' | 'part' | 'custom' | 'exam' | 'focus';

export interface QuizState {
  courseId: string;
  questions: Question[];
  currentIndex: number;
  score: number;
  answered: number;
  answers: Answer[];
  mode: QuizMode;
  moduleFilter: string | null;
  /** Set only when a quiz was started with a Part + Tier combo filter (mode 'part'
   * with an additional tier narrowing); null otherwise. */
  tierFilter: string | null;
}

export type Screen = 'course' | 'mode' | 'quiz' | 'summary';
