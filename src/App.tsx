import { useState, useEffect, useCallback, useRef } from 'react';
import { useConfig } from './hooks/useConfig';
import { useQuestions } from './hooks/useQuestions';
import { useTheme } from './hooks/useTheme';
import { useTimer } from './hooks/useTimer';
import { useQuiz } from './hooks/useQuiz';
import { courseThemes } from './utils/themes';
import { Header } from './components/Header';
import { CourseSelection } from './components/CourseSelection';
import { ModeSelection } from './components/ModeSelection';
import { QuizScreen } from './components/QuizScreen';
import { SummaryScreen } from './components/SummaryScreen';
import { FormulaSheet } from './components/FormulaSheet';
import { ShortAnswerSheet } from './components/ShortAnswerSheet';
import { SyncModal, type DriveSyncStatus } from './components/SyncModal';
import { StatsModal } from './components/StatsModal';
import { StudyGuide, type DirectGuideTarget } from './components/StudyGuide';
import {
  loadLocalState,
  mergeStates,
  rehydrateAnswers,
  rehydrateSessionPool,
  saveLocalState,
  serializeAnswers,
  type PersistedAppState,
  type QuizPrefs,
} from './utils/storage';
import {
  clearDriveToken,
  getActiveDriveToken,
  getStoredClientId,
  isDriveLinked,
  loadFromDrive,
  requestDriveToken,
  saveToDrive,
  setStoredClientId,
} from './utils/googleDrive';
import type { ExamPaper, Question, Screen } from './types';

