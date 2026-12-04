import { useState, useEffect, useCallback, useRef, memo } from 'react';
import type { StudyGuide as StudyGuideType } from '../types';
import { renderMarkdown } from '../utils/markdown';
import { typesetMath } from '../utils/mathjax';

export interface DirectGuideTarget {
  file: string;
  label: string;
}

interface StudyGuideProps {
  guides: StudyGuideType[];
  directGuide?: DirectGuideTarget | null;
  onClearDirectGuide?: () => void;
  onClose: () => void;
}

function stripGithubNav(text: string): string {
  // The marker is at the end of the line (so GitHub renders the links); the start-of-line layout is still accepted.
  return text.replace(/^(?=.*<!--\s*sg-nav\s*-->).*$/gm, '').trim();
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

export const StudyGuide = memo(function StudyGuide({
  guides,
  directGuide = null,
  onClearDirectGuide,
  onClose,
}: StudyGuideProps) {
  const [content, setContent] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [directLabel, setDirectLabel] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  const loadFile = useCallback(async (file: string, idx: number | null, label: string | null) => {
    setActiveIndex(idx);
    setDirectLabel(label);
    setLoading(true);
    setError(null);
    setContent(null);
    try {
      const resp = await fetch(file, { cache: 'no-cache' });
      if (!resp.ok) throw new Error('Failed to load guide');
      const raw = await resp.text();
      const cleaned = file.endsWith('.md') ? stripGithubNav(raw) : raw;
      const html = file.endsWith('.md') ? renderMarkdown(cleaned) : cleaned;
      setContent(html);
      modalRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadModule = useCallback(async (idx: number) => {
    const g = guides[idx];
    if (!g) return;
    onClearDirectGuide?.();
    await loadFile(g.file, idx, null);
  }, [guides, loadFile, onClearDirectGuide]);

  useEffect(() => {
    if (!directGuide) return;
    const matchIdx = guides.findIndex((g) => g.file === directGuide.file);
    if (matchIdx >= 0) {
      void loadFile(guides[matchIdx].file, matchIdx, null);
    } else {
      void loadFile(directGuide.file, null, directGuide.label);
    }
  }, [directGuide, guides, loadFile]);

  const showModules = useCallback(() => {
    onClearDirectGuide?.();
    setContent(null);
    setActiveIndex(null);
    setDirectLabel(null);
    setError(null);
    setLoading(false);
  }, [onClearDirectGuide]);

  const prevGuide = activeIndex !== null && activeIndex > 0 ? guides[activeIndex - 1] : null;
  const nextGuide = activeIndex !== null && activeIndex < guides.length - 1 ? guides[activeIndex + 1] : null;

  const renderNavBar = () => (
    <div className="sg-nav-bar">
      <button className="sg-back" onClick={showModules}>← All modules</button>
      {directLabel && <span className="sg-direct-label">{directLabel}</span>}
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
