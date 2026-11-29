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
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  const loadModule = useCallback(async (idx: number) => {
    const g = guides[idx];
    if (!g) return;
    setActiveIndex(idx);
    setLoading(true);
    setError(null);
    setContent(null);
    try {
      const resp = await fetch(g.file, { cache: 'no-cache' });
      if (!resp.ok) throw new Error(`Failed to load guide`);
      const text = await resp.text();
      const html = g.file.endsWith('.md') ? renderMarkdown(text) : text;
      setContent(html);
      modalRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [guides]);

  const showModules = useCallback(() => {
    setContent(null);
    setActiveIndex(null);
    setError(null);
    setLoading(false);
  }, []);

  const prevGuide = activeIndex !== null && activeIndex > 0 ? guides[activeIndex - 1] : null;
  const nextGuide = activeIndex !== null && activeIndex < guides.length - 1 ? guides[activeIndex + 1] : null;

  const renderNavBar = () => (
    <div className="sg-nav-bar">
      <button className="sg-back" onClick={showModules}>← All modules</button>
      <div className="sg-prev-next">
        {prevGuide && activeIndex !== null && (
          <button
            className="sg-nav-btn"
            onClick={() => loadModule(activeIndex - 1)}
            title={prevGuide.label}
          >
            ← Prev
          </button>
        )}
        {nextGuide && activeIndex !== null && (
          <button
            className="sg-nav-btn"
            onClick={() => loadModule(activeIndex + 1)}
            title={nextGuide.label}
          >
            Next →
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div ref={modalRef} className="modal modal-study-guide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>📖 Study Guide</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        {!content && !loading && !error && (() => {
          const indexed = guides.map((g, idx) => ({ g, idx }));
          const overviewGuides = indexed.filter(({ g }) => g.id === 'all');
          const restGuides = indexed.filter(({ g }) => g.id !== 'all');
          const hasGroups = restGuides.some(({ g }) => !!g.group);
          const grouped: { groupName: string; items: { g: StudyGuideType; idx: number }[] }[] = [];
          if (hasGroups) {
            for (const entry of restGuides) {
              const name = entry.g.group || 'Other';
              let bucket = grouped.find((b) => b.groupName === name);
              if (!bucket) {
                bucket = { groupName: name, items: [] };
                grouped.push(bucket);
              }
              bucket.items.push(entry);
            }
          }
          return (
            <div className="sg-module-list">
              <p className="modal-subtitle">Select a module to review:</p>
              {overviewGuides.map(({ g, idx }) => (
                <button
                  key={g.id}
                  className="sg-module-btn sg-module-all"
                  onClick={() => loadModule(idx)}
                >
                  {g.label}
                </button>
              ))}
              {hasGroups
                ? grouped.map(({ groupName, items }) => (
                    <div key={groupName} className="sg-group">
                      <h3 className="sg-group-title">{groupName}</h3>
                      {items.map(({ g, idx }) => (
                        <button
                          key={g.id}
                          className="sg-module-btn"
                          onClick={() => loadModule(idx)}
                        >
                          <span className="sg-module-label">{g.label}</span>
                          {g.subgroup && <span className="sg-subgroup-tag">{g.subgroup}</span>}
                        </button>
                      ))}
                    </div>
                  ))
                : restGuides.map(({ g, idx }) => (
                    <button
                      key={g.id}
                      className="sg-module-btn"
                      onClick={() => loadModule(idx)}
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
            {renderNavBar()}
            <MathMarkdownViewer html={content} />
            {renderNavBar()}
          </div>
        )}

        <button className="modal-close-bottom" onClick={onClose}>Close</button>
      </div>
    </div>
  );
});
