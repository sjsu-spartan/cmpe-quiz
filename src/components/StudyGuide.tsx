import { useState, useEffect, useCallback, useRef, memo } from 'react';
import type { StudyGuide as StudyGuideType } from '../types';
import { renderMarkdown } from '../utils/markdown';
import { typesetMath } from '../utils/mathjax';

interface StudyGuideProps {
  guides: StudyGuideType[];
  onClose: () => void;
}

const MathMarkdownViewer = memo(function MathMarkdownViewer({ html }: { html: string }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.innerHTML = html;
      typesetMath(containerRef.current);
    }
  }, [html]);

  return <div ref={containerRef} className="sg-module-content" />;
});

export const StudyGuide = memo(function StudyGuide({ guides, onClose }: StudyGuideProps) {
  const [content, setContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadModule = useCallback(async (file: string) => {
    setLoading(true);
    setError(null);
    setContent(null);
    try {
      const resp = await fetch(file, { cache: 'no-cache' });
      if (!resp.ok) throw new Error(`Failed to load guide`);
      const text = await resp.text();
      const html = file.endsWith('.md') ? renderMarkdown(text) : text;
      setContent(html);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const showModules = useCallback(() => {
    setContent(null);
    setError(null);
    setLoading(false);
  }, []);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-study-guide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>📖 Study Guide</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        {!content && !loading && !error && (() => {
          const overviewGuides = guides.filter((g) => g.id === 'all');
          const restGuides = guides.filter((g) => g.id !== 'all');
          const hasGroups = restGuides.some((g) => !!g.group);
          const grouped: { groupName: string; items: StudyGuideType[] }[] = [];
          if (hasGroups) {
            for (const g of restGuides) {
              const name = g.group || 'Other';
              let bucket = grouped.find((b) => b.groupName === name);
              if (!bucket) {
                bucket = { groupName: name, items: [] };
                grouped.push(bucket);
              }
              bucket.items.push(g);
            }
          }
          return (
            <div className="sg-module-list">
              <p className="modal-subtitle">Select a module to review:</p>
              {overviewGuides.map((g) => (
                <button
                  key={g.id}
                  className="sg-module-btn sg-module-all"
                  onClick={() => loadModule(g.file)}
                >
                  {g.label}
                </button>
              ))}
              {hasGroups
                ? grouped.map(({ groupName, items }) => (
                    <div key={groupName} className="sg-group">
                      <h3 className="sg-group-title">{groupName}</h3>
                      {items.map((g) => (
                        <button
                          key={g.id}
                          className="sg-module-btn"
                          onClick={() => loadModule(g.file)}
                        >
                          <span className="sg-module-label">{g.label}</span>
                          {g.subgroup && <span className="sg-subgroup-tag">{g.subgroup}</span>}
                        </button>
                      ))}
                    </div>
                  ))
                : restGuides.map((g) => (
                    <button
                      key={g.id}
                      className="sg-module-btn"
                      onClick={() => loadModule(g.file)}
                    >
                      {g.label}
                    </button>
                  ))}
            </div>
          );
        })()}

        {loading && <p className="sg-loading">Loading…</p>}
        {error && <p className="sg-error">⚠️ {error}</p>}

        {content && (
          <div className="sg-content">
            <button className="sg-back" onClick={showModules}>← Back to modules</button>
            <MathMarkdownViewer html={content} />
          </div>
        )}

        <button className="modal-close-bottom" onClick={onClose}>Close</button>
      </div>
    </div>
  );
});
