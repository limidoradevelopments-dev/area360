/**
 * ─── Stage · the camera ───
 *
 * One real pinhole camera, in metres, fitted to the reference frame. The
 * water's perspective, the reflections, the depth of fog in front of
 * everything and the parallax all come from this one camera, so they cannot
 * disagree with each other — which is most of what separates a photograph
 * from a collage.
 *
 * FITTED, NOT PICKED. Read as a camera, the user's frames (a sketch, then
 * their 1200×700 design) are:
 *
 *   a level camera at SHOULDER height, crouched: 1.23 m above the water and
 *   0.69 m above the stone's top, about 10 m from the stone, with a ~40°
 *   horizontal field of view (a 50 mm lens on full frame), its frame risen
 *   so the horizon sits 58.8% of the way down — where the design puts the
 *   photograph's horizon (scripts/hero-plates/backdrop.py FRAME_*).
 *
 * Checks: the stone's size and place against the frame match the design's
 * to a few pixels. Lower than a standing eye, the camera looks across the
 * water at the stone rather than down on it: the water lies flatter, the
 * fog above it takes the frame, and what stands on it rises against the
 * fog.
 *
 * THE RISING FRONT. The horizon is put below the middle by shifting the
 * frame, not by tilting the camera up: the lens stays level, as on a view
 * camera's rising front or a shift lens. Tilted, every trunk and the
 * stone's edges would lean in toward the top of the frame — the tell of a
 * camera pointed up at something.
 *
 * The FIELD OF VIEW IS VERTICAL, so the composition holds on every aspect:
 * the horizon and the stone are shares of the frame's HEIGHT,
 * and a wider screen simply sees more shore.
 *
 * THE STONE ON THE PAGE'S AXIS (2026-11-26, the user's frame: the
 * monolith "between the middle two columns"): the frame is SHIFTED across
 * so the stone's centre stands on the frame's middle, the line between the
 * grid's columns 6 and 7 — the same shift a phone's crop makes, on every
 * shape (it stood 0.098 m right of the lens's axis, ~23px at 1920).
 *
 * ON A PHONE, THE USER'S CROP (2026-10-22, their frame of this scene on a
 * phone: "for mobile use the exact same crop"). Upright, the fixed vertical
 * view crops in until the stone fills half the width and the shores are
 * gone but for a smudge of the far bank — which is their frame, a little
 * larger (`portrait.zoom`), the horizon a little lower and the stone in the
 * middle across: a SHIFT of the frame, not a turn, so it is the same view
 * cropped, every edge of the stone still upright. Until then the lens
 * widened below 22° across instead (the stone small in a tall frame of fog
 * and water); that showed water the design never framed — the stone's
 * whole reflection, the empty near water — and the user found it poorer.
 * Wholly from `portrait.to` down, none from square up (desktop, landscape
 * phones), eased between.
 *
 * NEVER PAST THE PHOTOGRAPH. The shores are one photograph, and it ends: a
 * frame wider than it covers (anything past ~16:9) would look beyond its
 * edge, and whatever filled that — a mirror of it, a stretch of it — reads
 * as the same trees twice. So on a wide frame the lens CLOSES IN until both
 * edges are inside it, the way a background covers its box: the design's
 * composition, a little less sky and water, the stone a little
 * larger (+13% at 2:1, +27% at 2.26:1). Past `maxCloseIn` (beyond ~2.3:1)
 * the stone would leave the frame; there the lens holds, and the
 * photograph's edges fade into the fog instead (shaders/backdrop.ts).
 */

import { approach } from "@/components/ui/easing";

import { DESCENT_FADE } from "../motion";
import { STONE } from "../stone/optics";
import { BACKDROP, DEPTH } from "./layers";
import { ARRIVAL, DESCENT, PARALLAX } from "./motion";

