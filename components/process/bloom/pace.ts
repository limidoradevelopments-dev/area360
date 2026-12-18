/**
 * ─── The bloom · its pace and its camera's way ───
 *
 * Where the scroll stands → how open the flower is → where the camera
 * frames it: pure functions, worked out once a frame by the engine.
 *
 * WHY THIS IS NOT A STRAIGHT LINE (2026-12-11, the user: the flower's
 * changes "feel choppy and abrupt rather than fluid … not jarring jumps").
 * Measured on the footage (npm run process-bloom): its twelve frames are
 * 180 ms apart, and from one to the next the picture moves 14 to 48 px on
 * a 1920 screen — the bud cracking open (frames 2 → 3) three and a half
 * times as far as the last petals settling; scrolled through at an even
 * share a frame, the flower lurched and crawled. And each frame was a
 * corner: the straight way in, another straight way out, the petals
 * turning 37–68° as they passed it.
 *
 * So, as an image sequence is scrubbed (GSAP's helper keeps the frame index
 * LINEAR in the scroll: an ease through its middle speeds the picture up
 * and slows it, a ramp the eye reads as a lurch):
 *   THE PACE      the scroll goes to the picture's own distance, not its
 *                 frame count (an arc length, bloom.json `pace`), on a
 *                 monotone cubic through the frames (Fritsch & Butland), so
 *                 its speed never steps at a frame;
 *   THE ENDS      only the ends are eased (`shoulders`): the bud gathers
 *                 from rest as the stage settles and the open flower lands
 *                 long, the middle at one even speed;
 *   THE CORNERS   the shader carries each pixel on a cubic through the
 *                 frames instead (shaders/bloom.ts);
 *   THE CAMERA    follows the head's centre of light, smoothed (bloom.json
 *                 `track`), on a Catmull–Rom curve: the box's edges it
 *                 followed were whichever petal stood out furthest.
 */

import BLOOM from "./bloom.json";

const FRAMES = BLOOM.frames;
const PACE = BLOOM.pace;
const TRACK = BLOOM.track;
const HEADS = BLOOM.heads;

/* ── The ends ── */

/** The opening's share for the scroll's share `u` (0 to 1) through it: the
 *  speed rising from rest over the first `rise` of it (a smoothstep: no
 *  step in its acceleration either), even, and falling to rest over the
 *  last `land`. Its top speed is the mean's 1 / (1 − (rise + land) / 2). */
export function shoulders(u: number, rise: number, land: number): number {
  const x = u < 0 ? 0 : u > 1 ? 1 : u;
  /* ∫ smoothstep = s³ − s⁴ / 2: half its length at its top. */
  const ramp = (s: number) => s * s * s - (s * s * s * s) / 2;
  const whole = 1 - (rise + land) / 2;
  let at: number;
  if (x < rise) at = rise * ramp(x / rise);
  else if (x > 1 - land) at = whole - land * ramp((1 - x) / land);
  else at = rise / 2 + (x - rise);
  return at / whole;
}

/* ── The pace: the opening's share → the frame (0 to 11) ── */

/* The tangents of a monotone cubic through (pace, frame): Fritsch & Butland's
   weighted harmonic mean of the secants either side, one-sided at the ends.
   Worked out once. */
const SLOPES: number[] = (() => {
  const n = PACE.length;
  const h = PACE.slice(1).map((p, i) => Math.max(1e-6, p - PACE[i]));
  const d = h.map((w) => 1 / w);
  const m = new Array<number>(n);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    m[i] = (3 * (h[i - 1] + h[i])) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]);
  }
  return m;
})();

/** The frame (0 to the last, fractional) for the opening's share `p`. */
export function frameAt(p: number): number {
  const x = p < 0 ? 0 : p > 1 ? 1 : p;
  let i = 0;
  while (i < PACE.length - 2 && x > PACE[i + 1]) i++;
  const w = PACE[i + 1] - PACE[i];
  const s = w > 0 ? (x - PACE[i]) / w : 0;
  const s2 = s * s;
  const s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * i + (s3 - 2 * s2 + s) * w * SLOPES[i] + (-2 * s3 + 3 * s2) * (i + 1) + (s3 - s2) * w * SLOPES[i + 1];
}

/* ── The camera's way ── */

const centre = (k: number) => [(HEADS[k][0] + HEADS[k][2]) / 2, (HEADS[k][1] + HEADS[k][3]) / 2];
const LAST = FRAMES - 1;
/* The track's span, as logs: the camera draws back by their ratio. */
const SPAN = TRACK.map((t) => Math.log(t[2]));
/* Where the boxes place the bud and the open flower (process.css) is the
   head's box's middle: the track's centre is carried there by these, from
   the one to the other as the camera draws back. */
const OFF_FIRST = centre(0).map((c, j) => c - TRACK[0][j]);
const OFF_LAST = centre(LAST).map((c, j) => c - TRACK[LAST][j]);

/** A Catmull–Rom curve through the frames' values, one-sided at the ends. */
function through(values: (k: number) => number, b: number): number {
  const k = Math.min(LAST - 1, Math.max(0, Math.floor(b)));
  const s = Math.min(1, Math.max(0, b - k));
  const p0 = values(k);
  const p1 = values(k + 1);
  const m0 = k > 0 ? (p1 - values(k - 1)) / 2 : p1 - p0;
  const m1 = k + 1 < LAST ? (values(k + 2) - p0) / 2 : p1 - p0;
  const s2 = s * s;
  const s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1;
}

export interface Track {
  /** How far the camera has drawn back, 0 (the bud's framing) to 1 (the
   *  open flower's). */
  back: number;
  /** The frame's point (0 to 1) the camera keeps where the boxes stand. */
  x: number;
  y: number;
}

/** The camera's way at frame `b` (0 to the last), written into `into`. */
export function trackAt(b: number, into: Track): Track {
  const span = through((k) => SPAN[k], b);
  const back = Math.min(1, Math.max(0, (span - SPAN[0]) / (SPAN[LAST] - SPAN[0])));
  into.back = back;
  into.x = through((k) => TRACK[k][0], b) + OFF_FIRST[0] + (OFF_LAST[0] - OFF_FIRST[0]) * back;
  into.y = through((k) => TRACK[k][1], b) + OFF_FIRST[1] + (OFF_LAST[1] - OFF_FIRST[1]) * back;
  return into;
}
