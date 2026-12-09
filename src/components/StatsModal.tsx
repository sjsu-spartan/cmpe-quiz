import { useState, useMemo } from 'react';
import type { Course } from '../types';
import type { PersistedAppState } from '../utils/storage';
import { formatTime } from '../utils/formatTime';

interface StatsModalProps {
  courses: Course[];
  activeCourseId: string | null;
  state: PersistedAppState;
  onClearHistory: () => void;
  onClose: () => void;
}

export function StatsModal({
  courses,
  activeCourseId,
  state,
  onClearHistory,
  onClose,
}: StatsModalProps) {
  const [courseFilter, setCourseFilter] = useState<string>(activeCourseId || 'all');

  const courseNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const c of courses) map[c.id] = c.code;
    return map;
  }, [courses]);

  const filteredHistory = useMemo(() => {
    const list = state.history || [];
    return courseFilter === 'all' ? list : list.filter((h) => h.courseId === courseFilter);
  }, [state.history, courseFilter]);

  const trendItems = useMemo(() => {
    return filteredHistory.slice(0, 10).reverse();
  }, [filteredHistory]);

  const summary = useMemo(() => {
    const statsEntries =
      courseFilter === 'all'
        ? Object.values(state.stats || {})
        : state.stats?.[courseFilter]
        ? [state.stats[courseFilter]]
        : [];
    const answered = statsEntries.reduce((s, x) => s + x.answered, 0);
    const correct = statsEntries.reduce((s, x) => s + x.correct, 0);
    const accuracy = answered > 0 ? Math.round((correct / answered) * 100) : 0;

    const examsDone =
      courseFilter === 'all'
        ? Object.values(state.completedExams || {}).reduce((s, m) => s + Object.keys(m).length, 0)
        : Object.keys(state.completedExams?.[courseFilter] || {}).length;

    const missedTotal =
      courseFilter === 'all'
        ? Object.values(state.missedIds || {}).reduce((s, arr) => s + arr.length, 0)
        : (state.missedIds?.[courseFilter] || []).length;

    const byModuleMap: Record<string, { answered: number; correct: number }> = {};
    for (const st of statsEntries) {
      for (const [mod, m] of Object.entries(st.byModule || {})) {
        if (!byModuleMap[mod]) byModuleMap[mod] = { answered: 0, correct: 0 };
        byModuleMap[mod].answered += m.answered;
        byModuleMap[mod].correct += m.correct;
      }
    }
    const modules = Object.entries(byModuleMap)
      .map(([name, m]) => ({
        name,
        answered: m.answered,
        correct: m.correct,
        pct: m.answered > 0 ? Math.round((m.correct / m.answered) * 100) : 0,
      }))
      .sort((a, b) => a.pct - b.pct || b.answered - a.answered);

    return { answered, correct, accuracy, examsDone, missedTotal, modules };
  }, [state, courseFilter]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-stats" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>📊 Stats &amp; History</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="scope-switch stats-course-filter" role="group" aria-label="Course filter">
          <button
            type="button"
            className={`scope-btn ${courseFilter === 'all' ? 'active' : ''}`}
            onClick={() => setCourseFilter('all')}
          >
            All courses
          </button>
          {courses.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`scope-btn ${courseFilter === c.id ? 'active' : ''}`}
              onClick={() => setCourseFilter(c.id)}
            >
              {c.code}
            </button>
          ))}
        </div>

        <div className="stats-kpis">
          <div className="stats-kpi">
            <span className="stats-kpi-val">{summary.accuracy}%</span>
            <span className="stats-kpi-label">Accuracy ({summary.correct}/{summary.answered})</span>
          </div>
          <div className="stats-kpi">
            <span className="stats-kpi-val">{filteredHistory.length}</span>
            <span className="stats-kpi-label">Sessions Finished</span>
          </div>
          <div className="stats-kpi">
            <span className="stats-kpi-val">{summary.examsDone}</span>
            <span className="stats-kpi-label">Mock Exams Taken</span>
          </div>
          <div className="stats-kpi">
            <span className="stats-kpi-val">{summary.missedTotal}</span>
            <span className="stats-kpi-label">Missed To Review</span>
          </div>
        </div>

        {trendItems.length > 0 && (
          <div className="stats-block">
            <div className="stats-block-head">
              <h3 className="stats-block-title">Accuracy Trend (Last {trendItems.length})</h3>
              {trendItems.length >= 2 && (() => {
                const delta = trendItems[trendItems.length - 1].pct - trendItems[0].pct;
                const sign = delta > 0 ? '+' : '';
                return (
                  <span className={`stats-trend-delta ${delta >= 0 ? 'good' : 'low'}`}>
                    {sign}{delta}% vs #{1}
                  </span>
                );
              })()}
            </div>
            <div className="stats-chart-card">
              <svg viewBox="0 0 520 140" className="stats-trend-svg" role="img" aria-label="Recent accuracy trend chart">
                <defs>
                  <linearGradient id="stats-trend-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                {/* Horizontal gridlines: 100%, 80%, 50%, 0% */}
                {[100, 80, 50, 0].map((v) => {
                  const y = 18 + (1 - v / 100) * 92;
                  return (
                    <g key={v}>
                      <line
                        x1="34"
                        y1={y}
                        x2="504"
                        y2={y}
                        stroke="var(--color-border)"
                        strokeDasharray={v === 80 ? '4 4' : undefined}
                        strokeWidth="1"
                      />
                      <text x="28" y={y + 3} textAnchor="end" className="stats-chart-axis">
                        {v}%
                      </text>
                    </g>
                  );
                })}
                {(() => {
                  const n = trendItems.length;
                  const pts = trendItems.map((item, idx) => {
                    const x = n === 1 ? 269 : 48 + (idx / (n - 1)) * 442;
                    const y = 18 + (1 - item.pct / 100) * 92;
                    return { x, y, item };
                  });
                  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
                  const areaPath =
                    pts.length >= 2
                      ? `${linePath} L${pts[pts.length - 1].x.toFixed(1)},110 L${pts[0].x.toFixed(1)},110 Z`
                      : '';
                  return (
                    <>
                      {areaPath && <path d={areaPath} fill="url(#stats-trend-fill)" />}
                      {pts.length >= 2 && (
                        <path
                          d={linePath}
                          fill="none"
                          stroke="var(--color-primary)"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}
                      {pts.map((p, idx) => {
                        const color =
                          p.item.pct >= 80
                            ? 'var(--color-success)'
                            : p.item.pct >= 60
                            ? 'var(--color-warning)'
                            : 'var(--color-error)';
                        return (
                          <g key={p.item.id}>
                            <circle cx={p.x} cy={p.y} r="4.5" fill={color} stroke="var(--color-surface)" strokeWidth="1.8">
                              <title>{`${p.item.label}: ${p.item.pct}% (${p.item.correct}/${p.item.total})`}</title>
                            </circle>
                            <text x={p.x} y={Math.max(12, p.y - 8)} textAnchor="middle" className="stats-chart-val">
                              {p.item.pct}%
                            </text>
                            <text x={p.x} y="130" textAnchor="middle" className="stats-chart-axis">
                              #{idx + 1}
                            </text>
                          </g>
                        );
                      })}
                    </>
                  );
                })()}
              </svg>
            </div>
          </div>
        )}

        {summary.modules.length > 0 && (
          <div className="stats-block">
            <h3 className="stats-block-title">Accuracy by Topic / Module (weakest first)</h3>
            <div className="stats-module-list">
              {summary.modules.map((m) => (
                <div key={m.name} className="stats-module-row">
                  <div className="stats-module-top">
                    <span className="stats-module-name">{m.name}</span>
                    <span className="stats-module-score">{m.pct}% ({m.correct}/{m.answered})</span>
                  </div>
                  <div className="stats-bar-track">
                    <div
                      className={`stats-bar-fill ${m.pct >= 80 ? 'good' : m.pct >= 60 ? 'mid' : 'low'}`}
                      style={{ width: `${m.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="stats-block">
          <div className="stats-block-head">
            <h3 className="stats-block-title">Recent Sessions</h3>
            {(state.history.length > 0 || Object.keys(state.stats || {}).length > 0) && (
              <button
                type="button"
                className="sa-view-all-btn"
                onClick={() => {
                  if (confirm('Clear saved stats and session history? (Mock exam badges and missed questions are kept unless cleared.)')) {
                    onClearHistory();
                  }
                }}
              >
                Clear History
              </button>
            )}
          </div>
          {filteredHistory.length === 0 ? (
            <p className="mode-section-hint">Finish a practice set or mock exam to record session history.</p>
          ) : (
            <div className="stats-history-list">
              {filteredHistory.map((h) => (
                <div key={h.id} className="stats-history-row">
                  <div className="stats-history-main">
                    <span className="stats-history-course">{courseNameMap[h.courseId] || h.courseId.toUpperCase()}</span>
                    <span className="stats-history-label">{h.label}</span>
                  </div>
                  <div className="stats-history-meta">
                    <span className={`stats-history-pct ${h.pct >= 80 ? 'good' : h.pct >= 60 ? 'mid' : 'low'}`}>
                      {h.pct}% ({h.correct}/{h.total})
                    </span>
                    <span className="stats-history-time">{formatTime(h.elapsed)}</span>
                    <span className="stats-history-date">{new Date(h.completedAt).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
