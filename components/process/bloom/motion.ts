/**
 * ─── The bloom · motion ───
 *
 * Everything the process's flower moves by, and why (AGENTS.md, Motion
 * Rhythm). THE FLOWER IS THE SCROLL'S OWN CLOCK: scrolled on, it opens;
 * scrolled back, it closes, as the promise's letters go back up into their
 * lines. What the scroll moves FOLLOWS it at a crane's weight (FOLLOW.scroll,
 * the hero's descent): the stage is held and the flower drawn in it, so
 * following lags no finger — it only takes the steps out of a wheel's
 * notches.
 */

import { BREATH, FOLLOW, SETTLE, TEMPO, TIDE } from "@/components/ui/rhythm";

/**
 * THE OPENING, over the steps' scroll (pin.ts stepsAt, 0 to 1): the bud
 * holds for the first breath of scroll (the stage has only just been held:
 * the visitor sees what is there before it moves), and the flower is whole
 * at 80% of the steps' scroll, so the third step reads over it open (at 90%
 * until 2026-12-18, the user: "this is just a process section … make a bit
 * more speed while I'm scrolling": open in 2.05 screens of scroll, not 2.3).
 * Between, the flower opens AT ONE PACE OF ITS OWN CHANGE (pace.ts: the
 * footage's frames are not evenly far apart — 14 to 48 px of change at 1920,
 * so a frame a stretch of scroll lurched and crawled), the steps changing at
 * a third and two thirds of the scroll, the flower then at ~3 (the bud
 * cracking open: Discovery) and ~9.9 (spread: Design), settling as
 * Execution comes.
 *
 * NO EASE BUT AT ITS ENDS (2026-12-11, the user: the flower's transitions
 * "jumping … choppy and abrupt"; the research: a scrubbed sequence moves
 * LINEARLY in the scroll — GSAP's own image-sequence scrub is ease "none",
 * Apple's product pages the same — and eased within, it speeds up and slows
 * down under a hand that scrolls evenly). The detent that leaned the flower
 * toward each footage frame (until this day: f − 0.35 · sin(2πf)/2π) made
 * its speed pulse ×2 eleven times over the opening, a beat at every frame —
 * the "jumping". Only its ENDS are eased, as a crane leaves and lands:
 *   rise  the share of the opening over which it gathers from the held bud
 *   land  the share over which it settles open (longer: the open flower is
 *         the place the steps arrive at)
 * Its peak speed then 1 / (1 − (rise + land)/2) = 1.29 times the mean, its
 * speed continuous everywhere (pace.ts shoulders).
 *
 * `follow`: the scroll's follow, as a CRITICALLY DAMPED SPRING's rate, rad/s
 * (ui/easing follow). The crane's weight (FOLLOW.scroll, 7 e-foldings a
 * second) was a first-order follow: its speed stepped every time a wheel's
 * notch landed. A spring carries its speed, so a notch bends it and never
 * steps it. At twice the rate it lags a steady scroll by the same ~0.14 s
 * (a spring's lag behind a ramp is 2/ω). Since 2026-12-18 it follows the
 * dive alone: the opening is asked for a whole frame at a time and played
 * there (BLOOM_PLAY), its scroll still mapped as above.
 */
export const BLOOM_OPEN = {
  from: 0.06,
  to: 0.8,
  rise: 0.15,
  land: 0.3,
  follow: 2 * FOLLOW.scroll,
} as const;

/**
 * PLAYED TO A WHOLE FRAME, NEVER HELD BETWEEN TWO (2026-12-18, the user: a
 * slow scroll still stopped on a soft blend inside the petals — "it plays
 * until this soft blend disappear. It shows a complete frame"; play.ts).
 * The scroll (as BLOOM_OPEN maps it) asks for a WHOLE frame; the flower is
 * carried there on the clock, by the same critically damped spring the
 * scroll's follow was (ui/easing follow), so a frame asked for mid-way bends
 * its way and never steps it, and a scroll that runs on through the frames
 * is one motion, a little behind it.
 *
 *   lead     how far into a frame's scroll the next is asked for: a fifth,
 *            ~50 px of a 1080 screen — half a wheel's notch, so the first
 *            notch answers, and a hair's scroll never does
 *   turn     how far back the scroll must come before the frame goes back:
 *            the line's own slack (a scroll settling a few px back would
 *            play a frame and unplay it)
 *   seconds  how long a frame takes to come: 99% of the way by 0.5 s, 90% by
 *            0.29 — A HAND NOTE: the frame is what the scroll asked for, an
 *            answer, not an arrival the page makes (0.8 s, the word tier's
 *            first note, the first build: the user, "too slow"); a slow
 *            scroll sees the bud open a frame at a time, the blend between
 *            only ever in motion, at most ~0.43 s; a critically damped step
 *            is 99% there at 6.64 / ω
 *   rest     how near a whole frame counts as on it (a frame's share, and
 *            its speed a second): 0.2% of the next frame over it is under
 *            a level, and the loop then parks on the frame itself
 */
