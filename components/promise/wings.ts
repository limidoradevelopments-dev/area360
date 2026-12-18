/**
 * ─── Promise · the wings ───
 *
 * The moth's flight, on its own clock (motion.ts FLIGHT): THE SCROLL PICKS
 * THE GEAR, THE CLOCK PLAYS IT. A beat sampled by the scroll strobed under
 * a flick (the wagon wheel: a wing more than half a stroke on between two
 * frames), and a scrubbed throw happened in one frame; so here the scroll
 * only says which gear the moth is in — still, slow, fast, the blast — and
 * everything that moves is integrated from the time between frames:
 *
 *   THE BEAT: its phase integrated from a tempo that follows the gear, its
 *   stroke's size following too — a change of gear a change of pace,
 *   never a jump of the wing.
 *   THE GEARS: up one at a time, each held at least its dwell, however far
 *   the scroll has run ahead (a flick still sees the moth wake, quicken
 *   and blast); down at once.
 *   THE BLAST: a timeline in seconds, played forward while the scroll is in
 *   the blast's gear and back (faster) when it is not — the letters fly
 *   back onto the moth.
 *
 * One pose for every letter, worked out here once a frame and sent as a
 * few numbers; the shader turns each letter with its wing (shaders/
 * letters.ts `wingPoint`). A WING'S ANGLE is its turn up toward the eye
 * about the body's line, rad: 0 flat (the engraving's pose), up to ~1.2 at
 * the top of a stroke, below 0 under flat. The right and left wings part by
 * the moth's yaw; the hindwings follow the forewings a little behind.
 *
 * THE THROW IS ONE FORMULA, here and in the shader (`throwAngle`, which
 * mirrors this one): a letter lets go from the pose the shader works out
 * for its own moment of letting go, and that must be the pose it was held
 * in the frame before — so through the throw nothing else moves the wings
 * (the shiver has stilled, the beat and the yaw have gone), and both wings
 * are one.
 */

import { approach } from "@/components/ui/easing";

import { FLIGHT } from "./motion";

const TAU = Math.PI * 2;
const PHI = 1.618033988749895;

/** The pose's numbers, in the order they are sent (assembly.ts). */
export const POSE = {
  /** The four wings' angles: right fore, left fore, right hind, left hind. */
  wings: 0,
  pitch: 4,
  /** The body's rise and fall, px (negative up). */
  bob: 5,
  /** The moth lifted off its engraving: its size, less one. */
  lift: 6,
  /** How far it has gathered (0 to 1): its letters' light and glow. */
  charge: 7,
  /** The flash at the body: its strength, and its radius in the mark's
   *  widths. */
  flash: 8,
  flashRadius: 9,
  size: 10,
} as const;

