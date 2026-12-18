import { ANSWER, BEAT, SETTLE, TEMPO, WIPE } from "./rhythm";

/**
 * ─── Shared Motion Tokens ───
 *
 * Curves and entrances every feature may share, on THE BREATH (ui/rhythm.ts:
 * the site's one tempo and its curves, AGENTS.md Motion Rhythm). Each curve
 * is exported three ways — tuple (Framer Motion / the four numbers), CSS
 * string, and callable (GSAP takes a function as an ease) — all from the one
 * tuple in rhythm.ts, so they cannot drift apart.
 *
 * Feature-specific timings do NOT go here. They go in that feature's own
 * motion.ts, next to the reasoning for each number, on the tempo's notes.
 */

/**
 * The reveal curve: rhythm.ts ANSWER, what the hand asks for — a deep
 * ease-out with no overshoot that starts at once. Things answer and stop;
 * nothing bounces past its mark. (Every arrival's curve until 2026-12-01;
 * an arrival the page makes on its own now SETTLEs.)
 */
export const REVEAL_EASE = ANSWER.points;
export const REVEAL_EASE_CSS = ANSWER.css;
export const REVEAL_EASE_FN = ANSWER.fn;

/**
 * The settle curve: rhythm.ts SETTLE, an arrival the page makes on its own
 * (a line, a card, a rule): it gathers through its first tenth and lands
 * over its second half, as the hero's camera does.
 */
export const SETTLE_EASE_CSS = SETTLE.css;
export const SETTLE_EASE_FN = SETTLE.fn;

/**
 * The commitment wipe — `cubic-bezier(0.78, 0, 0.3, 1)`. Asymmetric on
 * purpose: held back for the first fifth, ~3x peak velocity through the
 * middle, and a tail SHORTER than the head so the fill arrives rather than
 * drifting into place. Symmetric in-outs float at both ends and read generic.
 */
export const WIPE_EASE = WIPE.points;
export const WIPE_EASE_CSS = WIPE.css;

/** Tactile press — a short, purely decelerating settle. */
export const PRESS_EASE_CSS = "cubic-bezier(0.33, 1, 0.68, 1)";

/**
 * Card entrance: float up slightly, scale 0.98 → 1, blur drops away. The
 * blur is cheap on a card-sized layer and expensive on a full-viewport one —
 * never apply this to a section-sized element. Its pre-state is the
 * stylesheet's (tokens.css --space-reveal-card-from, --size-reveal-card-from,
 * --blur-reveal-card-from): the same values, so the tween starts where the
 * server's first paint holds the card.
 * ONE BEAT, SETTLING (2026-12-01, the Motion Rhythm): a card arrives as a
 * line does, gathering and landing long (it was 0.9 s on the reveal curve,
 * launched).
 */
export const CARD_ENTRANCE = {
  fromY: "1.5rem",
  fromScale: 0.98,
  fromBlurPx: 8,
  seconds: BEAT,
  stagger: 0.1,
  easing: SETTLE.css,
} as const;

/** Masked line reveal: the line slides up out of its own overflow boundary.
 *  Its pre-state is the stylesheet's (tokens.css --size-reveal-line-from:
 *  the same share). One beat, SETTLING: an arrival the page makes on its
 *  own is lowered into place, seen moving for the whole second (rhythm.ts
 *  SETTLE; on the reveal curve until 2026-12-01). */
export const LINE_ENTRANCE = {
  fromYPercent: 110,
  seconds: BEAT,
  stagger: 0.1,
  easing: SETTLE.css,
} as const;

/**
 * The same reveal the other way: the line comes DOWN into its mask from
 * above it (the user, 2026-10-30, for everything over the hero: "top to
 * bottom"). Its pre-state is the stylesheet's (utilities.css,
 * data-reveal-drop on the part's root).
 */
export const LINE_DROP = {
  ...LINE_ENTRANCE,
  fromYPercent: -LINE_ENTRANCE.fromYPercent,
} as const;

/**
 * THE EYE TAG's entrance (ui/EyeTag: a short lead and a word spelled out
 * on a strip, 2026-11-11; one strip since 2026-11-13), shared by every
 * section that sets one.
 *
 * THE LEAD drops into its masks as every line over the night does; THE
 * WORD IS DRAWN IN, left to right, with the house's wipe (WIPE_EASE: held
 * back, then fast through its middle, arriving): the strip comes in under
 * the letters, which appear cut out of it as it passes, and a light rides
 * its front — the whole white, one letter's share wide, up fast and dying
 * slowly (`glint`: the site's glare, never a pulse: sharp, light, gone). So
 * the eye is led along the word once, at the pace of a reading glance (the
 * eight letters were struck over ~0.5 s; the wipe's fast middle crosses
 * them in about that). ONE PASS: no loop, nothing left running.
 */
