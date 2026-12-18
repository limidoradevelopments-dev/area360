/**
 * ─── frameBreakClock ───
 *
 * THE RHYTHM of a frame break (ui/motion.ts FRAME_BREAK): a pure clock, told
 * the seconds that passed and whether the hand is there, it says how far
 * each stratum of the frame and of the word is thrown, which other pieces
 * of the frame are broken round it, and the echo. One clock, so every break
 * on the site keeps one rhythm (ui/frameBreakDrive.ts). Nothing drawn here.
 */
import { cubicBezier } from "./easing";
import { handSpeed } from "./handSpeed";
import { FRAME_BREAK } from "./motion";

const GOLDEN = 0.6180339887498949;
const frac = (x: number) => x - Math.floor(x);
/** The `k`th golden draw for deal `n`, in [0, 1): a fixed stride, never
 *  Math.random (AGENTS.md: ambient loops). */
const draw = (n: number, k: number) => frac((n + 1) * GOLDEN + k * GOLDEN * GOLDEN);
const between = ([least, most]: readonly [number, number], t: number) => least + (most - least) * t;
const glide = cubicBezier(...FRAME_BREAK.glide);
const settle = cubicBezier(...FRAME_BREAK.home.ease);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** The hover's first burst's strength by how fast the hand came (ui/
 *  handSpeed: its reader must be watching it, or the hand reads as still). */
export const handArrival = () => {
  const a = FRAME_BREAK.arrival;
  return a.least + (1 - a.least) * clamp01(handSpeed() / a.fast);
};

/** The numbers a shard is dealt as (FrameBreakClock.shards), in order: the
 *  way out to it from the word (across and down, shares of its ring), its
 *  ring's reach past the word's box (across and down), its width and
 *  height, its throw (across and down) — print units — and its light. */
export const SHARD_NUMBERS = 9;

/** The most shards a pulse deals. */
export const SHARDS_MOST = Math.max(...FRAME_BREAK.shards.rings.map((ring) => ring.count));

/** How a break beats (ui/FrameBreak's size; the works' pictures'). */
export interface FrameBreakBeat {
  /** Again while the hand stays (the default, the contact's way); off, ONE
   *  BREAK A HOVER (2026-11-29, the user, of the services' names: "only
   *  doing the frame breaking thing at its first hover, so not repeatedly")
   *  — the hover's first burst, then whole until the hand has left; back
   *  again, it breaks once more. */
  repeat?: boolean;
  /** The hover's first burst's strength, asked as it begins: by the hand's
   *  speed (FRAME_BREAK.arrival). */
  arrival?: () => number;
  /** One cut through the word's centre (a small word) or three (a large
   *  word, a picture: the default): FRAME_BREAK.shear, .letters. */
  cuts?: 1 | 3;
}

/**
 * A BURST: a few pulses, each 1/16 s, each dealing the break anew — the
 * strata thrown to another place, weaker than the last, other pieces of the
 * frame further out — then home, in one short move. The hover's first is
 * the whole of it, as strong as the hand came fast; while the hand rests,
 * aftershocks.
 */
export class FrameBreakClock {
  /** Each stratum of the frame: its throw and softness (σ across), print
   *  units. With one cut the middle is the empty stratum: 0. */
  readonly shift = new Float32Array(3);
  readonly soft = new Float32Array(3);
  /** Each stratum of the word: its throw, ems of the word. */
  readonly letters = new Float32Array(3);
  /** Each stratum's ends drawn in, shares of the frame's width: left,
   *  right, a stratum at a time (fixed for a pulse). */
  readonly span = new Float32Array(6);
  /** The other pieces of the frame broken now (SHARD_NUMBERS each). */
  readonly shards = new Float32Array(SHARDS_MOST * SHARD_NUMBERS);
  shardCount = 0;
  /** The echo's drift, a share of its reach (FRAME_BREAK.echo), and its
   *  light (0–1). */
  echoWay = 0;
  echoLight = 0;
  /** Breaking now: anything to draw. */
  live = false;
  /** Dealt anew on the last update: its spans and shards changed. */
  dealt = false;
  /** Which pulse of the burst was dealt last, from 0. */
  pulse = 0;

  private burst = -1;
  /* Pulses dealt since the start: every golden draw's stride. */
  private deals = 0;
  /* Shards dealt since the start: their ways out, round the circle. */
  private thrown = 0;
  /* 0 whole (no hand), 1 in a burst, 2 resting between bursts, 3 spent: one
     break given, whole until the hand leaves (`repeat` off). */
  private phase = 0;
  private t = 0;
  private rest = 0;
  /* This burst's pulses, its strength, the way it throws first. */
  private pulses = 0;
  private strength = 0;
  private way = 1;
  /* Where each stratum comes from and goes to this pulse: the frame's, then
     the word's. */
  private readonly from = new Float32Array(6);
  private readonly to = new Float32Array(6);
  private readonly repeat: boolean;
  private readonly arrival: () => number;
  private readonly shear: readonly number[];
  private readonly ems: readonly number[];

  constructor({ repeat = true, arrival = handArrival, cuts = 3 }: FrameBreakBeat = {}) {
    this.repeat = repeat;
    this.arrival = arrival;
    const size = cuts === 1 ? "one" : "three";
    this.shear = FRAME_BREAK.shear[size];
    this.ems = FRAME_BREAK.letters[size];
  }

