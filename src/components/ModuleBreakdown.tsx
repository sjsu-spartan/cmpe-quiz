import type { Answer, ExamModulesInfo } from '../types';

interface ModuleBreakdownProps {
  answers: Answer[];
  /** When given, performance is also shown per exam module with the instructor's weight. */
  examModules?: ExamModulesInfo;
}

function partNumber(ref?: string): number | null {
  const m = ref?.match(/^Part (\d+):/);
  return m ? parseInt(m[1], 10) : null;
}

export function ModuleBreakdown({ answers, examModules }: ModuleBreakdownProps) {
  const byModule: { key: string; label: string; weight: number | null; correct: number; total: number }[] = [];
  if (examModules) {
    const rows = new Map<string, { key: string; label: string; weight: number | null; correct: number; total: number }>();
    for (const a of answers) {
      const n = partNumber(a.question.lectureReference);
      const mod = n === null ? undefined : examModules.modules.find((m) => m.parts.includes(n));
      const key = mod ? `m${mod.number}` : 'out';
      if (!rows.has(key)) {
        rows.set(key, {
          key,
          label: mod ? `Module ${mod.number}: ${mod.name}` : 'Not in the exam outline',
          weight: mod ? mod.weight : null,
          correct: 0,
          total: 0,
        });
      }
      const r = rows.get(key)!;
      r.total++;
      if (a.isCorrect) r.correct++;
    }
    byModule.push(...[...rows.values()].sort((a, b) => (b.weight ?? -1) - (a.weight ?? -1)));
  }

  const byTier: Record<string, { correct: number; total: number }> = {};
  for (const a of answers) {
    const tier = a.question.tier?.replace(/^Tier \d+ — /, '') || 'General';
    if (!byTier[tier]) byTier[tier] = { correct: 0, total: 0 };
    byTier[tier].total++;
    if (a.isCorrect) byTier[tier].correct++;
  }

  const tiers = Object.entries(byTier).sort((a, b) => b[1].total - a[1].total);

  return (
    <div className="module-breakdown">
      {byModule.length > 0 && (
        <>
          <h3 className="breakdown-title">Performance by Exam Module (instructor's weight)</h3>
          <div className="breakdown-list" style={{ marginBottom: 18 }}>
            {byModule.map((r) => {
              const pct = Math.round((r.correct / r.total) * 100);
              return (
                <div key={r.key} className="breakdown-item">
                  <div className="breakdown-row">
                    <span className="breakdown-name">
                      {r.label}
                      {r.weight !== null && <span className="breakdown-stat"> · {Math.round(r.weight * 100)}% of exam</span>}
                    </span>
                    <span className="breakdown-stat">{r.correct}/{r.total} ({pct}%)</span>
                  </div>
                  <div className="breakdown-bar-track">
                    <div
                      className="breakdown-bar-fill"
                      style={{
                        width: `${pct}%`,
                        background: pct >= 70 ? 'var(--color-success)' : pct >= 50 ? '#f59e0b' : 'var(--color-error)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
      <h3 className="breakdown-title">Performance by Topic</h3>
      <div className="breakdown-list">
        {tiers.map(([tier, data]) => {
          const pct = Math.round((data.correct / data.total) * 100);
          return (
            <div key={tier} className="breakdown-item">
              <div className="breakdown-row">
                <span className="breakdown-name">{tier}</span>
                <span className="breakdown-stat">{data.correct}/{data.total} ({pct}%)</span>
              </div>
              <div className="breakdown-bar-track">
                <div
                  className="breakdown-bar-fill"
                  style={{
                    width: `${pct}%`,
                    background: pct >= 70 ? 'var(--color-success)' : pct >= 50 ? '#f59e0b' : 'var(--color-error)',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