export const EYE_TAG = {
  /** Once most of it is on the screen. */
  threshold: 0.6,
  /** The lead's lines, as every paragraph's (LINE_ENTRANCE.stagger less). */
  lineStagger: 0.08,
  /** The word begins as the lead's first line lands its first half. */
  wordAt: 0.3,
  /** The strip's wipe, end to end. */
  wordSeconds: 0.9,
  /** The light: up in `peak` of its time, then a long fall, past the
   *  wipe's landing. */
  glintSeconds: 1.2,
  glintPeak: 0.12,
} as const;

/** The eye tag under reduced motion: no travel and no glint, a short fade. */
export const EYE_TAG_REDUCED = { fadeSeconds: 0.2 } as const;

/**
 * THE FRAME BREAK (ui/FrameBreak: a main call to act, under the hand,
 * 2026-11-27; the user: "break frames like what you did on our preloader
 * text … cutting like three places"). The frame round the word — and the
 * word — cut through the word's middle, as the curtain cuts its words (one
 * cut through a small word, three through a large: `shear`), and thrown out
 * of register.
 *
 * ITS RHYTHM IS A SHUFFLE'S (2026-12-04, the user, with a capture of a link
 * whose letters shuffle under the hand: "get this speed … it has a rhythm …
 * don't exactly copy this … something middle ground"). Read off the capture
 * frame by frame, four hovers alike: three wrong states, the first at once,
 * each held 1/16 s, then whole, nothing eased, 0.19 s in all. 1/16 s is a
 * note of the site's own tempo, four octaves under the beat (rhythm.ts
 * TEMPO.pulse). THE MIDDLE GROUND: the same three pulses, each its own deal
 * of the break and weaker than the last, but GLIDED into (the hand's answer,
 * most of the way in a frame) where the capture cuts, and one short settle
 * home where it stops: 0.35 s. Until then a break was out over 0.25 s and
 * home over 0.86: the user, "it's too much slow".
 *
 * AND IT GOES OUT ROUND THE WORD (the user's idea: "near other frames also
 * … like, boom"): each pulse breaks other pieces of the frame, a ring
 * further out than the last (`shards`), so the break leaves the word as a
 * ring leaves a stone in the lake, and is gone.
 */