export const BLOOM_PLAY = {
  lead: 0.2,
  turn: 0.15,
  seconds: TEMPO.hand[5],
  rate: 6.64 / TEMPO.hand[5],
  rest: { at: 0.002, speed: 0.02 },
} as const;

/**
 * THE DIVE (2026-12-11, the user's capture of a flower the camera falls into
 * before the closing call: read frame by frame — the open flower held, the
 * camera pushing in faster and faster with the picture streaking out from
 * its middle, the disc filling the frame and its florets going to soft
 * blobs as they pass the lens). Here over the dive's scroll (pin.ts diveAt,
 * 0 to 1), the scroll's own clock again: scrolled back it comes out.
 *
 * THE CAMERA GOES IN, NOTHING OPENS (2026-12-15, the user: "the flower is
 * zoomed in and its middle part is opening … very ugly … make it zoom and
 * I'm going inside to it, not opening it and transfer to another place …
 * zoom in with some motion blur … then appear my portrait with CTA"). Until
 * that day a dark iris grew out of the disc's heart while the petals were
 * still lit — the call shown through a hole cut in the flower, a portal —
 * and the last light went as a grey veil (the glow grown over the dark) with
 * a faint ring at the iris's edge. Now there is no hole: ONE PUSH, RAMPING
 * IN, carries the eye into the disc, and the dark is the disc's own. Read
 * off the footage (bloom.json disc): its petals ~100–120 of 255, the florets'
 * ring ~25–75, inside 0.6 of its radius 13–29 — so as the push passes ~25
 * times the open framing the petals and then the florets have streamed out
 * past the screen's edges and what fills it is the flower's own dark heart,
 * printed a few levels over the night. The last of that light goes on the
 * tide while the camera is still at its fastest, and as it goes the canvas
 * goes clear over the closing call held under it (cta.css), whose portrait
 * comes up out of the same dark CARRYING THE SAME MOTION (cta/portrait/
 * motion.ts PORTRAIT_PASSAGE: still flying in, then landing). A SPEED RAMP
 * across a match on dark, never a cut to another place.
 *
 *   push     the camera's way in: `depth` times the open flower's framing
 *            at `cut`, an exponential (each stretch of scroll the same ratio
 *            nearer, as a dolly into a thing feels), its log on the scroll's
 *            `ramp` power, so it gathers and is at its fastest at the cut.
 *            40: by ~25 the screen is the disc's inner dark at every shape
 *            (the half-diagonal under 0.6 of the disc's radius at 1920 and
 *            at 390); deeper only magnifies a few dark texels
 *   centre   by when the disc has come to the screen's middle (it stands
 *            a little above it, open): before the push is fast
 *   dusk     the last of the flower's light going, on the tide, from `from`
 *            to `to` (the cut): its tone toward the night and the canvas
 *            clear with it, so what lies under it shows as the flower goes
 *   calm     reduced motion: no push, the flower dissolving into the call
 *            over this stretch instead, on the tide
 *   words    the words leaving, over this first stretch: the screen is the
 *            flower's alone when the camera goes in
 *   defocus  the lens's blur at the end, in the picture's mip levels: the
 *            florets passing it go soft
 *   shutter  how long the camera's shutter is open, s: the streaks are its
 *            exposure of the push's speed (a film frame's is 1/50: a dive is
 *            a long exposure, so longer)
 *   streak   the longest streak, a share of a point's distance from the
 *            disc's middle
 *   still    THE ZOOM BLUR IS THE PUSH'S, NOT ONLY THE HAND'S (the user:
 *            "zoom in with some motion blur"): exposed from the scroll's
 *            speed alone, a hand that stops mid-dive saw a sharp flower
 *            frozen 20 times nearer, a photograph, not a fall. So the streak
 *            is never less than this share of `streak` times the push's own
 *            speed at the scroll's point (its log's slope, 1 at the cut): a
 *            whisper as it begins, most of the streak as it goes in; a fast
 *            hand adds the rest
 */