function smoothstep(from: number, to: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/** When the throw starts, and how long it takes, seconds into the blast. */
export const THROW_FROM = FLIGHT.draw.seconds;
export const THROW_SECONDS = FLIGHT.throw.seconds;

/** The wings' angle through the throw, `blast` seconds into the blast:
 *  from drawn back to thrown up, accelerating (a power stroke). The
 *  shader's `throwAngle` is this. */
export function throwAngle(blast: number): number {
  const q = Math.min(1, Math.max(0, (blast - THROW_FROM) / THROW_SECONDS));
  return FLIGHT.draw.angle + (FLIGHT.throw.up - FLIGHT.draw.angle) * q * q;
}

/** The clap: the wings passing flat in the throw, seconds into the blast. */
export function clapAt(): number {
  const back = FLIGHT.draw.angle;
  return THROW_FROM + THROW_SECONDS * Math.sqrt(-back / (FLIGHT.throw.up - back));
}

/** When a letter `reach` of the way from the body to the farthest lets go,
 *  seconds into the blast (before its own jitter). */
export function releaseAt(reach: number): number {
  const [q0, q1] = FLIGHT.release;
  return THROW_FROM + THROW_SECONDS * (q0 + (q1 - q0) * reach);
}

/** The blast's end: the last letter's light out, and the last star's. */
export const BLAST_END = releaseAt(1) + FLIGHT.jitter + Math.max(FLIGHT.burst.life, FLIGHT.burst.starLife);

/** Where the blast's playhead belongs with the scroll `p` screens after the
 *  mark is held: a unit of its timeline is a screen of scroll from the
 *  blast's gear (motion.ts FLIGHT.scrub). */
export function blastAtScroll(p: number): number {
  return Math.min(BLAST_END, Math.max(0, p - FLIGHT.gears.blast));
}

/** Which gear the scroll asks for, `p` screens after the mark is held. */
function gearAt(p: number): number {
  const g = FLIGHT.gears;
  return p < g.from ? 0 : p < g.fast ? 1 : p < g.blast ? 2 : 3;
}

export interface Flight {
  /** On by `dt` seconds, the scroll `p` screens after the mark is held;
   *  `worksAt`, the scroll (screens after the mark is held) at which the
   *  next section's top enters the screen's foot. */
  step(p: number, dt: number, worksAt: number): void;
  /** Straight to where the scroll stands, nothing played: a page opened
   *  part-way down, laid again after a resize. */
  settle(p: number): void;
  /** Straight to the gear `p` asks for, `blast` seconds into the blast:
   *  a moment drawn unseen (the warm-up) or on demand (development). */
  seek(p: number, blast: number): void;
  /** The pose now, or `ahead` seconds on (a shutter's, for the streaks),
   *  into `out` (POSE's order). `screen` is the screen's height, px. */
  pose(out: Float32Array, ahead: number, screen: number): void;
  /** The blast's playhead, in its timeline's units. */
  readonly blast: number;
  /** How fast the playhead is moving, units a second (the streaks'). */
  readonly rate: number;
  /** Whether anything is moving on the clock: the loop draws every frame
   *  while it is. */
  readonly moving: boolean;
}

/** A flight. `calm` (reduced motion): the moth never moves; the blast's
 *  timeline still runs, and the letters only fade (the shader). */
export function createFlight(calm: boolean): Flight {
  const g = FLIGHT.gears;
  let gear = 0;
  let held = 0;
  let wanted = 0;
  let tempo: number = g.tempo[0];
  let stroke = 0;
  let lift = 0;
  let phase = 0;
  let clock = 0;
  let blast = 0;
  let blastRate = 0;
  /* Where the scroll puts the playhead; the playhead follows it. */
  let target = 0;

  /* Toward a gear's value, exact at any frame rate; there once within a
     thousandth, so a settled flight stops asking for frames. */
  const follow = (current: number, target: number, dt: number) => {
    const next = approach(current, target, g.follow, dt);
    return Math.abs(next - target) < 1e-3 ? target : next;
  };

  const flight: Flight = {
    step(p, dt, worksAt) {
      dt = Math.min(Math.max(dt, 0), 0.1);
      clock += dt;
      wanted = gearAt(p);
      /* How far the scroll has run past the blast's gear toward the works'
         entry, 0 to 1: a quick scroll's lead. */
      const rush = Math.min(1, Math.max(0, (p - g.blast) / Math.max(worksAt - g.blast, 0.01)));
      /* Down at once; up one gear at a time, each held its dwell — less of
         it the further the scroll has run ahead (all of it at a reading
         pace; none once the works is due: measured at 1.5 screens a
         second, full dwells held the blast until the works was in). */
      if (wanted < gear) {
        gear = wanted;
        held = 0;
      } else if (wanted > gear && held >= g.dwell[gear] * (1 - rush) ** 2) {
        gear += 1;
        held = 0;
      }
      held += dt;
      const level = Math.min(gear, 2);
      tempo = follow(tempo, g.tempo[level], dt);
      stroke = follow(stroke, calm ? 0 : g.stroke[level], dt);
      lift = follow(lift, gear > 0 ? 1 : 0, dt);
      phase = (phase + tempo * dt) % 1;
      /* THE BLAST ON THE SCROLL, SMOOTHED (motion.ts FLIGHT.scrub; the
         user: played on the clock it was "like a video"; raw, a flick threw
         it in a frame): the playhead
         follows where the scroll puts it, exact at any frame rate — a slow
         scroll plays it frame by frame, a still one holds it, a flick runs
         it quickly but whole, back plays it backward. */
      const before = blast;
      target = blastAtScroll(p);
      const next = approach(blast, target, FLIGHT.scrub.follow, dt);
      blast = Math.abs(next - target) < 1e-4 ? target : next;
      blastRate = dt > 0 ? (blast - before) / dt : 0;
    },
    settle(p) {
      wanted = gearAt(p);
      gear = wanted;
      held = 0;
      const level = Math.min(gear, 2);
      tempo = g.tempo[level];
      stroke = calm ? 0 : g.stroke[level];
      lift = gear > 0 ? 1 : 0;
      target = blastAtScroll(p);
      blast = target;
      blastRate = 0;
    },
    seek(p, at) {
      flight.settle(p);
      blast = Math.min(Math.max(at, 0), BLAST_END);
      target = blast;
    },
    pose(out, ahead, screen) {
      out.fill(0);
      if (calm) return;
      const f = FLIGHT.flap;
      const d = FLIGHT.draw;
      const t = clock + ahead;
      const b = Math.max(0, blast + blastRate * ahead);

      /* THE BEAT, its phase warped so it turns fast at the bottom and
         lingers at the top. */
      const at = TAU * (phase + tempo * ahead);
      const beat = (a: number) => {
        const w = a + f.skew * Math.sin(a);
        return f.angle * ((1 - f.below) / 2 - ((1 + f.below) / 2) * Math.cos(w));
      };
      const warped = at + f.skew * Math.sin(at);

      /* HOW FAR IT HAS GATHERED, from the blast's start. */
      const drawn = smoothstep(0, d.seconds, b);
      const beating = stroke * (1 - drawn);

      /* THE YAW: the whole moth turning slowly on its line, never the same
         (two sines a golden ratio apart). */
      const yawClock = (TAU * t) / f.yawSeconds;
      const yaw = f.yaw * beating * (0.7 * Math.sin(yawClock + 0.7) + 0.3 * Math.sin(yawClock * PHI + 2.1));

      /* THE SHIVER while it gathers, stilled before the throw. */
      const shivering = drawn * (1 - smoothstep(d.seconds - d.still, d.seconds, b));
      const shiver = (d.shiver * shivering * (Math.sin(TAU * d.hz * t) + 0.6 * Math.sin(TAU * d.hz * PHI * t + 1.3))) / 1.6;

      if (b >= THROW_FROM) {
        const thrown = throwAngle(b);
        out[0] = thrown;
        out[1] = thrown;
        out[2] = thrown;
        out[3] = thrown;
      } else {
        const back = d.angle + shiver;
        const fore = stroke * beat(at);
        const hind = stroke * beat(at - TAU * f.hindLag);
        out[0] = fore + (back - fore) * drawn + yaw;
        out[1] = fore + (back - fore) * drawn - yaw;
        out[2] = hind + (back - hind) * drawn + yaw;
        out[3] = hind + (back - hind) * drawn - yaw;
      }
      out[POSE.pitch] = f.pitch * beating * Math.sin(warped);
      /* Up on the downstroke (its lift), highest at the stroke's bottom;
         and risen as it gathers. */
      out[POSE.bob] = screen * (-f.bob * beating * Math.cos(warped) - d.rise * drawn);
      /* Lifted as it wakes; wholly by the throw, whatever the wake's pace
         (the shader throws from the whole lift). */
      out[POSE.lift] = f.lift * Math.max(lift, drawn);
      out[POSE.charge] = drawn;

      /* THE FLASH: a light gathering at the body as the wings draw back,
         and the clap's. Out once it is under a level of the screen's 255:
         its quad (wider than the mark) is not drawn at all. */
      const flash = FLIGHT.flash;
      const since = b - clapAt();
      const fading = since < 0 ? 1 : Math.exp(-since / flash.fade);
      const burst = since < 0 ? smoothstep(-flash.rise, 0, since) : fading;
      const light = flash.peak * Math.max(flash.gather * drawn * drawn * fading, burst);
      out[POSE.flash] = light < 0.002 ? 0 : light;
      out[POSE.flashRadius] = flash.from + (flash.to - flash.from) * (since > 0 ? 1 - Math.exp(-since / flash.grow) : 0);
    },
    get blast() {
      return blast;
    },
    get rate() {
      return blastRate;
    },
    get moving() {
      const stillBeating = stroke > 0.002 && blast < releaseAt(1) + FLIGHT.jitter;
      /* Following the scroll; or held mid-blast, the letters' dying light
         and the stars' twinkle on the clock. */
      const blasting = blast !== target || (blast > releaseAt(0) && blast < BLAST_END);
      return stillBeating || blasting || wanted !== gear || lift !== (gear > 0 ? 1 : 0);
    },
  };
  return flight;
}
