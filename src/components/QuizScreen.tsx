import { useState, useCallback, useEffect, useRef } from 'react';
import type { Question, Answer, TypeFilter } from '../types';
import { matchesTypeFilter } from '../types';
import { QuestionCard } from './QuestionCard';
import { SACard } from './SACard';
import { ExamSACard } from './ExamSACard';
import { MathText } from './MathText';
import { formatTime } from '../utils/formatTime';

interface QuizScreenProps {
  questions: Question[];
  currentIndex: number;
  answers: Answer[];
  score: number;
  answered: number;
  elapsed: number;
  /** True for a mock exam: suppresses immediate per-question feedback (no
   * correct/wrong, no explanation) to simulate real exam conditions. Short-answer
   * questions switch to a free-text capture flow instead of reveal+self-grade. */
  isExamMode?: boolean;
  /** Practice mode: every question in the session (before the type filter), used for the counts. */
  sessionPool?: Question[];
  typeFilter?: TypeFilter;
  /** Practice mode: narrow the session to one type or combination. Restarts the narrowed list from question 1. */
  onTypeFilterChange?: (t: TypeFilter) => void;
  onSelectAnswer: (selected: string, timeSpent: number) => void;
  onSelfGrade: (isCorrect: boolean, timeSpent: number) => void;
  onRecordExamSAResponse: (response: string, timeSpent: number) => void;
  onNext: () => void;
  onPrev: () => void;
  onExit: () => void;
  onOpenStudyGuide?: (question: Question) => void;
  onOpenShortAnswers?: () => void;
}

const TYPE_OPTIONS: { id: TypeFilter; label: string }[] = [
  { id: 'all', label: 'All types' },
  { id: 'tf_mcq', label: 'T/F + MCQ' },
  { id: 'tf', label: 'True/False' },
  { id: 'mcq', label: 'Multiple choice' },
];