export const CAMERA = {
  eyeHeight: 1.23,
  /* The horizon's place in the frame, as a share of its height from the
   * top (the rising front). 0.5 is a centred lens. The design's. */
  horizon: 0.5876,
  /* Degrees, the frame's full height: the reference's 40° horizontal at
   * its aspect. The design's lens, which the photograph was registered to
   * (scripts/hero-plates/backdrop.py TAN_HALF_V): change `zoom`, not this. */
  verticalFov: 24.93,
  /* THE USER'S CROP (2026-10-17: "zoom or crop our existing frame and match
   * this one's tree placement"): their frame is the design's drawn 9.3%
   * larger about the lens's axis and the horizon — registered, an affine
   * fit of the left bank's and the stone's edges (correlation 0.959), its
   * centre within 2 px of the axis and the horizon. A longer lens from the
   * same place: the same perspective, every shape the same, only larger. On
   * every screen (a phone's crop is on top of it: `portrait`). */
  zoom: 1.093,
  /* THE PHONE CROP (above): from what shape (width ÷ height) it begins and
   * where it is whole, how much longer the lens is then, and where the
   * horizon sits (a share of the height from the top). Registered on the
   * user's frame (780×1602): the stone 393 px across, in the middle, its
   * top's front edge 1275 px down. */
  portrait: { from: 1, to: 0.8, zoom: 1.083, horizon: 0.5949 },
  /* ON A PHONE, NO TREES (2026-10-22, the user: "for mobile completely
   * remove the trees — we only need them on tablet sizes"): upright and
   * narrower than this (CSS px: the phone breakpoint, tokens.css), the
   * crop's smudge of the far bank gives way to the fog (treesShown). */
  bareBelow: 768,
  /* The point the camera orbits: over the stone's centre, a little above
   * its top. */
  pivot: [STONE.center[0], 1.1, DEPTH.subject] as const,
  /* What a frame's edge must keep clear of the photograph's: `turn`, the
   * most the camera turns (radians) — its walk round the stone (motion.ts
   * PARALLAX.sway 0.4 m over the stone's 10.3 m, 2.2° either way, the
   * drift's 2.5 cm 0.14° more) — and `fade` (tan), the width of the
   * photograph's edge's fade. A TURN, NOT A SHIFT: turned by θ a frame's
   * edge at angle α looks out at α + θ, which at the edge of a 16:9 frame
   * is 0.044 of a tan for 2.2°, not the 0.038 it is at the frame's middle
   * (focalPx, uniforms.ts setPlateUniforms). Since the lean turns about the
   * stone (2026-11-28) its turn is the lean over 10.3 m, not over a pivot
   * 25 m out: held at 0.014 of a tan, a 25 cm lean looked past the right
   * bank into the fog (the user: "the right side trees reach their limit,
   * so I can see the empty space"). Past `maxCloseIn` the fade widens by
   * `grow` × how far past the edge the frame looks, up to `widest`, so the
   * forest recedes into the fog the way a far bank does instead of ending
   * at a line. */
  edge: { turn: 0.045, fade: 0.01, grow: 0.8, widest: 0.15 },
  /* The most the lens closes in for a wide frame: at 1.29 the stone's
   * front corner meets the water 2% above the frame's bottom. Since the
   * shores were widened (2026-11-28, scripts/hero-plates/shores.mjs: 0.52
   * of a tan either side of the axis, where they reached 0.408) a 16:9
   * frame walks round the stone without closing in, and the user's 2.26:1
   * screen closes in 1.03 where it needed 1.27 for a lean of 12 cm. */
  maxCloseIn: 1.29,
} as const;

/* The golden ratio: the drift's second sine runs this much slower than its
   first, so the two never fall back into step. */
const GOLDEN = (1 + Math.sqrt(5)) / 2;

const tanHalf = (degrees: number) => Math.tan(((degrees / 2) * Math.PI) / 180);

/** How much of the phone crop a frame of this shape takes: none from
 *  square up, all of it from `portrait.to` down, smoothly between. */
function portraitShare(widthPx: number, heightPx: number): number {
  const P = CAMERA.portrait;
  const t = Math.min(1, Math.max(0, (P.from - widthPx / heightPx) / (P.from - P.to)));
  return t * t * (3 - 2 * t);
}

/** How far the stone's centre stands off the lens's axis, as tan: what the
 *  frame is shifted by to stand it on the frame's middle (frameCenter). */
const STONE_ACROSS = STONE.center[0] / STONE.center[1];

/** How far (tan, either side of the lens's axis) a frame at rest may reach:
 *  turned all the way, its edge still short of the photograph's fade. */
const CLEAR = Math.tan(Math.atan(BACKDROP.reach - CAMERA.edge.fade) - CAMERA.edge.turn);

/** Focal length in CSS px for a frame `widthPx × heightPx`. `clear`: how
 *  far a frame may reach (tan), the hero's photograph's by default (the
 *  404 keeps the one it was registered on: not-found/scene/frame.ts). */
