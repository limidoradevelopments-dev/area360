/**
 * ─── About · motion ───
 *
 * The page's arrival, on THE BREATH (ui/rhythm.ts), top to bottom by
 * geometry, as the home page's first screen arrives — without its curtain
 * and its opening shot, so a beat sooner:
 *
 *   the surface's light up out of the night (a TIDE, a word note), the moth
 *   alighting on it as it comes (moth/motion.ts); the header's lines
 *   dropping into their masks first, as the light is half up; then every
 *   line over the surface dropping in, in reading order a reading pitch
 *   apart, the portrait floating up with them (ui/revealBlocks). Below the
 *   first screen each block plays as it comes onto the screen (the
 *   statement, how the work is done, each question's row) and a sequence
 *   keeps its pulse.
 */

import { STAGGER, TIDE } from "@/components/ui/rhythm";

export const ABOUT_ENTRANCE = {
  /** The surface's light: up out of the night over a word note. */
  surface: { seconds: 1.6, easing: TIDE.css },
  /** The header's first line (SiteHeader `entranceAt`): the light half up. */
  header: 0.4,
  /** The first screen's words, after the header's eleven lines have begun. */
  words: 0.7,
  /** Its lines a reading pitch apart; blocks a sequence's. */
  lineStagger: STAGGER.read,
  pitch: STAGGER.sequence,
  /** A block below the first screen plays once this much of it is seen. */
  threshold: 0.25,
} as const;

/** Reduced motion: the surface simply fades up. */
export const ABOUT_REDUCED = { surfaceSeconds: 0.4 } as const;
