/**
 * ─── Process · motion ───
 *
 * Every duration, threshold and share the process moves by, with why
 * (AGENTS.md, Motion Rhythm: each a note of the tempo, each curve one of
 * the five).
 *
 * THE SCROLL PICKS THE STEP, THE CLOCK PLAYS THE CHANGE. The stage is held
 * (process.css, the pin) while the visitor scrolls through the steps; which
 * step is shown is the scroll's (an equal share of the held scroll each),
 * but a change of step is an EVENT, triggered and played on the clock, never
 * scrubbed (as the promise's flight picks its gear: a line scrubbed by a
 * flick jumps where a played one moves). The flower to come is the scroll's
 * own clock (the bloom is scrubbed: scrolled back, it closes).
 */

import { EYE_TAG } from "@/components/ui/motion";
import { BEAT, LEAVE, SETTLE, STAGGER, TIDE } from "@/components/ui/rhythm";

/**
 * THE ENTRANCE, ONCE, after the curtain, as the stage comes onto the screen
 * (a third of it): the tag draws its strip (ui/EyeTag) and the title
 * condenses out of ink a sequence's pitch after it, as the works' does;
 * then the column of numbers drops into its masks, and the first step's
 * verb, name and lines rise into theirs, top to bottom; the great word
 * behind comes up as light does, on the tide.
 */
export const ENTRANCE = {
  threshold: 0.35,
  /** The title, a sequence's pitch after the tag's strip begins. */
  titleAt: EYE_TAG.wordAt + STAGGER.sequence,
  /** The column of numbers, small chrome: a glance apart. */
  indexAt: 0.5,
  indexStagger: STAGGER.glance,
  /** The first step: its verb, then its name, then its lines, a reading
   *  pitch apart down the screen. */
  stepAt: 0.75,
  /** The great word: light, not a line — a fade on the tide over the
   *  place's shortest note. */
  watermarkSeconds: 2,
  watermarkEasing: TIDE.css,
} as const;

/**
 * A CHANGE OF STEP: what was shown leaves its masks the way the scroll
 * goes (up out of them scrolling on, down scrolling back), on LEAVE, two
 * notes shorter than an arrival; what comes rises (or drops) in after it
 * on SETTLE, a beat, as every line arrives. Each part a reading pitch after
 * the one above it, top to bottom: the verb at the top of the screen, then
 * the name and the lines at its foot.
 */
export const STEP_CHANGE = {
  leaveSeconds: 0.63,
  leaveEasing: LEAVE.css,
  /** The new step begins as the old is half gone. */
  arriveAt: 0.25,
  arriveSeconds: BEAT,
  arriveEasing: SETTLE.css,
  stagger: STAGGER.read,
  /** The share of a line's height it travels out of and into its mask
   *  (ui/motion.ts LINE_ENTRANCE's). */
  travelPercent: 110,
} as const;

/**
 * A NUMBER PRESSED GOES TO ITS STEP (ProcessIndex, processMotion `go`): the
 * hand asks, so the step's words answer at once (a change as above, played
 * on the clock), while the page TRAVELS to the step's place in the held
 * scroll as a move between two places does — on the TIDE, from rest to
 * rest — the flower opening or closing on the way (it follows the scroll).
 * The scroll's own choice of step waits until the page has arrived (the
 * step between is gone through, not shown); a hand that scrolls on the way
 * takes the page back at once.
 *
 *   land     where in its share the page comes to rest: past the share's
 *            edge by more than the slack (STEPS.hysteresis), so the step is
 *            the one shown, and before the bloom starts for the first (the
 *            bud: bloom/motion.ts BLOOM_OPEN starts at 6% of the steps:
 *            0.15 of a share is 5%)
 *   seconds  the travel by how many shares it crosses: a step the word
 *            tier's top note (its words land in about as long), more the
 *            place's first two — never a slide that outlasts its answer
 *   grace    past its time a travel the scroll library never finished (it
 *            was stopped: the phone's menu open) lets the scroll choose again
 */
export const TRAVEL = {
  land: 0.15,
  seconds: [1.6, 2, 2.5],
  easing: TIDE.fn,
  grace: 0.5,
} as const;

/** Reduced motion (`respectReducedMotion`): no travel, a short cross-fade. */
export const STEP_REDUCED = { fadeSeconds: 0.2 } as const;

/**
 * THE HELD SCROLL, SHARED: each step is shown for an equal share of it (the
 * stylesheet's --size-process-pin). A step changes where the scroll crosses
 * a share's edge; this much of a share either side is the same step still,
 * so a hand resting on an edge does not flicker between two.
 */
export const STEPS = {
  hysteresis: 0.04,
} as const;