export function focalPx(widthPx: number, heightPx: number, clear = CLEAR): number {
  let framed = ((0.5 * heightPx) / tanHalf(CAMERA.verticalFov)) * CAMERA.zoom;
  const share = portraitShare(widthPx, heightPx);
  if (share > 0) framed *= 1 + (CAMERA.portrait.zoom - 1) * share;
  /* Closed in until the frame's edges are inside the photograph — the far
     one shifted out by the stone's centring. */
  const inside = (0.5 * widthPx) / (clear - Math.abs(STONE_ACROSS));
  return Math.min(Math.max(framed, inside), framed * CAMERA.maxCloseIn);
}

/** Whether a frame of this size shows the photograph's trees: not on a
 *  phone held upright (CAMERA.bareBelow). */
export function treesShown(widthPx: number, heightPx: number): boolean {
  return !(widthPx < CAMERA.bareBelow && widthPx < heightPx);
}

/**
 * Where the lens's axis meets a frame `widthPx × heightPx` (uv, y up), its
 * lens at rest `focal` CSS px, into `out`: shifted across so the stone
 * stands on the frame's middle, at the rising front's horizon — on a phone
 * the user's crop's, a little lower.
 */
export function frameCenter(widthPx: number, heightPx: number, focal: number, out: [number, number]): [number, number] {
  const share = portraitShare(widthPx, heightPx);
  out[0] = 0.5 - (STONE_ACROSS * focal) / widthPx;
  out[1] = 1 - (CAMERA.horizon + (CAMERA.portrait.horizon - CAMERA.horizon) * share);
  return out;
}

/** Everything a pass needs to look through the camera this frame. */
export interface CameraFrame {
  /** Frame size, CSS px. */
  readonly view: readonly [number, number];
  /** Focal length, CSS px (the arrival's zoom in it). */
  readonly focal: number;
  /** The lens at rest, CSS px: the frame the simulated air lives in. */
  readonly restFocal: number;
  /** Where the lens's axis meets the frame (uv, y up): frameCenter. */
  readonly center: readonly [number, number];
  /** Where the camera is, metres. */
  readonly position: readonly [number, number, number];
  /** Camera → world, column-major. */
  readonly rotation: Float32Array;
  /** How far the photograph's eye stands from the camera's (metres): none
   *  while the lean is within what the photograph takes (motion.ts
   *  PARALLAX.plateMost). */
  readonly plateShift: readonly [number, number, number];
  /** How far the stone stands turned on its upright axis (radians: motion.ts
   *  TURN), following the lean; 0 where the rig turns nothing (the 404). */
  readonly turn: number;
}

/** A rig's pivot and how it moves (motion.ts TURN, PARALLAX.below): the
 *  404's rig takes none of it and leans about PARALLAX.orbit as it did. */
export interface RigOptions {
  /** Metres down the lens's axis to the point the lean turns about. */
  orbit?: number;
  /** The stone's own turn at the lean's full reach (radians). */
  turn?: number;
  /** Walk the lean on a circle round the pivot (a step to the side keeps
   *  its distance from the stone), not on a straight line across. */
  arc?: boolean;
  /** A lean down: this share of a lean up's height (unset: the same). */
  below?: number;
}

/** The uniform names every camera-reading program declares (CAMERA_GLSL). */
export const CAMERA_UNIFORMS = ["uView", "uFocal", "uRestFocal", "uCenter", "uCamPos", "uCamRot", "uEyeHeight", "uPlateShift"] as const;

export function setCameraUniforms(
  gl: WebGL2RenderingContext,
  uniforms: Record<string, WebGLUniformLocation | null>,
  frame: CameraFrame,
): void {
  gl.uniform2f(uniforms.uView, frame.view[0], frame.view[1]);
  gl.uniform1f(uniforms.uFocal, frame.focal);
  gl.uniform1f(uniforms.uRestFocal, frame.restFocal);
  /* The lens's axis on the frame, in uv (y up): risen by the front, and
     on a phone shifted by the crop. */
  gl.uniform2f(uniforms.uCenter, frame.center[0], frame.center[1]);
  gl.uniform3f(uniforms.uCamPos, frame.position[0], frame.position[1], frame.position[2]);
  gl.uniformMatrix3fv(uniforms.uCamRot, false, frame.rotation);
  gl.uniform1f(uniforms.uEyeHeight, CAMERA.eyeHeight);
  gl.uniform3f(uniforms.uPlateShift, frame.plateShift[0], frame.plateShift[1], frame.plateShift[2]);
}

