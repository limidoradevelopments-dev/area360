import type { Ref } from "react";

/**
 * ─── PromisePassage ───
 *
 * Its paragraphs, a rhythm step apart (promise.css; the rows of amber dots
 * between them were removed at the user's word, 2026-11-28). Each paragraph waits unseen until the section splits
 * it into its lines and drops them in (data-reveal-lines: ui/splitLines.ts).
 * Each holds its frame's line breaks (data-measure: its measure in ems,
 * which `npm run check:scale` compares across widths).
 *
 * Markup and data- hooks only.
 */
export interface PromisePassageProps {
  /** Which side of the mark: the scroll will treat them differently. */
  place: "above" | "below";
  paragraphs: readonly string[];
  /** The section watches the passage come into view by it. */
  ref?: Ref<HTMLDivElement>;
}

export default function PromisePassage({ place, paragraphs, ref }: PromisePassageProps) {
  return (
    <div ref={ref} data-promise-passage={place}>
      {paragraphs.map((text) => (
        <p key={text} data-promise-text data-measure data-reveal-lines="">
          {text}
        </p>
      ))}
    </div>
  );
}