export const FRAME_BREAK = {
  /** A pulse, s: every state the break is dealt is held this long. */
  pulse: TEMPO.pulse,
  /** Pulses a burst: the hover's first the capture's three; while the hand
   *  rests, aftershocks of two. */
  pulses: { first: 3, after: 2 },
  /** Each pulse this share of the one before it: one shock, dying. */
  fall: 0.62,
  /** Into each pulse's place: ANSWER over the pulse — 78% of the way in a
   *  60 Hz frame, landed by the third — so a tick is struck, not a jump cut
   *  (snapped in one frame, the first read as the page jumping: 2026-12-01). */
  glide: ANSWER.points,
  /** HOME from the last pulse, on the settle, IN ONE MOVE: a hand note, over
   *  the little that is left of the throw. NOTHING CROSSES ITS REGISTER AS IT
   *  LANDS (2026-12-01, the user, of a quiver at the waterline: "I don't need
   *  that. So settle it down"). */
  home: { seconds: 0.16, ease: SETTLE.points },
  /** THE FRAME'S CUTS, BY THE WORD'S SIZE (2026-12-01, the user: "for small
   *  buttons, it doesn't need to cut off three places. Only one is enough.
   *  Like cutting off center. Big buttons, it can cut off by three"): how
   *  far each stratum of it is thrown, print units, at a burst's first
   *  pulse, top to bottom (ui/FrameBreak `size`; frame-break.css lays the
   *  cuts).
   *    three  A LARGE WORD (the services' names): the cap band one way, the
   *           middle the other, the foot (the waterline) furthest — the
   *           curtain's [0.22, −0.14, 0.36] em of its word, at the frame's
   *           own scale (31, 19 and 50 px at 1920).
   *    one    A SMALL WORD (a call to act in the support voice, 12 px at
   *           1920: three strata of its capitals were slivers a few pixels
   *           tall): ONE CUT THROUGH ITS CENTRE, the upper half thrown as the
   *           middle band is and the lower as the foot. The middle entry is
   *           the empty stratum's (drawn 0 tall). */
  shear: { three: [1.6, -1, 2.6], one: [-1, 0, 2.6] } as const,
  /** THE WORD IS HEAVIER THAN THE FRAME ROUND IT (2026-12-04, the user: "the
   *  letter pieces are moving, it's too much. So keep it simple"): its own
   *  throws, EMS OF THE WORD, not the frame's. Thrown as the frame is, a 12
   *  px word's halves stood 70 px apart, side by side, read twice; now the
   *  tear through it is 0.4 of its own size (a small word: 5 px at 1920) and
   *  0.15 of it (a large: 17 px), and the word is always one word. */
  letters: { three: [0.07, -0.05, 0.1], one: [-0.16, 0, 0.24] } as const,
  /** Its softness across while out, a Gaussian's σ as a share of its
   *  throw: clearing as it comes home (the curtain's soft copy clearing).
   *  At 0.3 the thrown frame smeared and the cuts were lost in it. */
  soft: 0.1,
  /** THE OTHER PIECES OF THE FRAME, ring by ring (`rings`, a pulse each):
   *  long thin strips of whatever is behind — sky, branches, a rule of the
   *  page — each blown the way it lies from the word and held a pulse. HARD
   *  ON THE TICK, both ways: a piece of film missing its place, never a
   *  thing that slides. Print units, but for `light` and `feather`. */
  shards: {
    /** How many, how far past the word's box across and down, how thick
     *  beside the first ring's. THE STRATA REACH 8 AND 3 ROUND THE WORD: the
     *  first ring lies across their ends, the others clear of them. */
    rings: [
      { count: 6, x: 6, y: 3.6, thick: 1 },
      { count: 6, x: 12, y: 7, thick: 0.8 },
      { count: 5, x: 19, y: 10.5, thick: 0.6 },
    ],
    width: [5, 13] as const,
    height: [0.5, 6] as const,
    /** Across, away from the word; and down, a little: a rule or a branch
     *  lying level shows no throw across. */
    throwX: [1.8, 4.6] as const,
    throwY: 0.6,
    /** Each a little lighter or darker than its place, up to this share: a
     *  strip of even sky thrown across is the same strip. */
    light: 0.08,
    /** The share of its length each end fades over. */
    feather: 0.14,
    /** Where the first stands, turns round the word from its right. */
    turn: 0.07,
  },
  /** THE ECHO: a soft double, breathing up to `peak` in the first `peakAt`
   *  of the burst and thinning away, drifting across from its reach to
   *  `turn` of it: `reach` print units (the frame's), `letters` ems (a large
   *  word's: round a small one it was not seen), σ `soft` print units (the
   *  curtain's mist double). */
  echo: { peak: 0.35, peakAt: 0.32, reach: 2, letters: 0.4, turn: -0.5, soft: 0.45 },
  /** Each stratum's ends drawn in by up to this share of the frame's
   *  width, a draw a pulse: three strips of one length read as a box. BOTH
   *  ENDS ALIKE (2026-12-01, the user: the break must stand on the word's
   *  centre "every time, everywhere"): drawn in at each end apart, a wide
   *  name's middle stratum reached ~80 px further one way than the other
   *  (measured at 1920), and the break read off-centre. */
  span: 0.16,
  /** WHOLE BETWEEN BURSTS while the hand rests, s, least and most, by a
   *  golden draw: gusts over still water. Notes of the tempo, so a burst still
   *  comes every ~1.5 to 2.8 s now each is a quarter as long (0.8 to 2
   *  until 2026-12-04). */
  rest: [1.25, 2.5] as const,
  /** An aftershock's strength, least and most (the hover's first by
   *  `arrival`). */
  strength: [0.5, 0.8] as const,
  /** THE HOVER'S FIRST BURST, BY THE HAND'S SPEED (2026-12-01): the hand
   *  disturbs everything in this world by how fast it moves — the lake's
   *  rings, the fog's wake (hero/water/motion.ts HAND_RIPPLES: full at
   *  900 px/s) — and so the frame: whole at `fast` CSS px a second (ui/
   *  handSpeed), `least` for a hand that drifts onto it. */
  arrival: { least: 0.75, fast: 900 },
  /** The share of aftershocks thrown the other way first. */
  flip: 0.4,
} as const;
