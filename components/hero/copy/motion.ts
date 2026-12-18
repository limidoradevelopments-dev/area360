/**
 * ─── Hero · the words' motion ───
 *
 * Tween, not spring: the words arrive once and stay. ON THE COMPOSITOR
 * (ui/raiseLines.ts): they arrive over the scene's first seen frames,
 * which the engine draws on the main thread.
 *
 * Every `at` is seconds after the curtain begins to lift; the cues are the
 * page's (ui/stageCues.ts), shared with the header and the dock.
 */

import { LINE_DROP, SETTLE_EASE_CSS } from "@/components/ui/motion";
import { STAGE_CUES } from "@/components/ui/stageCues";

export const COPY_ENTRANCE = {
  /* An arrival over the scene's own: lowered into place as the lens
   * opens, never launched (ui/rhythm.ts SETTLE). */
  ease: SETTLE_EASE_CSS,
  /* Every line comes DOWN into its mask from above (ui/motion.ts LINE_DROP). */
  line: LINE_DROP,

  /* The stone first, then the headline as the place settles: it CONDENSES
   * OUT OF INK where it stands (ui/ink/motion.ts INK: its own note and
   * pitch); where there is no ink it drops in as every line here does, at
   * this pitch. */
  title: { at: STAGE_CUES.words, stagger: LINE_DROP.stagger },
  /* The manifesto follows the headline's first line, not its last:
   * waiting for both makes two beats of one gesture. */
  lede: { at: STAGE_CUES.words + 0.25, stagger: 0.08 },
  /* The contact is the row's chrome, the year the foot's: they arrive with
   * the header and the dock, down the page. */
  contact: { at: STAGE_CUES.chrome.row },
  year: { at: STAGE_CUES.chrome.foot },
} as const;

/** Reduced motion: no travel, a short fade. */
export const COPY_REDUCED = {
  fadeSeconds: 0.4,
} as const;
