import type { ReactNode } from "react";

/**
 * ─── Brackets ───
 *
 * A call to act's word set in square brackets, "[ Contact ]" (2026-12-01,
 * the user: the CTA buttons in brackets, start and end, and no underline:
 * the brackets say it is pressed, the frame break is its answer to the
 * hand). The phone's header contact had them first (its frame).
 *
 * The brackets are drawn, not read: a reader hears the word alone. A
 * FrameBreak in the same link takes `bracketed(word)`, so its copies stand
 * on the brackets too and the whole of what is drawn breaks.
 *
 * Server component: markup only.
 */
export default function Brackets({ children }: { children: ReactNode }) {
  return (
    <>
      <span aria-hidden="true">[ </span>
      {children}
      <span aria-hidden="true"> ]</span>
    </>
  );
}

/** The word as Brackets draws it: what a FrameBreak's copies are cut from. */
export const bracketed = (word: string) => `[ ${word} ]`;