export default function App() {
  const { config, loading: configLoading, error: configError } = useConfig();
  const { questions: allQuestions, formulas, exams, examModules, loading: dataLoading } = useQuestions(config);
  const { theme, toggle: toggleTheme } = useTheme();
  const timer = useTimer();
  const quiz = useQuiz();

  const [screen, setScreen] = useState<Screen>('course');
  const [showFormula, setShowFormula] = useState(false);
  const [showShortAnswers, setShowShortAnswers] = useState(false);
  const [showStudyGuide, setShowStudyGuide] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [directStudyGuide, setDirectStudyGuide] = useState<DirectGuideTarget | null>(null);

  const [persisted, setPersisted] = useState<PersistedAppState>(() => loadLocalState());
  const [driveStatus, setDriveStatus] = useState<DriveSyncStatus>('local');
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [clientId, setClientId] = useState<string>(() => getStoredClientId());
  const hydratedRef = useRef(false);
  const autoDriveSyncRef = useRef(false);
  const sessionRunIdRef = useRef<string>(`run-${Date.now()}`);
  const driveSaveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (config?.googleClientId) {
      setClientId(getStoredClientId(config.googleClientId));
    }
  }, [config?.googleClientId]);

  const course = config?.courses.find((c) => c.id === quiz.courseId);
  const courseTitle = course ? `${course.code} — ${course.name}` : '';
  const headerTitle =
    screen === 'course'
      ? ''
      : screen === 'mode' && quiz.courseId
      ? courseTitle
      : screen === 'quiz' || screen === 'summary'
      ? courseTitle
      : config?.title || 'Gradient';
  const headerSubtitle =
    (screen === 'quiz' || screen === 'summary') && quiz.moduleFilter
      ? quiz.tierFilter
        ? `${quiz.moduleFilter} · ${quiz.tierFilter.replace(/^Tier \d+ — /, '')}`
        : quiz.moduleFilter.replace(/^Tier \d+ — /, '')
      : undefined;

  const questionCounts: Record<string, number> = {};
  const tierCounts: Record<string, Record<string, number>> = {};
  for (const c of config?.courses || []) {
    const qs = allQuestions[c.id] ?? [];
    questionCounts[c.id] = qs.length;
    const tiers: Record<string, number> = {};
    for (const q of qs) {
      const t = q.tier?.replace(/^Tier \d+ — /, '') || 'General';
      tiers[t] = (tiers[t] || 0) + 1;
    }
    tierCounts[c.id] = tiers;
  }

  const handleSelectCourse = useCallback((courseId: string) => {
    quiz.initQuiz(courseId, [], 0, 'all', true);
    window.location.hash = courseId;
    setScreen('mode');
  }, [quiz]);

  const handlePrefsChange = useCallback((patch: Partial<QuizPrefs>) => {
    setPersisted((prev) => {
      const next: PersistedAppState = {
        ...prev,
        updatedAt: Date.now(),
        prefs: { ...prev.prefs, ...patch },
      };
      saveLocalState(next);
      return next;
    });
  }, []);

  const handleStartMissed = useCallback((shouldShuffle: boolean) => {
    if (!quiz.courseId) return;
    const allQ = allQuestions[quiz.courseId] || [];
    const missedSet = new Set(persisted.missedIds[quiz.courseId] || []);
    const subset = allQ.filter((q) => missedSet.has(q.num));
    if (subset.length === 0) return;
    sessionRunIdRef.current = `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    quiz.restoreQuiz({
      courseId: quiz.courseId,
      pool: shouldShuffle ? [...subset].sort(() => Math.random() - 0.5) : subset,
      typeFilter: 'all',
      currentIndex: 0,
      answers: [],
      mode: 'custom',
      moduleFilter: 'Missed Questions',
      tierFilter: null,
      examPaper: null,
      elapsed: 0,
    });
    timer.start(0);
    setScreen('quiz');
  }, [quiz, allQuestions, persisted.missedIds, timer]);

  const handleStartQuiz = useCallback((count: number, tier?: string, part?: string, shouldShuffle = true, parts?: string[], filterLabel?: string, focus = false) => {
    if (!quiz.courseId) return;
    const allQ = allQuestions[quiz.courseId];
    if (!allQ || allQ.length === 0) return;
    const quizMode = focus ? 'focus' : (part || (parts && parts.length > 0)) ? 'part' : tier ? 'tier' : count >= allQ.length ? 'all' : 'quick';
    sessionRunIdRef.current = `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    quiz.initQuiz(quiz.courseId, allQ, count, quizMode, shouldShuffle, tier, part, parts, filterLabel);
    timer.start();
    setScreen('quiz');
  }, [quiz, allQuestions, timer]);

  const handleStartExam = useCallback((paper: ExamPaper) => {
    if (!quiz.courseId) return;
    sessionRunIdRef.current = `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    quiz.initExam(quiz.courseId, paper, true);
    timer.start();
    setScreen('quiz');
  }, [quiz, timer]);

  const handleSelectAnswer = useCallback((selected: string, timeSpent: number) => {
    quiz.selectAnswer(selected, timeSpent);
  }, [quiz]);

  const handleSelfGrade = useCallback((isCorrect: boolean, timeSpent: number) => {
    quiz.selfGradeAnswer(isCorrect, timeSpent);
  }, [quiz]);

  const handleRecordExamSAResponse = useCallback((response: string, timeSpent: number) => {
    quiz.recordExamSAResponse(response, timeSpent);
  }, [quiz]);

  const handleNext = useCallback(() => {
    if (quiz.currentIndex >= quiz.questions.length - 1) {
      timer.stop();
      setScreen('summary');
    } else {
      quiz.nextQuestion();
    }
  }, [quiz, timer]);

  const handlePrev = useCallback(() => {
    quiz.prevQuestion();
  }, [quiz]);

  const handleGradeExamSA = useCallback((qIndex: number, isCorrect: boolean) => {
    quiz.gradeExamSA(qIndex, isCorrect);
  }, [quiz]);

  const handleExit = useCallback(() => {
    if (quiz.answered === 0) {
      timer.stop();
      timer.reset();
      setScreen('mode');
      return;
    }
    if (confirm(`Exit quiz? You've answered ${quiz.answered} of ${quiz.questions.length} questions.`)) {
      timer.stop();
      setScreen('summary');
    }
  }, [quiz, timer]);

  const handleRestart = useCallback(() => {
    timer.reset();
    if (!quiz.courseId) return;
    sessionRunIdRef.current = `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    if (quiz.mode === 'exam') {
      if (quiz.examPaper) {
        quiz.initExam(quiz.courseId, quiz.examPaper, true);
        timer.start();
        setScreen('quiz');
      }
      return;
    }
    const allQ = allQuestions[quiz.courseId];
    if (allQ) {
      const restartTier = quiz.mode === 'tier'
        ? quiz.moduleFilter
        : quiz.mode === 'part'
        ? quiz.tierFilter
        : undefined;
      const restartPart = quiz.mode === 'part' ? quiz.moduleFilter : undefined;
      // sessionPool is the session as started, before any in-quiz type filter, so a restart keeps its size.
      const focusParts = quiz.mode === 'focus'
        ? [...new Set(quiz.sessionPool.map((q) => q.lectureReference).filter((r): r is string => !!r))]
        : undefined;
      quiz.initQuiz(quiz.courseId, allQ, quiz.sessionPool.length, quiz.mode, true, restartTier, restartPart, focusParts, quiz.mode === 'focus' ? quiz.moduleFilter : undefined);
      timer.start();
      setScreen('quiz');
    }
  }, [quiz, allQuestions, timer]);

  const handleBackToCourses = useCallback(() => {
    timer.stop();
    timer.reset();
    setShowFormula(false);
    setShowStudyGuide(false);
    setDirectStudyGuide(null);
    window.location.hash = '';
    setScreen('course');
  }, [timer]);

  const handleGoHome = useCallback(() => {
    if (screen === 'quiz' && quiz.answered > 0) {
      if (!confirm(`Return to Home? You've answered ${quiz.answered} of ${quiz.questions.length} questions.`)) {
        return;
      }
    }
    handleBackToCourses();
  }, [screen, quiz.answered, quiz.questions.length, handleBackToCourses]);

  const handleBackToMode = useCallback(() => {
    timer.stop();
    timer.reset();
    setScreen('mode');
  }, [timer]);

  const handleCloseFormula = useCallback(() => {
    setShowFormula(false);
  }, []);

  const handleCloseStudyGuide = useCallback(() => {
    setShowStudyGuide(false);
    setDirectStudyGuide(null);
  }, []);

  const handleOpenQuestionStudyGuide = useCallback((q: Question) => {
    if (q.studyGuideFile) {
      setDirectStudyGuide({
        file: q.studyGuideFile,
        label: q.lectureReference || 'Topic Study Guide',
      });
    } else {
      setDirectStudyGuide(null);
    }
    setShowStudyGuide(true);
  }, []);

  const handleClearDirectStudyGuide = useCallback(() => {
    setDirectStudyGuide(null);
  }, []);

  // Escape key to close modals
  // Restore saved session or URL hash once questions finish loading
  useEffect(() => {
    if (configLoading || dataLoading || hydratedRef.current) return;
    hydratedRef.current = true;
    const s = persisted.session;
    if (s && s.courseId && allQuestions[s.courseId]?.length) {
      const pool = rehydrateSessionPool(s, allQuestions[s.courseId], exams[s.courseId]);
      if (pool.length > 0) {
        const answers = rehydrateAnswers(s.answers, pool);
        const paper =
          s.mode === 'exam' && s.examPaperNum != null
            ? exams[s.courseId]?.find((p) => p.paperNum === s.examPaperNum) ?? null
            : null;
        sessionRunIdRef.current = s.sessionId || `run-${Date.now()}`;
        quiz.restoreQuiz({
          courseId: s.courseId,
          pool,
          typeFilter: s.typeFilter,
          currentIndex: s.currentIndex,
          answers,
          mode: s.mode,
          moduleFilter: s.moduleFilter,
          tierFilter: s.tierFilter,
          examPaper: paper,
          elapsed: s.elapsed,
        });
        window.location.hash = s.courseId;
        if (s.screen === 'quiz') timer.start(s.elapsed);
        setScreen(s.screen);
        return;
      }
    }
    const hashId = window.location.hash.replace(/^#/, '');
    if (hashId && config?.courses.some((c) => c.id === hashId)) {
      quiz.initQuiz(hashId, [], 0, 'all', true);
      setScreen('mode');
    }
  }, [configLoading, dataLoading, persisted.session, allQuestions, exams, config, quiz, timer]);

  const elapsedRef = useRef(timer.elapsed);
  elapsedRef.current = timer.elapsed;

  // Persist active session, completed mock exams, and missed question IDs locally + debounced to Drive
  useEffect(() => {
    if (!hydratedRef.current) return;
    setPersisted((prev) => {
      const nextSession =
        (screen === 'quiz' || screen === 'summary') && quiz.courseId && quiz.sessionPool.length > 0
          ? {
              sessionId: sessionRunIdRef.current,
              screen,
              courseId: quiz.courseId,
              mode: quiz.mode,
              moduleFilter: quiz.moduleFilter,
              tierFilter: quiz.tierFilter,
              typeFilter: quiz.typeFilter,
              currentIndex: quiz.currentIndex,
              elapsed: elapsedRef.current,
              totalElapsed: quiz.totalElapsed,
              examPaperNum: quiz.examPaper?.paperNum,
              poolNums: quiz.sessionPool.map((q) => q.num),
              answers: serializeAnswers(quiz.answers),
            }
          : null;

      const nextCompleted = { ...prev.completedExams };
      const nextMissed = { ...prev.missedIds };
      if (quiz.courseId && quiz.answers.length > 0) {
        const curSet = new Set(nextMissed[quiz.courseId] || []);
        for (const a of quiz.answers) {
          if (a.pendingSelfGrade) continue;
          if (a.isCorrect) curSet.delete(a.question.num);
          else curSet.add(a.question.num);
        }
        nextMissed[quiz.courseId] = [...curSet];
      }
      if (screen === 'summary' && quiz.courseId && quiz.mode === 'exam' && quiz.examPaper && quiz.pointsTotal > 0) {
        const pct = Math.round((quiz.pointsEarned / quiz.pointsTotal) * 100);
        const courseMap = { ...(nextCompleted[quiz.courseId] || {}) };
        const key = String(quiz.examPaper.paperNum);
        const existing = courseMap[key];
        if (!existing || pct >= existing.pct) {
          courseMap[key] = {
            pct,
            earned: quiz.pointsEarned,
            total: quiz.pointsTotal,
            completedAt: Date.now(),
          };
          nextCompleted[quiz.courseId] = courseMap;
        }
      }

      let nextHistory = prev.history || [];
      const nextStats = { ...(prev.stats || {}) };
      if (screen === 'summary' && quiz.courseId && quiz.questions.length > 0) {
        const runId = sessionRunIdRef.current;
        const graded = quiz.answers.filter((a) => !a.pendingSelfGrade);
        const correctCount = graded.filter((a) => a.isCorrect).length;
        const pct =
          quiz.mode === 'exam' && quiz.pointsTotal > 0
            ? Math.round((quiz.pointsEarned / quiz.pointsTotal) * 100)
            : Math.round((correctCount / quiz.questions.length) * 100);
        const label = quiz.examPaper
          ? `Mock Exam ${quiz.examPaper.paperNum}`
          : quiz.moduleFilter || (quiz.mode === 'all' ? 'All Questions' : 'Practice');
        const existingIdx = nextHistory.findIndex((h) => h.id === runId);
        if (existingIdx === -1) {
          nextHistory = [
            {
              id: runId,
              courseId: quiz.courseId,
              mode: quiz.mode,
              label,
              correct: correctCount,
              total: quiz.questions.length,
              pct,
              elapsed: quiz.totalElapsed,
              completedAt: Date.now(),
            },
            ...nextHistory,
          ].slice(0, 60);
          const prevCourse = nextStats[quiz.courseId] || { answered: 0, correct: 0, byModule: {} };
          const nextByMod = { ...prevCourse.byModule };
          for (const a of graded) {
            const modKey = a.question.lectureReference || 'General';
            const curMod = nextByMod[modKey] || { answered: 0, correct: 0 };
            nextByMod[modKey] = {
              answered: curMod.answered + 1,
              correct: curMod.correct + (a.isCorrect ? 1 : 0),
            };
          }
          nextStats[quiz.courseId] = {
            answered: prevCourse.answered + graded.length,
            correct: prevCourse.correct + correctCount,
            byModule: nextByMod,
          };
        } else {
          const prevEntry = nextHistory[existingIdx];
          if (prevEntry.correct !== correctCount || prevEntry.pct !== pct) {
            const deltaCorrect = correctCount - prevEntry.correct;
            nextHistory = nextHistory.map((h, idx) =>
              idx === existingIdx ? { ...h, correct: correctCount, pct } : h
            );
            const prevCourse = nextStats[quiz.courseId];
            if (prevCourse && deltaCorrect !== 0) {
              nextStats[quiz.courseId] = {
                ...prevCourse,
                correct: Math.max(0, prevCourse.correct + deltaCorrect),
              };
            }
          }
        }
      }

      const next: PersistedAppState = {
        ...prev,
        updatedAt: Date.now(),
        completedExams: nextCompleted,
        missedIds: nextMissed,
        history: nextHistory,
        stats: nextStats,
        session: nextSession,
      };
      saveLocalState(next);

      const tok = getActiveDriveToken();
      if (tok) {
        if (driveSaveTimerRef.current) window.clearTimeout(driveSaveTimerRef.current);
        const delayMs = screen === 'summary' ? 500 : 75_000;
        driveSaveTimerRef.current = window.setTimeout(() => {
          setDriveStatus('syncing');
          saveToDrive(tok, next)
            .then(() => {
              setDriveStatus('connected');
              setLastSyncedAt(Date.now());
              setDriveError(null);
            })
            .catch((err) => {
              setDriveStatus('error');
              setDriveError(err instanceof Error ? err.message : 'Drive sync failed');
            });
        }, delayMs);
      }
      return next;
    });
  }, [
    screen,
    quiz.courseId,
    quiz.mode,
    quiz.moduleFilter,
    quiz.tierFilter,
    quiz.typeFilter,
    quiz.currentIndex,
    quiz.sessionPool,
    quiz.answers,
    quiz.totalElapsed,
    quiz.examPaper,
    quiz.pointsEarned,
    quiz.pointsTotal,
  ]);

  const handleSyncWithDrive = useCallback(async (interactive = true, overrideClientId?: string) => {
    const cid = (overrideClientId ?? clientId).trim() || getStoredClientId(config?.googleClientId);
    if (!cid) {
      setDriveError('Enter a Google OAuth Web Client ID above first.');
      return;
    }
    try {
      setDriveStatus('syncing');
      setDriveError(null);
      const token = await requestDriveToken(cid, interactive);
      const remote = await loadFromDrive(token);
      const local = loadLocalState();
      const merged = mergeStates(local, remote);
      saveLocalState(merged);
      setPersisted(merged);
      await saveToDrive(token, merged);
      setDriveStatus('connected');
      setLastSyncedAt(Date.now());
    } catch (err) {
      setDriveStatus('error');
      setDriveError(err instanceof Error ? err.message : 'Google Drive unavailable; using local storage.');
    }
  }, [clientId, config?.googleClientId]);

  const handleDisconnectDrive = useCallback(() => {
    clearDriveToken(true);
    setDriveStatus('local');
    setDriveError(null);
  }, []);

  const handleSaveClientId = useCallback((id: string) => {
    setStoredClientId(id);
    setClientId(id.trim());
  }, []);

  const handleImportState = useCallback((imported: PersistedAppState) => {
    const merged = mergeStates(loadLocalState(), imported);
    saveLocalState(merged);
    setPersisted(merged);
    setShowSyncModal(false);
  }, []);

  const handleClearHistory = useCallback(() => {
    setPersisted((prev) => {
      const next: PersistedAppState = {
        ...prev,
        updatedAt: Date.now(),
        history: [],
        stats: {},
      };
      saveLocalState(next);
      return next;
    });
  }, []);

  useEffect(() => {
    if (configLoading || dataLoading || autoDriveSyncRef.current) return;
    const cid = clientId || getStoredClientId(config?.googleClientId);
    if (!cid) return;
    if (getActiveDriveToken() || isDriveLinked()) {
      autoDriveSyncRef.current = true;
      void handleSyncWithDrive(false, cid);
    }
  }, [configLoading, dataLoading, clientId, config?.googleClientId, handleSyncWithDrive]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowFormula(false);
        setShowStudyGuide(false);
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  if (configLoading || dataLoading) {
    return (
      <div className="app">
        <Header title="" theme={theme} onToggleTheme={toggleTheme} elapsed={0} showTimer={false} minimal />
        <div className="screen-content" style={{ textAlign: 'center', padding: '60px 20px' }}>
          <div style={{ fontSize: '2rem', marginBottom: 12 }}>📚</div>
          <p style={{ color: 'var(--color-text-2)' }}>Loading questions…</p>
        </div>
      </div>
    );
  }

  if (configError) {
    return (
      <div className="app">
        <Header title="⚠️ Error" theme={theme} onToggleTheme={toggleTheme} elapsed={0} showTimer={false} minimal />
        <div className="screen-content" style={{ textAlign: 'center', padding: 40 }}>
          <div className="card">
            <h2>⚠️ Failed to load</h2>
            <p style={{ color: 'var(--color-text-2)', marginTop: 12 }}>
              Make sure <code>data/config.json</code> exists.<br />
              This app must be served via HTTP (not file://).
            </p>
            <p style={{ color: 'var(--color-error)', marginTop: 8, fontSize: '0.85rem' }}>{configError}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <Header
        title={headerTitle}
        subtitle={headerSubtitle}
        theme={theme}
        onToggleTheme={toggleTheme}
        elapsed={timer.elapsed}
        showTimer={screen === 'quiz'}
        showFormula={screen === 'quiz' && !!(course?.formulaFile && formulas[quiz.courseId || '']?.length)}
        showStudyGuide={(screen === 'mode' || screen === 'quiz' || screen === 'summary') && !!(course?.studyGuides?.length)}
        onFormula={() => setShowFormula(true)}
        onStudyGuide={() => {
          setDirectStudyGuide(null);
          setShowStudyGuide(true);
        }}
        onHome={handleGoHome}
        showHome={screen !== 'course'}
        onExit={handleExit}
        showExit={screen === 'quiz'}
        syncStatus={driveStatus}
        onSync={() => setShowSyncModal(true)}
        onStats={() => setShowStatsModal(true)}
      />

      {screen === 'course' && config && (
        <CourseSelection
          courses={config.courses}
          questionCounts={questionCounts}
          tierCounts={tierCounts}
          onSelect={handleSelectCourse}
        />
      )}

      {screen === 'mode' && quiz.courseId && (
        <ModeSelection
          courseId={quiz.courseId}
          courseTitle={courseTitle}
          questions={allQuestions[quiz.courseId] || []}
          examPapers={exams[quiz.courseId]}
          examModules={quiz.courseId ? examModules[quiz.courseId] : undefined}
          prefs={persisted.prefs}
          onPrefsChange={handlePrefsChange}
          completedExams={persisted.completedExams[quiz.courseId]}
          missedCount={(persisted.missedIds[quiz.courseId] || []).length}
          onStartMissed={handleStartMissed}
          onStartQuiz={handleStartQuiz}
          onStartExam={handleStartExam}
          onBack={handleBackToCourses}
        />
      )}

      {screen === 'quiz' && (
        <QuizScreen
          questions={quiz.questions}
          currentIndex={quiz.currentIndex}
          answers={quiz.answers}
          score={quiz.score}
          answered={quiz.answered}
          elapsed={timer.elapsed}
          isExamMode={quiz.mode === 'exam'}
          sessionPool={quiz.sessionPool}
          typeFilter={quiz.typeFilter}
          onTypeFilterChange={quiz.setTypeFilter}
          onSelectAnswer={handleSelectAnswer}
          onSelfGrade={handleSelfGrade}
          onRecordExamSAResponse={handleRecordExamSAResponse}
          onNext={handleNext}
          onPrev={handlePrev}
          onExit={handleExit}
          onOpenStudyGuide={handleOpenQuestionStudyGuide}
          onOpenShortAnswers={() => setShowShortAnswers(true)}
        />
      )}

      {screen === 'summary' && (
        <SummaryScreen
          mode={quiz.mode}
          moduleFilter={quiz.moduleFilter}
          total={quiz.questions.length}
          score={quiz.score}
          elapsed={quiz.totalElapsed}
          answers={quiz.answers}
          onRestart={handleRestart}
          onBackToMode={handleBackToMode}
          onBackToCourses={handleBackToCourses}
          courseTitle={courseTitle}
          pointsEarned={quiz.pointsEarned}
          pointsTotal={quiz.pointsTotal}
          pendingSACount={quiz.pendingSACount}
          onGradeExamSA={handleGradeExamSA}
          onOpenStudyGuide={handleOpenQuestionStudyGuide}
          examModules={quiz.courseId ? examModules[quiz.courseId] : undefined}
        />
      )}

      {showFormula && formulas[quiz.courseId || ''] && (
        <FormulaSheet
          formulas={formulas[quiz.courseId || '']}
          onClose={handleCloseFormula}
        />
      )}

      {showShortAnswers && quiz.courseId && (
        <ShortAnswerSheet
          title={screen === 'quiz' ? (quiz.moduleFilter || courseTitle) : courseTitle}
          questions={screen === 'quiz' ? quiz.sessionPool : (allQuestions[quiz.courseId] ?? [])}
          onClose={() => setShowShortAnswers(false)}
        />
      )}

      {showStudyGuide && course?.studyGuides && (
        <StudyGuide
          guides={course.studyGuides}
          directGuide={directStudyGuide}
          onClearDirectGuide={handleClearDirectStudyGuide}
          onClose={handleCloseStudyGuide}
        />
      )}

      {showSyncModal && (
        <SyncModal
          status={driveStatus}
          lastSyncedAt={lastSyncedAt}
          errorMsg={driveError}
          clientId={clientId}
          hideClientIdInput={!!config?.googleClientId}
          onSaveClientId={handleSaveClientId}
          onConnectDrive={(overrideId) => void handleSyncWithDrive(true, overrideId)}
          onDisconnectDrive={handleDisconnectDrive}
          onSyncNow={() => void handleSyncWithDrive(false)}
          state={persisted}
          onImportState={handleImportState}
          onClose={() => setShowSyncModal(false)}
        />
      )}
      {showStatsModal && config && (
        <StatsModal
          courses={config.courses}
          activeCourseId={quiz.courseId}
          state={persisted}
          onClearHistory={handleClearHistory}
          onClose={() => setShowStatsModal(false)}
        />
      )}
    </div>
  );
}
