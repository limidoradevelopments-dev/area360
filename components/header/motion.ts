/**
 * ─── Header · motion ───
 *
 * Tween, not spring: the header arrives once and stays. On the compositor
 * (ui/raiseLines.ts): it arrives over the hero's first seen frames, the
 * main thread's busiest.
 */

import { LINE_DROP, REVEAL_EASE_CSS, SETTLE_EASE_CSS } from "@/components/ui/motion";
import { STAGE_CUES } from "@/components/ui/stageCues";

export const HEADER_ENTRANCE = {
  /* An arrival: it settles (ui/rhythm.ts SETTLE). */
  ease: SETTLE_EASE_CSS,
  /* Every line comes DOWN into its mask from above (ui/motion.ts LINE_DROP). */
  line: LINE_DROP,
  /* The first of the chrome, near the end of the hero's opening shot
   * (ui/stageCues.ts). */
  at: STAGE_CUES.chrome.top,
  /* In reading order across the grid; tighter than a headline's 0.1, or
   * its eleven small lines would still be arriving after the foot. */
  stagger: 0.04,
} as const;

/** Reduced motion: no travel, a short fade. */
export const HEADER_REDUCED = {
  fadeSeconds: 0.4,
} as const;

/**
 * THE PHONE'S MENU (SiteHeader). Open: the night comes in over the page
 * and the words drop into place, the nav first; shut: it goes, faster —
 * a dismissal should not hold the eye.
 */
export const MENU = {
  open: { seconds: 0.35, ease: REVEAL_EASE_CSS },
  close: { seconds: 0.2, ease: "cubic-bezier(0.4, 0, 1, 1)" },
  /* The first word's drop after the night starts coming in, and the rest
   * after it, down the menu. */
  lineAt: 0.12,
  stagger: 0.05,
} as const;
