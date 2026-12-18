/**
 * ─── Settings · motion ───
 *
 * Tween, not spring: the dock arrives once, and the panel opens and closes
 * to fixed states. An open interrupted by a close reverses from where it
 * got to (overwrite), so nothing needs a velocity carried.
 */

import { CARD_ENTRANCE, REVEAL_EASE, REVEAL_EASE_FN, SETTLE_EASE_FN } from "@/components/ui/motion";
import { BEAT } from "@/components/ui/rhythm";
import { cubicBezier } from "@/components/ui/easing";
import { STAGE_CUES } from "@/components/ui/stageCues";

export const DOCK_MOTION = {
  /* Its entrance is an arrival the page makes: it settles, one beat, as a
   * line over the hero does (ui/rhythm.ts SETTLE; 0.9 s on the reveal
   * curve until 2026-12-01). */
  ease: SETTLE_EASE_FN,

  /* THE DOCK IS THE FOOT OF THE CHROME, last down the page near the end of
   * the hero's opening shot (ui/stageCues.ts). It comes DOWN into place as
   * every line over the hero does: the lift is negative, and its pre-state
   * is settings.css's (--space-settings-lift, the same distance). */
  enterDelay: STAGE_CUES.chrome.foot,
  enterSeconds: BEAT,
  enterLiftRem: -0.75,

  /* The panel floats up out of a blur, as a card does, shorter: it answers
   * a click. Blur is fine here: a 200px layer, once. */
  open: {
    seconds: 0.45,
    fromY: "0.5rem",
    fromScale: CARD_ENTRANCE.fromScale,
    fromBlurPx: 6,
    /* An answer to the hand: it starts at once (ui/rhythm.ts ANSWER). */
    ease: REVEAL_EASE_FN,
  },

  /* Out faster than in, ease-in: a dismissal leaves rather than settles. */
  close: {
    seconds: 0.18,
    toY: "0.25rem",
    toScale: 0.99,
    ease: cubicBezier(0.4, 0, 1, 1),
  },

  /* The drawn cross travelling to the new choice (a Framer layoutId). */
  pick: { duration: 0.32, ease: REVEAL_EASE },
} as const;

/**
 * THE SOUND'S BARS (SoundToggle). At rest four still bars, the frame's
 * mark; on, each rises and falls on its own period — φ and √ ratios of one
 * another, so the four never come round to the same picture (AGENTS.md:
 * ambient loops never repeat) — on the compositor (a scale, a Web
 * Animation each); off, each settles back from wherever it is.
 */
const PHI = (1 + Math.sqrt(5)) / 2;

export const SOUND = {
  /* Each bar's period, seconds: a slow voice, not a meter. */
  periods: [0.9, 0.9 * PHI, 0.9 * Math.SQRT2, 0.9 * Math.sqrt(3)],
  /* How far each reaches up and sinks, as a share of its resting height. */
  reach: [1.5, 1.08, 1.25, 1.7],
  sink: [0.45, 0.55, 0.4, 0.6],
  /* Off: back to rest, slower than it rose — sound fades out slower than
   * it comes in. */
  settleSeconds: 0.6,
  settleEase: "cubic-bezier(0.22, 1, 0.36, 1)",
  /* Reduced motion: on, the bars stand at these heights, still. */
  still: [1.5, 1, 1.25, 1.7],
} as const;

/**
 * A NEW QUALITY RELOADS THE PAGE (the user: "so they notice something
 * happen"). The cross travels to the choice first (`pick`), then the page
 * goes to the night — the curtain's own #0A0A0A — and reloads.
 */
export const RELOAD = {
  after: 0.28,
  fade: 0.5,
  ease: "cubic-bezier(0.4, 0, 0.2, 1)",
} as const;

/** Reduced motion: the panel and the dock simply appear, a short fade. */
export const DOCK_REDUCED = {
  seconds: 0.15,
} as const;
