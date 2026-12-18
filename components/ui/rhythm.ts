import { cubicBezier, type Easing } from "./easing";

/**
 * ─── THE BREATH: the site's one motion rhythm ───
 *
 * (2026-12-01, the user: "keep a one animation system rhythm … every
 * animation needs to feel connected … sometimes we can break it a little";
 * AGENTS.md, Motion Rhythm.) THE HERO'S ENVIRONMENT IS THE REFERENCE: a
 * still lake in fog, a camera that gathers from rest and lands softly (its
 * lens 4.2 s, its crane 3 s, its light 1.8 s), a fog and a camera that
 * breathe about every ten seconds. Everything else moves to that place's
 * time: on its ladder of durations, on its curves, in its order. Here is
 * the one source; ui/motion.ts and every feature's motion.ts take their
 * curves and steps from it, tokens.css mirrors what CSS needs.
 */

/* ── THE TEMPO ──
 * Every duration is a note of one ladder: 1 s × 2^(i/3), to its round
 * figure — the type chord's and the macro spaces' own step (×1.26), and
 * the R10 preferred numbers (ISO 3: ten a decade, three an octave), so the
 * BREATH, 10 s, is exactly a decade over the BEAT, 1 s. A rung of time is a
 * rung of type is a rung of space. Read off the place itself, before this
 * was written: the lens's 4.2 s, the crane's 3, the line's 1, the link's
 * hairline 0.4, the drift and the fog's breath ~9.5 — each within a few
 * per cent of a note. A duration a design asks for lands on the closest
 * note; a tie goes to the shorter (as a space's tie goes to the tighter).
 *
 * THE TIERS say what a note is for:
 *   pulse   0.0625: only a break's (ui/motion.ts FRAME_BREAK): each state a
 *           burst is dealt, four octaves under the beat, 16 a second
 *   hand    0.16–0.63: an answer to a hover or a press
 *   word    0.8–1.6: an arrival — a line, a card, a rule (the beat, 1 s)
 *   place   2–5: the scene — its light, its camera
 *   breath  6.3–10: an idle loop's period, never a transition; loops beside
 *           one another stand at φ, √2, √3 of it, so they never come round
 *           together (AGENTS.md: ambient loops never repeat)
 */
export const TEMPO = {
  pulse: 1 / 16,
  hand: [0.16, 0.2, 0.25, 0.32, 0.4, 0.5, 0.63],
  word: [0.8, 1, 1.25, 1.6],
  place: [2, 2.5, 3.2, 4, 5],
  breath: [6.3, 8, 10],
} as const;

/** The beat: a line's fall into its mask, a card's float, the unit of the
 *  ladder. */
export const BEAT = 1;

/** The breath: the environment's period (the camera's drift, the fog's
 *  rise and fall ~9.5 s; 6 a minute, the pace of a resting breath). */
export const BREATH = 10;

/**
 * STAGGERS, by what the set is. Halves of one another: a sequence's pitch
 * is a hand note, reading is half it, a glance a quarter.
 *   glance    small chrome in reading order (the header's eleven lines)
 *   read      a passage's lines, top to bottom
 *   sequence  things in a row that each arrive whole: rows, rules, cards
 */
export const STAGGER = {
  glance: 0.04,
  read: 0.08,
  sequence: 0.16,
} as const;

/* ── THE CURVES ──
 * Five, one family. Each is the four numbers, the CSS string and the
 * callable (GSAP takes a function), built from one tuple so they cannot
 * drift apart (ui/motion.ts's rule). */
export interface Curve {
  readonly points: readonly [number, number, number, number];
  readonly css: string;
  readonly fn: Easing;
}

function curve(x1: number, y1: number, x2: number, y2: number): Curve {
  return {
    points: [x1, y1, x2, y2],
    css: `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})`,
    fn: cubicBezier(x1, y1, x2, y2),
  };
}

/**
 * SETTLE: AN ARRIVAL THE PAGE MAKES ON ITS OWN (a line, a card, a rule, a
 * broken frame coming home). The environment never starts at full speed:
 * the camera gathers, the fog gathers. So an arrival gathers through its
 * first tenth (it starts at 0.6 of its mean speed, never from a dead stop,
 * which would read as late), is half-way at a quarter and 90% at 56%, and
 * lands over its second half — the line is LOWERED into place, seen moving
 * for its whole beat. (ANSWER, below, was every arrival's curve until
 * 2026-12-01: half-way at 13% of its time and 90% at 37%, then creeping the
 * last tenth — a launch, an interface's, against a lens that opens over
 * 4.2 s.)
 */
export const SETTLE = curve(0.32, 0.2, 0.12, 1);

/**
 * ANSWER: WHAT THE HAND ASKS FOR (a hover's hairline, a panel opened, a
 * menu, a choice, a frame break opening as the hand arrives). It starts at once — an answer that gathers reads as a
 * lag — and settles long, with no overshoot. The house's reveal curve
 * (ui/motion.ts REVEAL_EASE) is this.
 */
export const ANSWER = curve(0.22, 1, 0.36, 1);

/**
 * TIDE: A MOVE BETWEEN TWO PLACES, OR THE LIGHT COMING AND GOING (the
 * hero's scene up out of the night: hero/motion.ts ENTRANCE). Slow in and
 * slow out, symmetric enough to read as a tide, a shade quicker to land.
 */
export const TIDE = curve(0.45, 0, 0.4, 1);

/**
 * LEAVE: AN EXIT. It accelerates away, never settles (the curtain's words
 * sinking: preloader/motion.ts SINK), and is about two notes shorter than
 * the arrival it undoes: a dismissal does not hold the eye.
 */
export const LEAVE = curve(0.55, 0, 0.75, 0.25);

/**
 * WIPE: A STRIP THAT CARRIES WORDS, DRAWN IN READING ORDER (the eye tag's
 * strip, a link's hairline, a row of dots that begins a panel; ui/motion.ts
 * WIPE_EASE): held back, fast through its middle, arriving. A rule that
 * DIVIDES the page draws from its centre on SETTLE instead (the curtain's
 * axis: AGENTS.md, Motion Rhythm).
 */
export const WIPE = curve(0.78, 0, 0.3, 1);

/**
 * THE FOLLOWERS, for what a target moves under (springs and ui/easing
 * approach: never a tween, which restarts its easing when the target
 * moves).
 *   hand    the camera held by the hand: a critically damped spring's
 *           frequency, rad/s (hero/stage/motion.ts PARALLAX; ~1 s to land)
 *   scroll  what the scroll moves follows it at a crane's weight,
 *           e-foldings a second (~0.14 s behind: hero/stage/motion.ts
 *           DESCENT; the works' cards: works/float.ts). Never on a phone's
 *           native scroll: a follow on the main thread lags the finger.
 */
export const FOLLOW = {
  hand: 5,
  scroll: 7,
} as const;
