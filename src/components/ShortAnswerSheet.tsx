import { useState, useMemo } from 'react';
import type { Question } from '../types';
import { MathText } from './MathText';

interface ShortAnswerSheetProps {
  title: string;
  questions: Question[];
  onClose: () => void;
}

export function ShortAnswerSheet({ title, questions, onClose }: ShortAnswerSheetProps) {
  const saQuestions = useMemo(() => questions.filter((q) => q.type === 'sa'), [questions]);
  const focusSAs = useMemo(() => saQuestions.filter((q) => q.focus), [saQuestions]);
  const [scope, setScope] = useState<'all' | 'focus'>(focusSAs.length > 0 && focusSAs.length < saQuestions.length ? 'focus' : 'all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const pool = scope === 'focus' && focusSAs.length > 0 ? focusSAs : saQuestions;
    const q = query.trim().toLowerCase();
    if (!q) return pool;
    return pool.filter(
      (item) =>
        item.question.toLowerCase().includes(q) ||
        (item.answerText || '').toLowerCase().includes(q) ||
        (item.lectureReference || '').toLowerCase().includes(q)
    );
  }, [saQuestions, focusSAs, scope, query]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-formula modal-sa-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>📖 All Short Answers ({filtered.length})</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <p className="modal-subtitle">{title}</p>
        <div className="sa-sheet-controls">
          {focusSAs.length > 0 && focusSAs.length < saQuestions.length && (
            <div className="scope-switch" role="group" aria-label="Short answer scope">
              <button
                type="button"
                className={`scope-btn ${scope === 'focus' ? 'active' : ''}`}
                onClick={() => setScope('focus')}
              >
                Focus set ({focusSAs.length})
              </button>
              <button
                type="button"
                className={`scope-btn ${scope === 'all' ? 'active' : ''}`}
                onClick={() => setScope('all')}
              >
                All ({saQuestions.length})
              </button>
            </div>
          )}
          <input
            type="search"
            className="sa-sheet-search"
            placeholder="Filter short answers by keyword or topic..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="formula-content sa-sheet-list">
          {filtered.length === 0 ? (
            <p className="mode-section-hint" style={{ marginTop: 12 }}>No short answer questions match this filter.</p>
          ) : (
            filtered.map((q) => (
              <div key={`${q.num}-${q.question.slice(0, 24)}`} className="sa-sheet-item">
                <div className="sa-sheet-meta">
                  <span className="q-number">Q{q.num}</span>
                  {q.tier && <span className="q-tier">{q.tier.replace(/^Tier \d+ — /, '')}</span>}
                  {q.lectureReference && <span className="sa-sheet-ref">{q.lectureReference}</span>}
                </div>
                <MathText text={q.question} as="div" block className="sa-sheet-question" />
                <div className="sa-sheet-answer-box">
                  <div className="sa-answer-label">Model Answer</div>
                  <MathText text={q.answerText || ''} as="div" block className="sa-answer-text" />
                </div>
                {q.eli5 && (
                  <div className="eli5-box">
                    <div className="eli5-title">ELI5</div>
                    <MathText text={q.eli5} as="div" block className="eli5-text" />
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
