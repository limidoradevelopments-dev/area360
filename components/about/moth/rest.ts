/**
 * ─── About · the resting moth · its rest ───
 *
 * The moth's pose a frame, from the time between frames (motion.ts says
 * what a resting moth does, and why): its wings' dihedrals, its antennae's
 * turns, its light. One pose for every letter and every wing, sent to the
 * shaders as a few numbers.
 *
 * Its moments come on golden-ratio sequences (each wait lo + (hi − lo) ×
 * frac(n·φ + offset)): never on a beat, never alike twice running, the
 * shiver, the settling and the two antennae's flicks never coming round
 * together.
 */

import { cubicBezier } from "@/components/ui/easing";

import { MOTH_CALM, MOTH_REST } from "./motion";

/** The pose's numbers, in the order they are sent (engine.ts). */
export const REST_POSE = {
  /** The four wings' dihedrals, rad: right fore, left fore, right hind,
   *  left hind. */
  wings: 0,
  /** The antennae's turns about their bases, rad, outward: right, left. */
  antennae: 4,
  /** Its light, 0 to 1 (the alighting). */
  light: 6,
  size: 7,
} as const;

const TAU = Math.PI * 2;
const PHI = 1.618033988749895;

const riseEase = cubicBezier(...MOTH_REST.settle.riseEase);
const fallEase = cubicBezier(...MOTH_REST.settle.fallEase);
const flickDown = cubicBezier(0.22, 1, 0.36, 1);
const alightEase = cubicBezier(...MOTH_REST.alight.ease);
const lightEase = cubicBezier(...MOTH_REST.alight.lightEase);

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** The n-th wait of a sequence between `lo` and `hi`, s. */
function wait(n: number, offset: number, [lo, hi]: readonly [number, number]): number {
  const f = (n * PHI + offset) % 1;
  return lo + (hi - lo) * f;
}

/** A moment on its sequence: when the current one began, and the next. */
class Moments {
  private n = 0;
  at = Number.NEGATIVE_INFINITY;
  constructor(
    private next: number,
    private readonly offset: number,
    private readonly every: readonly [number, number],
  ) {}
  step(t: number): void {
    while (t >= this.next) {
      this.at = this.next;
      this.n += 1;
      this.next += wait(this.n, this.offset, this.every);
    }
  }
}

export interface Rest {
  /** On by `dt` seconds. */
  step(dt: number): void;
  /** The pose now, into `out` (REST_POSE's order). */
  pose(out: Float32Array): void;
  /** Whether anything is moving: always, at rest (its breath and its
   *  antennae); under reduced motion, only while its light comes up. */
  readonly moving: boolean;
}

/** A moth that alights now and rests. `calm`: it is simply there. */
export function createRest(calm: boolean): Rest {
  const r = MOTH_REST;
  const landed = r.alight.at + r.alight.seconds;
  let t = 0;
  const shiver = new Moments(landed + r.first.shiver, 0.21, r.shiver.every);
  const settle = new Moments(landed + r.first.settle, 0.63, r.settle.every);
  const flickRight = new Moments(landed + r.first.flick, 0.11, r.antenna.flick.every);
  const flickLeft = new Moments(landed + r.first.flick + 2.3, 0.47, r.antenna.flick.every);

  /** The settling's lift `u` s into it, rad. */
  const lifted = (u: number) => {
    const s = r.settle;
    if (u < 0) return 0;
    if (u < s.rise) return s.lift * riseEase(u / s.rise);
    if (u < s.rise + s.hold) return s.lift;
    if (u < s.rise + s.hold + s.fall) return s.lift * (1 - fallEase((u - s.rise - s.hold) / s.fall));
    return 0;
  };

  /** A flick's turn `u` s into it, rad: down on a hand note, back over a
   *  longer one. */
  const flicked = (u: number) => {
    const f = r.antenna.flick;
    if (u < 0 || u > f.down + f.up) return 0;
    if (u < f.down) return f.angle * flickDown(u / f.down);
    return f.angle * (1 - fallEase((u - f.down) / f.up));
  };

  /** The shiver's trembling `u` s into a burst, rad, at a phase offset
   *  (the hindwings behind). */
  const trembling = (u: number, behind: number) => {
    const s = r.shiver;
    if (u < 0 || u > s.seconds) return 0;
    const arch = Math.sin((Math.PI * u) / s.seconds) ** 2;
    const phase = TAU * s.hz * u - TAU * behind;
    return (s.amplitude * arch * (Math.sin(phase) + 0.45 * Math.sin(phase * PHI + 0.9))) / 1.45;
  };

  return {
    step(dt) {
      t += Math.max(0, dt);
      if (calm) return;
      shiver.step(t);
      settle.step(t);
      flickRight.step(t);
      flickLeft.step(t);
    },
    pose(out) {
      out.fill(0);
      if (calm) {
        for (let k = 0; k < 4; k += 1) out[REST_POSE.wings + k] = r.dihedral;
        out[REST_POSE.light] = clamp01(t / MOTH_CALM.fadeSeconds);
        return;
      }
      /* ALIGHTING: from half raised down onto the surface. */
      const a = alightEase(clamp01((t - r.alight.at) / r.alight.seconds));
      const base = r.alight.from + (r.dihedral - r.alight.from) * a;
      /* THE BREATH. */
      const b = r.breath;
      const breath = b.amplitude * (0.62 * Math.sin((TAU * t) / b.seconds) + 0.38 * Math.sin((TAU * t) / (b.seconds * b.ratio) + 1.3));
      /* THE SETTLING, the left a moment behind. */
      const u = t - settle.at;
      const right = lifted(u);
      const left = lifted(u - r.settle.lag);
      /* THE SHIVER. */
      const v = t - shiver.at;
      const fore = trembling(v, 0);
      const hind = trembling(v, r.shiver.hindLag);
      out[REST_POSE.wings] = base + breath + right + fore;
      out[REST_POSE.wings + 1] = base + breath + left + fore * 0.92;
      out[REST_POSE.wings + 2] = base + breath + right * 0.85 + hind;
      out[REST_POSE.wings + 3] = base + breath + left * 0.85 + hind * 0.92;
      /* THE ANTENNAE: their sweeps, and their flicks. */
      const n = r.antenna;
      out[REST_POSE.antennae] = n.sway * Math.sin((TAU * t) / n.seconds[0] + 0.4) + flicked(t - flickRight.at);
      out[REST_POSE.antennae + 1] = n.sway * Math.sin((TAU * t) / n.seconds[1] + 2.1) + flicked(t - flickLeft.at);
      out[REST_POSE.light] = lightEase(clamp01((t - r.alight.at) / r.alight.light));
    },
    get moving() {
      return !calm || t < MOTH_CALM.fadeSeconds;
    },
  };
}