export function QuizScreen({
  questions,
  currentIndex,
  answers,
  score,
  answered,
  elapsed,
  isExamMode = false,
  sessionPool = [],
  typeFilter = 'all',
  onTypeFilterChange,
  onSelectAnswer,
  onSelfGrade,
  onRecordExamSAResponse,
  onNext,
  onPrev,
  onExit,
  onOpenStudyGuide,
  onOpenShortAnswers,
}: QuizScreenProps) {
  const total = questions.length;
  const q = questions[currentIndex];
  const isSA = q?.type === 'sa';
  const isExamSA = isExamMode && isSA;
  const prevAnswer = answers.find((a) => a.qIndex === currentIndex) ?? null;
  // In exam mode, an SA question is "answered" (for progress/Next purposes) the
  // moment it's recorded via onRecordExamSAResponse, same as prevAnswer existing
  // for TF/MCQ; the free-text box itself never blocks navigation (input is optional).
  const progress = ((currentIndex + (prevAnswer ? 1 : 0)) / total) * 100;
  const [hasAnswered, setHasAnswered] = useState(!!prevAnswer);
  const [saRevealed, setSaRevealed] = useState(!!prevAnswer);
  const [examSAText, setExamSAText] = useState(prevAnswer?.response ?? '');
  const prevIndexRef = useRef(currentIndex);
  const questionStartRef = useRef(Date.now());

  useEffect(() => {
    if (prevIndexRef.current !== currentIndex) {
      prevIndexRef.current = currentIndex;
      // Reflect whether the question we're navigating TO already has a recorded answer
      // (e.g. revisiting via Prev), rather than always unlocking it -- otherwise picking
      // a different option on a revisited question would re-fire the answer handler and
      // overwrite the original recorded answer without it being visible that a change
      // happened, which is what caused incorrect selections to silently show as correct.
      setHasAnswered(!!prevAnswer);
      setSaRevealed(!!prevAnswer);
      setExamSAText(prevAnswer?.response ?? '');
      questionStartRef.current = Date.now();
    }
  }, [currentIndex, prevAnswer]);

  // Changing the type filter swaps the question list and clears answers while currentIndex can stay 0,
  // so the index effect above would not fire. Reset the per-question state here as well.
  const firstFilterRun = useRef(true);
  useEffect(() => {
    if (firstFilterRun.current) {
      firstFilterRun.current = false;
      return;
    }
    setHasAnswered(false);
    setSaRevealed(false);
    setExamSAText('');
    questionStartRef.current = Date.now();
  }, [typeFilter]);

  const handleSelect = useCallback((letter: string) => {
    if (hasAnswered) return;
    setHasAnswered(true);
    const timeSpent = Math.floor((Date.now() - questionStartRef.current) / 1000);
    onSelectAnswer(letter, timeSpent);
  }, [hasAnswered, onSelectAnswer]);

  const handleSaReveal = useCallback(() => {
    setSaRevealed(true);
  }, []);

  const handleSaGrade = useCallback((isCorrect: boolean) => {
    if (hasAnswered) return;
    setHasAnswered(true);
    const timeSpent = Math.floor((Date.now() - questionStartRef.current) / 1000);
    onSelfGrade(isCorrect, timeSpent);
  }, [hasAnswered, onSelfGrade]);

  // Exam-mode SA: records the free-text response (possibly empty) the first time
  // Next is pressed on this question; re-pressing Next on an already-recorded
  // question (e.g. after Prev then Next again) does not re-record, matching how
  // TF/MCQ's handleSelect only fires once via the hasAnswered guard.
  const handleExamSANext = useCallback(() => {
    if (!hasAnswered) {
      setHasAnswered(true);
      const timeSpent = Math.floor((Date.now() - questionStartRef.current) / 1000);
      onRecordExamSAResponse(examSAText, timeSpent);
    }
    onNext();
  }, [hasAnswered, examSAText, onRecordExamSAResponse, onNext]);

  if (!q) return null;

  return (
    <div className="screen-content">
      {!isExamMode && (onTypeFilterChange || (onOpenShortAnswers && sessionPool.some((x) => x.type === 'sa'))) && (
        <div className="type-filter type-filter-quiz" role="group" aria-label="Question type">
          {onTypeFilterChange && TYPE_OPTIONS.map((t) => {
            const count = sessionPool.filter((x) => matchesTypeFilter(x, t.id)).length;
            const active = typeFilter === t.id;
            return (
              <button
                key={t.id}
                className={`type-filter-btn ${active ? 'active' : ''}`}
                aria-pressed={active}
                disabled={count === 0}
                onClick={() => {
                  if (active) return;
                  if (answered > 0 && !confirm('Changing the question type restarts this set from question 1 and clears your answers so far. Continue?')) return;
                  onTypeFilterChange(t.id);
                }}
              >
                {t.label} <span className="type-filter-count">{count}</span>
              </button>
            );
          })}
          {(() => {
            const saCount = sessionPool.filter((x) => matchesTypeFilter(x, 'sa')).length;
            const saActive = typeFilter === 'sa';
            if (saCount === 0 && !onTypeFilterChange) return null;
            return (
              <div className={`type-filter-split ${saActive ? 'active' : ''}`}>
                {onTypeFilterChange && (
                  <button
                    type="button"
                    className="type-filter-split-main"
                    aria-pressed={saActive}
                    disabled={saCount === 0}
                    onClick={() => {
                      if (saActive) return;
                      if (answered > 0 && !confirm('Changing the question type restarts this set from question 1 and clears your answers so far. Continue?')) return;
                      onTypeFilterChange('sa');
                    }}
                  >
                    Short answer <span className="type-filter-count">{saCount}</span>
                  </button>
                )}
                {onOpenShortAnswers && saCount > 0 && (
                  <button
                    type="button"
                    className="type-filter-split-all"
                    onClick={onOpenShortAnswers}
                    title="View all short answers at once"
                  >
                    📖 All
                  </button>
                )}
              </div>
            );
          })()}
        </div>
      )}

      <div className="quiz-header">
        <div className="quiz-progress-text">
          <span>Question {currentIndex + 1} of {total}</span>
          {/* Live score is withheld in exam mode: watching it tick up/stay flat would
              leak correctness feedback the exam is supposed to hide until Results. */}
          {!isExamMode && <span className="quiz-score">Score: {score}/{answered}</span>}
        </div>
        <div className="quiz-progress-bar">
          <div className="quiz-progress-fill" style={{ width: `${Math.max(progress, 5)}%` }} />
        </div>
      </div>

      {isExamSA ? (
        <ExamSACard
          question={q}
          value={examSAText}
          onChange={setExamSAText}
        />
      ) : isSA ? (
        <SACard
          question={q}
          revealed={saRevealed}
          gotIt={prevAnswer ? prevAnswer.isCorrect : null}
          onReveal={handleSaReveal}
          onGrade={handleSaGrade}
          onOpenStudyGuide={!isExamMode && q.studyGuideFile && onOpenStudyGuide ? () => onOpenStudyGuide(q) : undefined}
        />
      ) : (
        <QuestionCard
          question={q}
          index={currentIndex}
          total={total}
          selectedAnswer={prevAnswer?.selected ?? null}
          correctAnswer={isExamMode ? null : (prevAnswer?.correct ?? null)}
          onSelect={handleSelect}
          showResult={!isExamMode && hasAnswered}
          locked={hasAnswered}
          onOpenStudyGuide={!isExamMode && q.studyGuideFile && onOpenStudyGuide ? () => onOpenStudyGuide(q) : undefined}
        />
      )}

      {!isExamMode && !isSA && hasAnswered && prevAnswer && (
        <div className={`feedback ${prevAnswer.isCorrect ? 'feedback-correct' : 'feedback-wrong'}`}>
          <div className="feedback-header">
            <span className="feedback-icon">{prevAnswer.isCorrect ? '✅' : '❌'}</span>
            <span className={`feedback-title ${prevAnswer.isCorrect ? 'correct-title' : 'wrong-title'}`}>
              {prevAnswer.isCorrect ? 'Correct!' : `Wrong — Answer: ${prevAnswer.correct}`}
            </span>
            <span className="feedback-time">⏱ {formatTime(prevAnswer.timeSpent)}</span>
          </div>
          {q.explanation && <MathText text={q.explanation} as="p" className="feedback-explanation" />}
          {q.eli5 && (
            <div className="eli5-box">
              <div className="eli5-title">ELI5</div>
              <MathText text={q.eli5} as="div" block className="eli5-text" />
            </div>
          )}
          {q.optionContext && Object.keys(q.optionContext).length > 0 && (
            <div className="feedback-breakdown">
              <div className="breakdown-title">💡 Why each choice:</div>
              <div className="breakdown-list">
                {(['A', 'B', 'C', 'D'] as const).map((letter) => {
                  const ctx = q.optionContext?.[letter];
                  if (!ctx) return null;
                  const isOptCorrect = letter === q.answer;
                  return (
                    <div key={letter} className={`breakdown-row ${isOptCorrect ? 'breakdown-row-correct' : 'breakdown-row-distractor'}`}>
                      <span className="breakdown-tag">{letter}</span>
                      <div className="breakdown-info">
                        <MathText text={q.options?.[letter] ?? ''} className="breakdown-choice-text" />
                        <MathText text={ctx} className="breakdown-reason" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {(q.lectureReference || q.keyConcept || q.studyGuideFile) && (
            <div className="feedback-context-card">
              {(q.lectureReference || q.studyGuideFile) && (
                <div className="context-item">
                  <span className="context-item-label">📌 Reference:</span>
                  <span className="context-item-val">
                    {q.lectureReference}
                    {q.studyGuideFile && onOpenStudyGuide && (
                      <button
                        type="button"
                        className="context-guide-btn"
                        onClick={() => onOpenStudyGuide(q)}
                      >
                        Open Study Guide
                      </button>
                    )}
                  </span>
                </div>
              )}
              {q.keyConcept && (
                <div className="context-item">
                  <span className="context-item-label">💡 Key Takeaway:</span>
                  <MathText text={q.keyConcept} className="context-item-val" />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div className="quiz-nav">
        <button
          className="nav-btn prev-btn"
          onClick={onPrev}
          disabled={currentIndex === 0}
        >
          ← Prev
        </button>
        {isExamSA ? (
          <button className="nav-btn next-btn" onClick={handleExamSANext}>
            {currentIndex < total - 1 ? 'Next →' : 'View Results →'}
          </button>
        ) : hasAnswered ? (
          <button className="nav-btn next-btn" onClick={onNext}>
            {currentIndex < total - 1 ? 'Next →' : 'View Results →'}
          </button>
        ) : isSA ? (
          <button className="nav-btn skip-btn" onClick={onNext}>
            {currentIndex < total - 1 ? 'Skip Short Answer →' : 'Finish →'}
          </button>
        ) : null}
      </div>
    </div>
  );
}
