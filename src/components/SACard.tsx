import type { Question } from '../types';
import { MathText } from './MathText';

interface SACardProps {
  question: Question;
  revealed: boolean;
  gotIt: boolean | null;
  onReveal: () => void;
  onGrade: (gotIt: boolean) => void;
  onOpenStudyGuide?: () => void;
}

export function SACard({ question, revealed, gotIt, onReveal, onGrade, onOpenStudyGuide }: SACardProps) {
  const tierLabel = question.tier?.replace(/^Tier \d+ — /, '') || '';

  return (
    <div className="question-card sa-card">
      <div className="q-meta">
        <span className="q-number">Q{question.num}</span>
        <span className="q-type-badge">Short Answer</span>
        {tierLabel && <span className="q-tier">{tierLabel}</span>}
        {onOpenStudyGuide && (
          <button
            type="button"
            className="q-guide-btn"
            onClick={onOpenStudyGuide}
            title={question.lectureReference || 'Open topic study guide'}
          >
            Study Guide
          </button>
        )}
      </div>
      <MathText text={question.question} as="div" block className="q-text sa-question-text" />

      {!revealed && (
        <button className="sa-reveal-btn" onClick={onReveal}>
          Show Answer
        </button>
      )}

      {revealed && (
        <>
          <div className="sa-answer">
            <div className="sa-answer-label">Answer / Approach</div>
            <MathText text={question.answerText || ''} as="div" block className="sa-answer-text" />
            {question.eli5 && (
              <div className="eli5-box">
                <div className="eli5-title">ELI5</div>
                <MathText text={question.eli5} as="div" block className="eli5-text" />
              </div>
            )}
          </div>
          <div className="self-grade">
            <button
              className={`btn-grade got-it ${gotIt === true ? 'selected-got-it' : ''}`}
              onClick={() => onGrade(true)}
            >
              ✓ I got it right
            </button>
            <button
              className={`btn-grade missed ${gotIt === false ? 'selected-missed' : ''}`}
              onClick={() => onGrade(false)}
            >
              ✕ I missed it
            </button>
          </div>
        </>
      )}
    </div>
  );
}