  update(seconds: number, hovering: boolean): void {
    this.dealt = false;
    const m = FRAME_BREAK;
    if (this.phase === 3) {
      if (!hovering) this.phase = 0;
      return this.whole();
    }
    if (this.phase === 0) {
      if (!hovering) return this.whole();
      this.begin(true);
    } else this.t += seconds;

    if (this.phase === 2) {
      if (!hovering) return this.idle();
      if (this.t < this.rest) return this.whole();
      this.begin(false);
    }

    /* IN A BURST. A hand that leaves lets it finish: it is over in a third
       of a second, and a flick across the word is answered whole. */
    const home = this.pulses * m.pulse;
    const length = home + m.home.seconds;
    if (this.t >= length) {
      if (!hovering) return this.idle();
      this.t = 0;
      this.phase = this.repeat ? 2 : 3;
      this.rest = between(m.rest, draw(this.burst, 7));
      return this.whole();
    }
    if (this.t < home) {
      /* Each pulse to its own place on the hand's answer: most of the way in
         a frame, landed before the next. */
      const pulse = Math.floor(this.t / m.pulse);
      if (pulse !== this.pulse) this.deal(pulse);
      this.place(glide(this.t / m.pulse - pulse));
    } else {
      /* Home from the last, in one move, and only the word's own frame: the
         pieces round it are whole on the tick. */
      if (this.pulse !== this.pulses) {
        this.pulse = this.pulses;
        this.hold();
        this.to.fill(0);
        this.shardCount = 0;
      }
      this.place(settle((this.t - home) / m.home.seconds));
    }
    /* The echo breathes up and thins over the burst, drifting. */
    const way = this.t / length;
    const e = m.echo;
    this.echoLight = e.peak * (way < e.peakAt ? way / e.peakAt : 1 - (way - e.peakAt) / (1 - e.peakAt));
    this.echoWay = 1 + (e.turn - 1) * settle(way);
    this.live = true;
  }

  /* The strata, `u` of the way from where they were to where they go. */
  private place(u: number): void {
    const { from, to } = this;
    for (let i = 0; i < 3; i += 1) {
      this.shift[i] = from[i] + (to[i] - from[i]) * u;
      this.soft[i] = Math.abs(this.shift[i]) * FRAME_BREAK.soft;
      this.letters[i] = from[3 + i] + (to[3 + i] - from[3 + i]) * u;
    }
  }

  /* From where they stand now. */
  private hold(): void {
    this.from.set(this.shift, 0);
    this.from.set(this.letters, 3);
  }

  private begin(first: boolean): void {
    const m = FRAME_BREAK;
    this.burst += 1;
    this.phase = 1;
    this.t = 0;
    this.pulses = first ? m.pulses.first : m.pulses.after;
    this.strength = first ? this.arrival() : between(m.strength, draw(this.burst, 1));
    this.way = !first && draw(this.burst, 0) < m.flip ? -1 : 1;
    this.deal(0);
  }

  /* A pulse: every stratum thrown the other way to the last, weaker; the
     next ring of the frame's pieces. */
  private deal(pulse: number): void {
    const m = FRAME_BREAK;
    const n = this.deals;
    this.deals += 1;
    this.pulse = pulse;
    this.dealt = true;
    this.hold();
    const strength = this.strength * m.fall ** pulse * (pulse % 2 ? -this.way : this.way);
    for (let i = 0; i < 3; i += 1) {
      const own = strength * (0.8 + 0.4 * draw(n, 2 + i));
      this.to[i] = this.shear[i] * own;
      this.to[3 + i] = this.ems[i] * own;
      /* Both ends alike: each stratum centred on the word (FRAME_BREAK.span). */
      this.span[2 * i] = m.span * draw(n, 5 + i);
      this.span[2 * i + 1] = this.span[2 * i];
    }
    this.scatter(pulse);
  }

  /* THE FRAME'S OTHER PIECES, this pulse's ring: golden angles round the
     word, each piece blown the way it lies from it. */
  private scatter(pulse: number): void {
    const s = FRAME_BREAK.shards;
    const ring = s.rings[Math.min(pulse, s.rings.length - 1)];
    this.shardCount = ring.count;
    for (let j = 0; j < ring.count; j += 1) {
      const n = this.thrown;
      this.thrown += 1;
      const turn = (frac(n * GOLDEN) + s.turn) * 2 * Math.PI;
      const across = Math.cos(turn);
      const down = Math.sin(turn);
      const o = j * SHARD_NUMBERS;
      const out = 0.85 + 0.3 * draw(n, 1);
      this.shards[o] = across;
      this.shards[o + 1] = down;
      this.shards[o + 2] = ring.x * out;
      this.shards[o + 3] = ring.y * out;
      this.shards[o + 4] = between(s.width, draw(n, 2));
      this.shards[o + 5] = between(s.height, draw(n, 3) ** 2) * ring.thick;
      this.shards[o + 6] = between(s.throwX, draw(n, 4)) * (across < 0 ? -1 : 1) * this.strength;
      this.shards[o + 7] = s.throwY * down * this.strength;
      this.shards[o + 8] = 1 + s.light * (2 * draw(n, 5) - 1) * this.strength;
    }
  }

  private whole(): void {
    this.live = false;
    this.shift.fill(0);
    this.soft.fill(0);
    this.letters.fill(0);
    this.shardCount = 0;
    this.echoLight = 0;
  }

  private idle(): void {
    this.phase = 0;
    this.t = 0;
    this.whole();
  }
}