export const DIVE = {
  push: { depth: 40, cut: 0.74, ramp: 3 },
  centre: 0.4,
  dusk: { from: 0.6, to: 0.74, curve: TIDE.fn },
  calm: [0.5, 0.95] as const,
  words: [0, 0.22] as const,
  defocus: 3.2,
  shutter: 0.09,
  streak: 0.34,
  still: 0.6,
} as const;

/** How far into the push (0 to 1) the scroll's `d` is: the share of the
 *  push's log, so `depth` to that power is the zoom. */
export function pushAt(d: number): number {
  const { cut, ramp } = DIVE.push;
  return Math.pow(Math.min(1, Math.max(0, d) / cut), ramp);
}

/** The push's speed at `d` (its log's slope, a share of its slope at the
 *  cut): the zoom blur a still hand sees there (`still`). */
export function pushSpeedAt(d: number): number {
  const { cut, ramp } = DIVE.push;
  return d <= 0 || d >= cut ? 0 : Math.pow(d / cut, ramp - 1);
}

/**
 * ITS ARRIVAL, ONCE: up out of the page's black as the stage comes onto the
 * screen (its top a third up it, the steps' entrance: process/motion.ts
 * ENTRANCE), CONDENSING AS IT COMES, as the curtain's words do out of mist
 * (preloader/motion.ts): spread across a few mip levels
 * of itself and drawing together. The flower is a place, not a word: the
 * light a tide over a place's note, the spread settling with it.
 */
export const BLOOM_ARRIVAL = {
  /** The stage's top above this share of the screen's height. */
  at: 0.65,
  seconds: 3.2,
  light: TIDE.fn,
  condense: SETTLE.fn,
  /** The spread it begins at, mip levels. */
  spreadFrom: 3,
} as const;

/**
 * IT BREATHES: a stem in still air leans and comes back, about its foot, on
 * the environment's breath (BREATH, the hero camera's drift, the fog's rise
 * and fall) and a second period φ of it, so it never comes round the same
 * (AGENTS.md: ambient loops never repeat). Radians at the most: a petal's
 * tip moves ~3 px at 1920, felt more than seen. Gone in the dive (the camera
 * goes into the disc, where a sway would be a swing).
 */
export const BLOOM_BREATH = {
  period: BREATH,
  ratio: 1.618,
  lean: 0.0045,
  /** Gone by this share of the dive. */
  until: 0.25,
} as const;

/**
 * ITS CLOCK: the most it draws a second (60; breathing alone, 30: its
 * breath moves a petal a few px over seconds), and the longest frame
 * honoured as motion, s.
 */
export const BLOOM_CLOCK = { fps: 60, breathFps: 30, longest: 0.08 } as const;

/**
 * THE HAND OVER IT (ui/current): the water every picture of the site's lies
 * under, here a little lighter than over a card — a flower's petals are
 * fine and the stage is the screen.
 */
export const BLOOM_CURRENT = { hand: 1.2, take: 0.75, reach: 1 } as const;

/**
 * WHEN ITS CODE, ITS PICTURES AND ITS CONTEXT ARE MADE (BloomStage): as the
 * closing portrait's (cta/portrait/motion.ts PORTRAIT_LOAD) — making a
 * context holds the page a moment, so once the section is within `near` of
 * the screen at the scroll's next rest, at the latest within `close`.
 */
export const BLOOM_LOAD = {
  near: "250% 0px",
  close: "60% 0px",
  rest: 0.25,
} as const;

/** Reduced motion (`respectReducedMotion`): the flower still opens with the
 *  scroll (it is what the section says), but holds still otherwise: no
 *  breath, no water, a short fade up, and the dive only darkens. */
export const BLOOM_REDUCED = { fadeSeconds: 0.4 } as const;
