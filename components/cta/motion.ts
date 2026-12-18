/**
 * ─── CTA · motion ───
 *
 * The call's entrance, over the portrait coming up behind it (portrait/
 * motion.ts has the picture's own). On the site's one rhythm (ui/rhythm.ts,
 * AGENTS.md Motion Rhythm).
 */

import { LINE_ENTRANCE } from "@/components/ui/motion";
import { STAGGER, WIPE } from "@/components/ui/rhythm";

/**
 * ONE ENTRANCE, TOP TO BOTTOM, EVERY TIME THE CALL IS REACHED (2026-12-11,
 * the user), as the camera comes out of the process's flower into the
 * portrait (THE PASSAGE: passage.ts): its two lines condense out of ink a
 * sequence's pitch apart (ui/ink, 2026-12-09:
 * the main titles' entrance, its own timing in ui/ink/motion.ts INK; where
 * there is no ink they rise out of their masks, `line`), over the portrait
 * settling behind them; and the pen draws the ring round the call as its
 * word comes up inside it.
 */
export const CTA_ENTRANCE = {
  /** Once this much of the headline is on the screen (its first line
   *  whole) AND the portrait's landing is this far through (landing.ts,
   *  played on the clock: portrait/motion.ts PORTRAIT_PASSAGE): it is held
   *  in the middle of the screen under the flower, and condenses as the
   *  portrait settles behind it — 0.5 s into its 1.6, the face lit (the
   *  light ~0.65 up) and its trails still pulling in — so the ink is seen
   *  after the picture, never in the dark, and is read about a second
   *  later, as the picture comes to rest. THE WORDS WITH THE LIGHT: the call and the footer come up
   *  with the portrait's own light (portrait/motion.ts lightAt), so back in
   *  the flower's dark they go with it, and there they are put back to
   *  play again (entrance.ts). */
  threshold: 0.45,
  through: 0.3,
  /** THE LINES, the site's largest: the masked line's own way, a note over
   *  its beat (1.25 s: they travel ~180 px at 1920, not 20) and a
   *  sequence's pitch apart (things that each arrive whole). */
  line: { ...LINE_ENTRANCE, seconds: 1.25 },
  stagger: STAGGER.sequence,
  /** THE RING, after the first line begins: as the second lands its first
   *  half. Drawn as a hand draws it, on the wipe (a strip that carries a
   *  word, in the order it is made: held back, fast through its middle,
   *  landing), end to end over the same note. */
  ringAt: 0.5,
  ringSeconds: 1.25,
  ringEase: WIPE.css,
  /** Its word, as the pen comes over the top. */
  wordAt: 0.9,
} as const;

/** Reduced motion (`respectReducedMotion`): no travel, the ring simply
 *  there, a short fade. */
export const CTA_REDUCED = { fadeSeconds: 0.2 } as const;
