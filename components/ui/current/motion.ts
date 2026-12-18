/**
 * ─── The current · motion ───
 *
 * WHAT THE HAND LEAVES IN A PICTURE (2026-12-04, the user, with a capture of
 * a dark page of flowers that smear under the mouse: "I want to use this …
 * moving on top of images and our CTA images and every image … don't exactly
 * copy … incorporate it with our existing system"; it replaced the works'
 * drag, a frame broken into slices and pixels). A picture lies as if under
 * the lake's surface: the hand moves the water over it, the water takes the
 * picture along, and what is seen is a long exposure of it being carried —
 * drawn out along the hand's way, then drawn back to itself as the water
 * stills.
 *
 * READ OFF THE CAPTURE, frame by frame: a flower ~200 px across is taken
 * whole, so the hand reaches ~100 px; it is drawn out 60–115 px, along the
 * hand's way alone, its petals kept as fine streaks; the smear starts ~50 ms
 * behind the mouse; it is down to 40% in 0.35 s and clear in about 1; a
 * picture's edge is taken with it, out over the page. Theirs is a map of the
 * hand's speed that fades in place. OURS IS WATER: the push cannot pile up
 * (field.ts), so it turns back round the hand on both sides and goes on a
 * little after the hand has stopped, as the hero's fog and its lake do.
 *
 * FOLLOWERS, NOT TWEENS (AGENTS.md, Motion Rhythm §5): everything here is a
 * rate, e-foldings a second, so it answers a hand that turns mid-way.
 *
 * Sizes in print units (ui/scale.ts printPx): the same share of a picture at
 * any screen, the print growing both.
 */

import { FOLLOW } from "../rhythm";

export const CURRENT = {
  /* ── The hand ── */
  /** The hand's reach: the σ of its push, print units (65 px at 1920: seen
   *  over ~100). */
  handPrint: 3.4,
  /** The water follows the hand this fast: ~45 ms behind, the capture's, so
   *  a mouse that reports in jerks still pushes smoothly. */
  follow: 22,
  /** How fast the water under the hand takes its speed, and how much of it:
   *  never all (a hand moves through water). THIS IS HOW STRONG IT IS: a
   *  streak is as long as the water goes. 0.9 at first, the capture's own
   *  length; the user, the same day: "it's too much … subtle it down". */
  grip: 32,
  take: 0.5,
  /** The fastest hand honoured, print units a second (~4800 px/s at 1920): a
   *  pointer that jumps across the screen is not a hand. */
  fastest: 250,
  /** The hand this far off a picture's edge, print units, already moves it:
   *  the edge is taken before the hand is on it, and after it has left. */
  outsidePrint: 5,

  /* ── The water ── */
  /** It stills at the weight of everything the hand moves here (ui/rhythm.ts
   *  FOLLOW.hand, the hero's camera's): half gone in 0.14 s, so the current
   *  goes on a little past a hand that stops. */
  still: FOLLOW.hand,
  /** The push turns back on itself rather than piling up: passes of the
   *  pressure's relaxation a step, each step starting from the last one's. */
  pressure: 10,

  /* ── The picture ── */
  /** The picture comes back to itself while the water is still going: past
   *  its longest a streak is 95% of it at 0.2 s, half at 0.5, a third at 0.7,
   *  6% at 1.2 (theirs is clear in 1, with no water to still). */
  back: 3.2,
  /** And sooner the further it was taken: at this length, print units (77 px
   *  at 1920; 115 until it was brought down with `take`), its pull is doubled,
   *  and no streak is longer. */
  reachPrint: 4,

  /* ── The sums ── */
  /** A cell of the field, print units (24 px at 1920): a third of the hand's
   *  σ, read back through a cubic, so nothing of the grid is seen. */
  cellPrint: 1.25,
  /** The longest step, s: a longer frame is taken in several. */
  step: 1 / 110,
  /** The longest frame honoured, s: a stall is not motion. */
  longest: 0.05,
  /** Under this a streak is nothing, CSS px: the field is put down. */
  asleep: 0.2,

  /** The scroll at rest this long, s, the canvas is laid over the picture
   *  nearest the hand, ready for it (pictures.ts): by then a card has drifted
   *  to its place (works/float.ts). */
  settle: 0.25,

  /** The hand moving to another picture: what it left on this one fades (a
   *  copy of it) while the new one takes the canvas, s (a hand's note). */
  handOff: 0.5,
} as const;

/**
 * WHEN A SECTION ASKS FOR IT (wake.ts): before it is needed, and while nothing
 * would show it. Making its context holds the page a frame or two (6–40 ms,
 * production, AMD integrated GPU), but waits for whatever the GPU process is
 * doing: 0.3–0.6 s in the middle of a page's entrance or the moth's flight.
 * Until 2026-12-04 the works asked once its top had passed the screen's top
 * and the scroll had rested: a visitor who stopped with its title still in
 * view had no water at all, and one who went on waited 0.8–1.4 s with the hand
 * already on the picture. Now the first move is answered in 75–140 ms, the
 * water's own lag (follow, above) included.
 */
export const CURRENT_LOAD = {
  /** A calm page before it: this long, s, without a frame longer than `stall`
   *  (a browser new to the page stops for 0.3–1.2 s two or three times as the
   *  visitor first scrolls, making what it draws the page's filters with);
   *  then the browser's next idle moment, waited for at most `idle` s. */
  calm: 0.4,
  stall: 0.1,
  idle: 0.5,
  /** THE WORKS', reached down the whole page. Over the hero only once its
   *  arrival (4.2 s), its stepping up (2.5 more) and the promise's letters
   *  (asked for at 5 s) are done; once scrolled past it, whose scene is then
   *  parked, at once. NOT WHILE THE MOTH FLIES: its wings beat on the clock and
   *  its letters are thrown, through the same GPU process, from where the
   *  works' top stands 1.66 screens under the screen's top (promise/motion.ts
   *  FLIGHT) to where it comes onto the screen; made in there, the letters'
   *  frames were held 0.3–2 s. */
  works: { after: 8, busy: [1, 1.8] },
  /** A WORK'S PAGE, whose pictures are there from the start: once its entrance
   *  has landed (work-detail/motion.ts). */
  page: { after: 1.5 },
  /** A picture is put on the GPU once it is this near the screen. */
  near: "50% 0px",
} as const;
