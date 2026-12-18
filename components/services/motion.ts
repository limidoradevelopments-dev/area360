/**
 * ─── Services · motion ───
 *
 * Every duration, delay and threshold the services move by, with why. The
 * curves are the house's (ui/motion.ts).
 *
 * THE NAME'S BREAK is the contact's (ui/motion.ts FRAME_BREAK, the same
 * clock), ONCE A HOVER (FrameBreak `repeat` off; 2026-11-29, the user: "not
 * gonna do that … only doing the frame breaking thing at its first hover"),
 * a large word's: three strata.
 *
 * On the site's one rhythm (ui/rhythm.ts, AGENTS.md Motion Rhythm): every
 * duration a note of its tempo, arrivals on its settle, answers to the hand
 * on its answer.
 */

import { SETTLE, STAGGER } from "@/components/ui/rhythm";

/**
 * THE ENTRANCE, ONCE, A ROW AT A TIME (AGENTS.md: one entrance, top to
 * bottom): as each row comes onto the screen, its name rises into its mask;
 * the open row's panel after its name. Rows that arrive together go in
 * reading order, by where they stand, a sequence's pitch apart (ui/rhythm.ts
 * STAGGER.sequence: the rules' own, so names and rules keep one pulse).
 */
export const SERVICES_ENTRANCE = {
  /** Once this much of a row is on the screen (a third: the name, not
   *  its panel). */
  threshold: 0.3,
  /** Between rows arriving together. */
  stagger: STAGGER.sequence,
  /** An open row's panel, after its name begins: as the name lands its
   *  first half. */
  panelAfter: 0.3,
} as const;

/**
 * THE RULES, A SEQUENCE (2026-12-01, the user: "start this from middle and
 * equally drawing left and right … starting from first one, then with a
 * simple delay, going to the end"). Each rule DIVIDES the page, so it draws
 * as the curtain's axis does, the site's first gesture: OUT FROM ITS
 * CENTRE to both ends at once (utilities.css data-reveal-wipe "centre"),
 * on the settle (an arrival the page makes: it gathers and lands long, as
 * the camera does). Until then each drew from the left margin on the wipe.
 *
 * ON A PULSE, TOP TO BOTTOM: each rule draws as it comes onto the screen,
 * but never sooner than `pitch` after the one above began — rules that come
 * in together cascade from the first to the last, one that comes in later
 * keeps the pulse. Its own watch, not its row's: a row's rule stands under
 * its panel, often a screen below its name.
 */
export const SERVICES_RULES = {
  /** Each half travels half the page: a note over the line's beat
   *  (ui/rhythm.ts TEMPO.word; the curtain's axis takes 1.4 s for a screen's
   *  height). */
  seconds: 1.25,
  easing: SETTLE.css,
  /** The pulse between one rule and the next (ui/rhythm.ts
   *  STAGGER.sequence). */
  pitch: STAGGER.sequence,
  /** A rule draws once it is this far up from the screen's foot: seen
   *  being drawn, not drawn as it comes in under the edge. */
  margin: "0px 0px -12% 0px",
} as const;

/**
 * THE PANEL, OPENED AND CLOSED (a press on a name). ITS HEIGHT IS A
 * LAYOUT, animated on the main thread: the rows under it move with it, a
 * reflow a frame for under a second, the page's foot alone below it.
 * Interrupted, it goes the other way from where it stands (never a jump).
 *
 *   open   the house's reveal curve: fast out, arriving softly.
 *   close  a little quicker, the words fading as it shuts, so nothing is
 *          seen cut in half by its edge.
 */
export const SERVICES_PANEL = {
  openSeconds: 0.8,
  closeSeconds: 0.6,
  /** Closing, its words gone in this. */
  fadeSeconds: 0.25,
  /** Opening, its parts after it begins: the seal first (a thing looked
   *  at, floating up: ui/motion.ts CARD_ENTRANCE), the paragraph's lines
   *  rising in turn (LINE_ENTRANCE, LINE_STAGGER apart), the contact last. */
  sealAt: 0.08,
  linesAt: 0.14,
  lineStagger: 0.08,
  contactAfterLines: 0.08,
} as const;

/**
 * THE SEAL CATCHES THE LIGHT, ONCE, AS ITS PANEL OPENS (the promise's sheen
 * over the landed letters, the eye tag's glint along its strip: the site's
 * light passing over a thing once, never a pulse). A band of light crosses
 * the carving from its upper left, lighting the grooves' lower walls as it
 * passes; only the carving, not the stone round it. Its rest is unlit
 * (services.css), so nothing is written when it is let go.
 */
export const SERVICES_SHEEN = {
  /** After the panel begins to open: as the seal lands. */
  at: 0.45,
  seconds: 1.6,
  easing: "cubic-bezier(0.45, 0, 0.25, 1)",
} as const;

/** Reduced motion (`respectReducedMotion`): no travel, no wipe, no sheen,
 *  a short fade; the panel opens and shuts at once. */
export const SERVICES_REDUCED = { fadeSeconds: 0.2 } as const;
