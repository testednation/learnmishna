import React from 'react';
import type { HighlightColor, HighlightItem } from '../types/mishnah';

export const HIGHLIGHT_SWATCHES: Record<
  HighlightColor,
  { label: string; markClass: string; swatchClass: string; borderClass: string }
> = {
  amber: {
    label: 'Warm Amber',
    markClass:
      'bg-amber-200/75 dark:bg-amber-700/40 text-inherit rounded-[2px] px-0.5 cursor-pointer hover:bg-amber-300/80 dark:hover:bg-amber-600/50 transition-colors',
    swatchClass: 'bg-amber-300 dark:bg-amber-500',
    borderClass: 'border-amber-300/80 dark:border-amber-700/60',
  },
  sage: {
    label: 'Sage',
    markClass:
      'bg-emerald-200/65 dark:bg-emerald-800/45 text-inherit rounded-[2px] px-0.5 cursor-pointer hover:bg-emerald-300/75 dark:hover:bg-emerald-700/55 transition-colors',
    swatchClass: 'bg-emerald-300 dark:bg-emerald-500',
    borderClass: 'border-emerald-300/80 dark:border-emerald-700/60',
  },
  lapis: {
    label: 'Lapis',
    markClass:
      'bg-sky-200/70 dark:bg-sky-800/45 text-inherit rounded-[2px] px-0.5 cursor-pointer hover:bg-sky-300/75 dark:hover:bg-sky-700/55 transition-colors',
    swatchClass: 'bg-sky-300 dark:bg-sky-500',
    borderClass: 'border-sky-300/80 dark:border-sky-700/60',
  },
};

interface HighlightedTextProps {
  text: string;
  highlights: HighlightItem[];
  onClickHighlight?: (item: HighlightItem) => void;
}

/**
 * Renders text with non-overlapping inline <mark> spans for saved passage highlights.
 */
export const HighlightedText: React.FC<HighlightedTextProps> = ({
  text,
  highlights,
  onClickHighlight,
}) => {
  if (!highlights || highlights.length === 0) {
    return <>{text}</>;
  }

  // Locate non-overlapping ranges for each saved quote
  const ranges: Array<{ start: number; end: number; item: HighlightItem }> = [];
  for (const h of highlights) {
    if (!h.quote || h.quote.length < 2) continue;
    const idx = text.indexOf(h.quote);
    if (idx === -1) continue;
    const end = idx + h.quote.length;
    const overlaps = ranges.some((r) => idx < r.end && end > r.start);
    if (!overlaps) {
      ranges.push({ start: idx, end, item: h });
    }
  }

  if (ranges.length === 0) {
    return <>{text}</>;
  }

  ranges.sort((a, b) => a.start - b.start);

  const nodes: React.ReactNode[] = [];
  let cursor = 0;

  for (const r of ranges) {
    if (r.start > cursor) {
      nodes.push(<React.Fragment key={`t-${cursor}`}>{text.slice(cursor, r.start)}</React.Fragment>);
    }
    const swatch = HIGHLIGHT_SWATCHES[r.item.color] || HIGHLIGHT_SWATCHES.amber;
    nodes.push(
      <mark
        key={r.item.id}
        onClick={(e) => {
          e.stopPropagation();
          onClickHighlight?.(r.item);
        }}
        title={r.item.note ? `Note: ${r.item.note}` : 'Click to remove highlight'}
        className={swatch.markClass}
      >
        {text.slice(r.start, r.end)}
      </mark>
    );
    cursor = r.end;
  }

  if (cursor < text.length) {
    nodes.push(<React.Fragment key={`t-${cursor}`}>{text.slice(cursor)}</React.Fragment>);
  }

  return <>{nodes}</>;
};
