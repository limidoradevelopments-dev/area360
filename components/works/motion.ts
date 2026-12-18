/**
 * ─── Works · motion ───
 *
 * Every duration, distance and threshold the works move by, with why.
 *
 * THE CARDS' MOTION IS THE STYLESHEET'S (works.css, THE FLOAT and THE RISE):
 * each card floats over the page at its own depth, and comes up to it from
 * the foot of the screen nearer the eye and leaning — scroll-driven CSS
 * animations on the compositor, their numbers and reasons written there,
 * once: the script that follows them (float.ts) reads them.
 *
 * THE CARDS HAVE NO ENTRANCE (2026-11-11, the user). THE TITLE CONDENSES OUT
 * OF INK (2026-12-09, the user, of the main titles: the hero's, the works'
 * — it had none since 2026-11-12): `TITLE` below, the ink's own timing in
 * ui/ink/motion.ts. The tag beside it plays its own (ui/motion.ts EYE_TAG).
 * The hand over a picture is the current's (ui/current/motion.ts).
 */

import { EYE_TAG, EYE_TAG_REDUCED } from "@/components/ui/motion";
import { ANSWER, LEAVE, STAGGER, TEMPO } from "@/components/ui/rhythm";

/**
 * A WORK STILL TO COME, PRESSED (WorkSoon; 2026-12-18, the user: a press
 * "shows a simple message top on the image, coming soon" instead of a
 * page): "COMING SOON" stamped over its picture on the section's own stamp
 * (the "WORKS" tag's strip, in the whole white), over a veil of the night.
 *
 *   in    AN ANSWER TO THE HAND (Motion Rhythm: the hand is answered on
 *         ANSWER, which starts at once; a wipe that gathers reads as lag):
 *         the stamp drawn in from the left over a hand note, the veil
 *         coming with it.
 *   hold  a place note: time to read two words and see the card again.
 *   out   A LEAVE, two notes shorter than its arrival, carried on out the
 *         way it came in (to the right), the veil with it. A press while
 *         it stands holds it again; a press as it leaves brings it back
 *         from where it stands.
 *   calm  under reduced motion (the section's own `respectReducedMotion`):
 *         a short fade in and out, nothing drawn across.
 */
export const SOON = {
  inSeconds: TEMPO.hand[5],
  inEasing: ANSWER.css,
  holdSeconds: TEMPO.place[1],
  outSeconds: TEMPO.hand[3],
  outEasing: LEAVE.css,
  calmSeconds: EYE_TAG_REDUCED.fadeSeconds,
} as const;

/**
 * THE TITLE (ui/ink): once most of it is on the screen, as the tag beside
 * it, and a sequence's pitch after the tag's strip begins to draw — the
 * tag at the left margin, then the title on the axis: one gesture, read
 * left to right. Where there is no ink it fades (it has no masks).
 */
export const TITLE = {
  threshold: EYE_TAG.threshold,
  at: EYE_TAG.wordAt + STAGGER.sequence,
} as const;

/**
 * THE FLOAT AND THE RISE, FOLLOWED (float.ts; 2026-12-01, the Motion Rhythm):
 * on a desktop the cards follow the scroll at its own weight (ui/rhythm.ts
 * FOLLOW.scroll, the hero camera's), drifting on and settling when the page
 * stops.
 */
export const FLOAT = {
  /** Where a hand hovers finely, at a desktop's width: a phone's column
   *  floats as one in CSS, with the finger's own scroll. */
  media: "(hover: hover) and (pointer: fine) and (min-width: 768px)",
  /** Its code is asked for once the section is within this of the screen,
   *  and it runs while the section is within `wakeMargin` (the stylesheet
   *  floats the cards until it arrives: the hand-over is seamless). */
  loadMargin: "200% 0px",
  wakeMargin: "100% 0px",
  /** Settled within this, px of scroll: written exactly and the loop let
   *  go. */
  rest: 0.2,
  /** A card with less than this of its rise left lies flat: its layer drawn
   *  with no transform, its words on the pixel. */
  flat: 0.0004,
  /** The furthest the cards are ever behind the page, screens. */
  mostBehind: 1,
  /** The longest frame honoured, s (a stall is not motion). */
  maxFrame: 0.1,
} as const;