export interface SwayParams {
  swayX: number;
  swayY: number;
  swayRate: number;
  /** How much of the lean is the user's damp rather than the spring, 0–1
   *  (motion.ts PARALLAX.follow). */
  followMix: number;
}

/**
 * The camera's lean, chasing a target set by the pointer: a critically
 * damped spring on a fixed 1/120s step, mixed with a straight damp toward
 * the same target (PARALLAX.follow), and every frame drawn between the
 * last two steps. Per-frame state lives here, outside React; the engine
 * reads `pose()` once a frame.
 */
export class CameraRig {
  private readonly orbit: number;
  private readonly turnMost: number;
  private readonly arc: boolean;
  private readonly below: number;

  constructor(options: RigOptions = {}) {
    this.orbit = options.orbit ?? PARALLAX.orbit;
    this.turnMost = options.turn ?? 0;
    this.arc = options.arc ?? false;
    this.below = options.below ?? 1;
  }

  /* The spring, and the damp beside it (PARALLAX.follow), as shares of the
     full lean. */
  private x = 0;
  private y = 0;
  private vx = 0;
  private vy = 0;
  private dx = 0;
  private dy = 0;
  /* Target, as shares of the full lean (−1…1). */
  private tx = 0;
  private ty = 0;
  private accumulator = 0;
  /* The lean (the two mixed) now and one step back, and how far this frame
     stands into the next step (0–1): the frame is drawn between the two. */
  private leanX = 0;
  private leanY = 0;
  private lastX = 0;
  private lastY = 0;
  private between = 0;
  /* Seconds since the arrival began (motion.ts ARRIVAL); infinite: in
     place. */
  private age = Infinity;
  /* The scroll's way through the hero, 0–1 (motion.ts DESCENT): where the
     page is, and where the camera has followed it to. */
  private descentTarget = 0;
  private descent = 0;
  /* THE CAMERA BREATHES (motion.ts PARALLAX.drift): on or off, and its
     clock (s), which runs whether the lean rests or not. */
  private drifting = false;
  private clock = 0;
  private readonly rotation = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
  private readonly shift: [number, number, number] = [0, 0, 0];
  private readonly center: [number, number] = [0.5, 1 - CAMERA.horizon];

  /** Start from the arrival's opening shot, to settle into place. */
  arrive(): void {
    this.age = 0;
  }

  /** In place at once (reduced motion). */
  settle(): void {
    this.age = Infinity;
  }

  /** Still settling into place. */
  get arriving(): boolean {
    return this.age < Math.max(ARRIVAL.seconds, ARRIVAL.zoom.seconds);
  }

  /** How far the page has scrolled through the hero, 0–1: the camera
   *  follows it down (motion.ts DESCENT, `update`). */
  descend(progress: number): void {
    this.descentTarget = Math.max(0, Math.min(1, progress));
  }

  /** Where the scroll is, at once: the camera comes back from the dark
   *  (the engine parked) where it should be, never gliding there in sight. */
  settleDescent(): void {
    this.descent = this.descentTarget;
  }

  /** On its way down, or following the scroll back up: not the resting
   *  frame, and not one to judge the frame rate by. */
  get descending(): boolean {
    return this.descent > 0 || this.descentTarget > 0;
  }

  /** Lean toward a point of the frame: −1…1 across, −1…1 up. */
  lean(nx: number, ny: number): void {
    const clamp = (v: number) => Math.max(-1, Math.min(1, v));
    this.tx = clamp(nx) * PARALLAX.lean;
    this.ty = clamp(ny) * PARALLAX.lean;
  }

  /** The idle drift of a held camera (motion.ts PARALLAX.drift): the hero
   *  turns it on, and off under reduced motion; the 404 never does. */
  drift(on: boolean): void {
    this.drifting = on;
  }

  /** Straighten up (the pointer left, or reduced motion). */
  centre(): void {
    this.tx = 0;
    this.ty = 0;
  }

  /** At rest and asked to stay there: nothing to integrate. */
  get resting(): boolean {
    const e = PARALLAX.restEpsilon;
    return (
      Math.abs(this.x - this.tx) < e && Math.abs(this.y - this.ty) < e &&
      Math.abs(this.dx - this.tx) < e && Math.abs(this.dy - this.ty) < e &&
      Math.abs(this.vx) < e && Math.abs(this.vy) < e
    );
  }

