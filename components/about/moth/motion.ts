/**
 * ─── About · the resting moth · motion ───
 *
 * The promise's moth, written in its words (components/promise: the
 * calligram), AT REST on the about page's surface (the user, 2026-12-17:
 * "find a real moth acts and … place it like a real moth sitting … add
 * some subtle movements when someone is staying in this about hero
 * section … like wing movement"). Every number here is a note of THE BREATH
 * (ui/rhythm.ts) or the moth's own, and why.
 *
 * WHAT A RESTING MOTH DOES, read off how moths are seen to rest:
 *
 *   ITS POSTURE   the mark is drawn as a geometrid rests — wings spread
 *                 flat, the forewings over the tops of the hindwings,
 *                 pressed close to the surface — so it rests that way: a
 *                 shallow dihedral, the tips a few degrees off the surface,
 *                 the body down on it. A moth at rest also flattens to lose
 *                 its own shadow (a crypsis: the shadow is what gives it
 *                 away), so its shadow is a contact shadow, deepest at the
 *                 body, parting from the wing only toward the tips.
 *   STILLNESS     its first defence is not being seen: it moves rarely and
 *                 briefly. So the idle is MOSTLY STILL — a breath under the
 *                 eye's threshold, and three motions, each now and then:
 *   ITS ANTENNAE  insects sample the air with them: slow sweeps, each
 *                 antenna on its own period, and now and then a quick flick
 *                 down and back (antennal flicking). Held a little up off
 *                 the surface, their shadows part toward their tips.
 *   A SHIVER      before it flies a moth warms its flight muscles by
 *                 shivering them, the wings trembling through a few degrees
 *                 (Heinrich, Science 1974; the promise's moth gathers so,
 *                 11 Hz) — here a burst of a second that dies away, no
 *                 flight after it.
 *   A SETTLING    now and then it lifts its wings a little, holds, and lays
 *                 them down again, re-seating them; the left a moment after
 *                 the right, as nothing living moves both sides as one.
 *
 * WHEN: on a golden-ratio sequence (each wait lo + (hi − lo) × frac(n·φ)):
 * never on a beat, never the same twice in a row, never coming round
 * together (AGENTS.md: ambient loops never repeat). Everything on the time
 * between frames; parked off the screen and with the tab hidden.
 *
 * ITS ARRIVAL: it ALIGHTS. As the page comes up it is already settling, its
 * wings coming down from half raised onto the surface over a word note and
 * its light coming up out of the night with the surface (a TIDE).
 */

import { BREATH, SETTLE, TIDE } from "@/components/ui/rhythm";

const PHI = 1.618033988749895;

export const MOTH_REST = {
  /** The wings' dihedral at rest, rad: the tips ~4° off the surface. */
  dihedral: 0.07,

  /** THE BREATH: the dihedral's drift, rad, on two sines a golden ratio
   *  apart (the environment's period). Under the eye's threshold alone; it
   *  keeps the shadow's edge alive. */
  breath: { amplitude: 0.008, seconds: BREATH, ratio: PHI },

  /** THE ANTENNAE: a sweep each, rad, on their own periods (a breath's
   *  shortest note, and √2 of it); and a flick now and then — down on a
   *  hand note, back over a longer one — each antenna on its own sequence.
   *  `lift`: how far up off the surface each rises along its length, px a
   *  px (their shadows part toward the tips). */
  antenna: {
    sway: 0.045,
    seconds: [6.3, 6.3 * Math.SQRT2] as readonly [number, number],
    flick: { angle: 0.16, down: 0.16, up: 0.63, every: [4.5, 11] as readonly [number, number] },
    lift: 0.16,
  },

  /** THE SHIVER: a burst of `seconds`, rising and dying on a sine's arch;
   *  the wings tremble ±`amplitude` rad at `hz` (and at φ of it, softer),
   *  the hindwings a little behind. */
  shiver: { every: [9, 17] as readonly [number, number], seconds: 1.1, amplitude: 0.04, hz: 11, hindLag: 0.07 },

  /** THE SETTLING: the wings lifted `lift` rad over `rise` (the hand's
   *  answer), held, and laid down over `fall` (SETTLE); the left `lag`
   *  behind the right. */
  settle: {
    every: [17, 29] as readonly [number, number],
    lift: 0.2,
    rise: 0.5,
    hold: 0.2,
    fall: 1.25,
    lag: 0.07,
    riseEase: [0.22, 1, 0.36, 1] as const,
    fallEase: SETTLE.points,
  },

  /** THE FIRST of each after it has alighted, s: a shiver soon (the visitor
   *  has just arrived: it is alive), the first settling later. */
  first: { shiver: 2.6, settle: 8.5, flick: 1.6 },

  /** THE ALIGHTING: its wings from `from` rad down to rest over `seconds`
   *  (SETTLE), from `at`; its light up over `light` on the tide. */
  alight: { at: 0.2, from: 0.62, seconds: 1.6, light: 1.6, ease: SETTLE.points, lightEase: TIDE.points },
} as const;

/** Reduced motion: it is simply there — no alighting, no idle — and its
 *  light comes up over a short fade. */
export const MOTH_CALM = { fadeSeconds: 0.4 } as const;

/** The longest frame the clock honours, s: a frame after the loop has
 *  parked, or the tab was away, is not a leap. */
export const MOTH_LONGEST_FRAME = 0.1;
