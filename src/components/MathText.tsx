import { useEffect, useRef } from 'react';
import { renderInlineMarkdown, renderMarkdown } from '../utils/markdown';
import { typesetMath } from '../utils/mathjax';

interface MathTextProps {
  text: string;
  as?: 'span' | 'p' | 'div';
  block?: boolean;
  className?: string;
}

/** Renders text containing LaTeX ($...$ / $$...$$) and Markdown in an isolated
 * DOM node so parent React re-renders never wipe MathJax-typeset output. */
export function MathText({ text, as = 'span', block = false, className }: MathTextProps) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.innerHTML = block ? renderMarkdown(text) : renderInlineMarkdown(text);
    typesetMath(el);
  }, [text, block]);

  const Tag = as;
  return <Tag ref={ref as never} className={className} />;
}