  /** Advances the arrival and the lean by `dt` seconds: the spring at
   *  `frequency` rad/s, `mix` of it the damp (PARALLAX.follow). */
  update(dt: number, frequency: number = PARALLAX.frequency, mix: number = PARALLAX.follow.mix, rate: number = PARALLAX.follow.rate): void {
    /* The arrival runs on wall time, the frame capped as the spring's is:
       a stalled frame holds it rather than jumping it. */
    if (this.age < Infinity) this.age += Math.min(dt, PARALLAX.maxFrame);
    if (this.drifting) this.clock += Math.min(dt, PARALLAX.maxFrame);
    /* The descent follows the scroll (motion.ts DESCENT.follow): exact at
       any frame length, so it glides at whatever rate the frames come.
       Within a hair of it, there. */
    this.descent = approach(this.descent, this.descentTarget, DESCENT.follow, Math.min(dt, PARALLAX.maxFrame));
    if (Math.abs(this.descent - this.descentTarget) < 1e-5) this.descent = this.descentTarget;
    if (this.resting) {
      this.accumulator = 0;
      this.lastX = this.leanX;
      this.lastY = this.leanY;
      this.between = 0;
      return;
    }
    const h = PARALLAX.step;
    this.accumulator += Math.min(dt, PARALLAX.maxFrame);
    const w = frequency;
    const c = 2 * PARALLAX.damping * w;
    while (this.accumulator >= h) {
      this.accumulator -= h;
      this.lastX = this.leanX;
      this.lastY = this.leanY;
      /* Semi-implicit Euler: velocity first, then position with the new
         velocity. Stable here by a wide margin (ω·h ≈ 0.04). */
      this.vx += (w * w * (this.tx - this.x) - c * this.vx) * h;
      this.vy += (w * w * (this.ty - this.y) - c * this.vy) * h;
      this.x += this.vx * h;
      this.y += this.vy * h;
      /* The damp beside it, exact over the step. */
      this.dx = approach(this.dx, this.tx, rate, h);
      this.dy = approach(this.dy, this.ty, rate, h);
      this.leanX = this.x + (this.dx - this.x) * mix;
      this.leanY = this.y + (this.dy - this.y) * mix;
    }
    /* BETWEEN STEPS (motion.ts PARALLAX.step): what is left over is how far
       this frame stands into the next step, and it is drawn there. */
    this.between = this.accumulator / h;
  }

  /**
   * The camera for this frame.
   *
   * THE LEAN turns it about the orbit point (motion.ts PARALLAX.orbit), out
   * in the lake beyond the stone: the stone moves a little with the visitor
   * and the shores a little against them — an object in a space, not a
   * picture panned behind a fixed cut-out.
   *
   * THE ARRIVAL (motion.ts ARRIVAL) lifts and draws it back, turned so the
   * stone keeps its place; and opens on a longer lens tilted down onto the
   * stone (its `zoom`), easing out to the resting lens. A tilt, not a shift
   * of the frame: the lens's axis meets the frame at the horizon (the risen
   * front), and zoomed about that the stone fell out of the bottom.
   *
   * THE DESCENT (motion.ts DESCENT), as the page scrolls past the hero: a
   * crane down toward the water with the lens closing a little, turned
   * all the while so the flowers on the stone stand exactly where they
   * would without it — the stone the still point — the photograph seen
   * from where its eye stood (`plateShift`).
   */
  pose(view: readonly [number, number], sway: SwayParams): CameraFrame {
    const A = ARRIVAL;
    const Z = A.zoom;
    const crane = (1 - Math.min(this.age / A.seconds, 1)) ** A.power;
    const t = Math.min(this.age / Z.seconds, 1);
    /* In and out (smootherstep): held a moment while the frame is still
       dark, out through the middle, landing without a jolt. */
    const close = 1 - t * t * t * (t * (t * 6 - 15) + 10);
    /* The lean between its last two steps (update). */
    /* Up, the whole height; down, `below` of it (RigOptions.below). */
    const height = (share: number) => share * sway.swayY * (share < 0 ? this.below : 1);
    let lx = (this.lastX + (this.leanX - this.lastX) * this.between) * sway.swayX;
    let ly = height(this.lastY + (this.leanY - this.lastY) * this.between);
    if (this.drifting) {
      /* Two sines a golden ratio apart each way, phases a fixed stride
         apart: a held camera's wander, never a loop. */
      const D = PARALLAX.drift;
      const w = (2 * Math.PI) / D.period;
      const t = this.clock;
      const across = D.across * (0.62 * Math.sin(w * t + 1.3) + 0.38 * Math.sin((w / GOLDEN) * t + 4.1));
      const upward = D.up * (0.6 * Math.sin((w / Math.SQRT2) * t + 2.2) + 0.4 * Math.sin((w / (GOLDEN * Math.SQRT2)) * t + 0.7));
      lx += across;
      ly += upward;
    }
    const up = crane * A.up;
    const dz = -crane * A.back;
    /* The descent: in step with the scroll it has followed, all of it done
       as the scene's light is gone (hero/motion.ts DESCENT_FADE.to). */
    const down = Math.min(1, this.descent / DESCENT_FADE.to);
    const sink = DESCENT.down * down;
    const [px, py, pz] = CAMERA.pivot;
    const oz = this.orbit;
    const eye = CAMERA.eyeHeight;
    /* ON A CIRCLE ROUND THE PIVOT (RigOptions.arc): a step to the side
       comes a little toward the stone, keeping its distance (1–2 cm at
       0.4 m across a 10.3 m radius). */
    const radius = Math.hypot(px, oz);
    const onArc = (x: number) => (this.arc ? oz - Math.sqrt(Math.max(0, radius * radius - (px - x) * (px - x))) : 0);
    /* Where the camera would stand without the descent, and where it does. */
    const standY = eye + ly + up;
    const camY = standY - sink;
    let yaw = Math.atan2(px - lx, oz - dz - onArc(lx)) - Math.atan2(px, oz);
    let pitch =
      Math.atan2(py - (eye + ly), oz) - Math.atan2(py - eye, oz) +
      Math.atan2(py - (eye + up), pz - dz) - Math.atan2(py - eye, pz);
    const rest = focalPx(view[0], view[1]);
    const standFocal = rest * (1 + (Z.from - 1) * close);
    const focal = standFocal * (1 + DESCENT.push * down);
    /* Where the lens's axis meets the frame: the horizon's share from the
       top. */
    const horizon = 1 - frameCenter(view[0], view[1], rest, this.center)[1];
    /* The framing point: the flowers on the stone's top. */
    const [fx, fy, fz] = A.frameOn;
    const reach = Math.hypot(fx - lx, fz - dz);
    if (close > 0) {
      /* Placed at `frame` of the height from the top, eased back to where
         the lens puts it as it widens. */
      const elevation = Math.atan2(fy - standY, reach);
      const below = pitch - elevation;
      const natural = horizon + (Math.tan(below) * standFocal) / view[1];
      const wanted = natural + (Z.frame - natural) * close;
      pitch -= below - Math.atan(((wanted - horizon) * view[1]) / standFocal);
    }
    if (sink > 0) {
      /* THE STONE HELD: the camera sunk and the lens longer, turned so the
         flowers stand where they stood — the same distance off the lens's
         axis on the screen (its tangent × the focal length), up and across. */
      const below = pitch - Math.atan2(fy - standY, reach);
      pitch = Math.atan2(fy - camY, reach) + Math.atan((Math.tan(below) * standFocal) / focal);
      const bearing = Math.atan2(fx - lx, fz - dz);
      yaw = bearing - Math.atan((Math.tan(bearing - yaw) * standFocal) / focal);
    }
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    /* Columns: the camera's right, up and forward in the world. Pitch
       about the camera's right, then yaw about the world's up. */
    const r = this.rotation;
    r[0] = cy;
    r[1] = 0;
    r[2] = -sy;
    r[3] = -sp * sy;
    r[4] = cp;
    r[5] = -sp * cy;
    r[6] = cp * sy;
    r[7] = sp;
    r[8] = cp * cy;
    /* The photograph's eye: the lean past what it takes, and all of the
       descent's sink, stay with the camera, not with the photograph
       (motion.ts PARALLAX.plateMost, DESCENT). */
    const [mx, my] = PARALLAX.plateMost;
    this.shift[0] = lx - Math.max(-mx, Math.min(mx, lx));
    this.shift[1] = ly - Math.max(-my, Math.min(my, ly)) - sink;
    return {
      view,
      focal,
      restFocal: rest,
      center: this.center,
      position: [lx, camY, dz + onArc(lx)],
      rotation: r,
      plateShift: this.shift,
      /* The stone turns with the lean's whole sideways reach, its drift
         with it: one movement (motion.ts TURN). */
      turn: sway.swayX > 0 ? this.turnMost * (lx / sway.swayX) : 0,
    };
  }
}
