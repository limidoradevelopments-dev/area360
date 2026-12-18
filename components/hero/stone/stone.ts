/**
 * ─── Stone · its passes ───
 *
 * The stone is traced by two small programs of its own (shaders/slots.ts),
 * before the scene pass, which reads what they drew:
 *
 *   SEEN    the stone as the camera sees it: ten slots — the five rays'
 *           normals first, in a target of their own, then the light of the
 *           pixel's centre and its four edge rays (the edge rays only where
 *           the normals disagree) — over a rect round where the stone
 *           stands above the water
 *   MIRROR  the stone as the lake mirrors it: the lake's surface there,
 *           once a pixel, then four slots — the reflection's cone of rays,
 *           traced only where it falls — over a rect of the near water,
 *           round where the
 *           stone's reflection can fall
 *
 * Each rect follows the camera every frame (its lean moves the stone a few
 * pixels); its targets grow when the rect does, and are kept otherwise. A
 * pixel outside its rect is one the stone cannot reach, and the scene reads
 * no hit there — so the rects are drawn generously, never tight.
 */

import { CAMERA_UNIFORMS, setCameraUniforms, type CameraFrame } from "../stage/camera";
import { bindTexture, createProgram, createTarget, deleteTarget, discardBound, exactTargetFormat, type Program, type Target } from "../stage/gl";
import { DEPTH } from "../stage/layers";
import {
  FOG_UNIFORMS,
  STONE_UNIFORMS,
  UNITS,
  WATER_UNIFORMS,
  setFogUniforms,
  setStoneUniforms,
  setWaterUniforms,
  type SetFrame,
  type Uniforms,
} from "../stage/uniforms";
import { STONE } from "./optics";
import { turnXZ } from "./turn";
import { MIRROR_SURFACE_FRAG, STONE_MIRROR_FRAG, STONE_VIEW_FRAG } from "./shaders/slots";

/** The uniforms the scene pass declares to read the slots (SLOTS_GLSL). */
export const SLOT_UNIFORMS = [
  "uStoneSeen", "uStoneNormals", "uStoneMirror", "uStoneSeenRect", "uStoneSeenStep", "uStoneMirrorRect", "uStoneMirrorStep",
  "uStoneSupersample",
] as const;

/**
 * HOW FAR ROUND THE STONE ITS RECTS REACH (px of the scene's target).
 *
 * SEEN: the stone's own outline, and the reach of its edge rays — a pixel
 * past the outline at most (shaders/slots.ts: they fall within ±0.375 of a
 * pixel's steps); four, to spare.
 *
 * MIRROR: the stone's reflection is pushed sideways by the water's tilt
 * across, times `WATER.waver`, times the sine of the grazing angle: from
 * the near water, a few tenths of a metre at the stone, about half its
 * width. `mirrorReach` is the share of its reflection's width added either
 * side, PER UNIT OF WAVER — at the designed 4, its whole width either side,
 * twice what the lake reaches — and grows with the waver slider. Up and
 * down it spans all the water nearer than the stone's far corner, down to
 * the frame's foot: there a reflection can be stretched as far as the
 * ripples smear it.
 */
const BOUNDS = {
  seenPx: 4,
  mirrorReach: 0.25,
  mirrorPx: 8,
} as const;

/* The plan's four corners on the water (x, z): a diamond (optics.ts). */
const PLAN_CORNERS = [
  [STONE.center[0] - STONE.plan.across, STONE.center[1]],
  [STONE.center[0] + STONE.plan.across, STONE.center[1]],
  [STONE.center[0], STONE.center[1] - STONE.plan.along],
  [STONE.center[0], STONE.center[1] + STONE.plan.along],
] as const;

/* Water nearer than this (m) can see the stone (shaders/surface.ts
   beforeStone). */
const BEFORE_STONE = Math.max(DEPTH.subject, STONE.center[1] + STONE.plan.along);

type Box = [number, number, number, number];

interface Slots {
  readonly program: Program;
  readonly count: number;
  target: Target | null;
  /** One slot's rect in the scene's target: corner and size (px). Only
   *  this is drawn, and read: the target may be larger (place). */
  readonly rect: [number, number, number, number];
  /** From one slot to the next in the target (px). */
  readonly step: [number, number];
}

export class StonePass {
  private readonly gl: WebGL2RenderingContext;
  private readonly vao: WebGLVertexArrayObject;
  private readonly seen: Slots;
  /* The same five rays' normals (slots 5–9 of STONE_VIEW_FRAG), at the
     same places in a target of their own: drawn first, they tell the edge
     rays' light where it is read (shaders/slots.ts). */
  private seenNormals: Target | null = null;
  private readonly mirror: Slots;
  /* The lake's surface under the mirror's rect, once a pixel, which its
     four slots read (shaders/slots.ts MIRROR_SURFACE_FRAG): one slot's
     size, integers. */
  private readonly surfaceProgram: Program;
  private surface: Target | null = null;
  private readonly box: Box = [0, 0, 0, 0];
  /**
   * EVERY RAY SHADED, on the High tier (the engine sets it each frame from
   * its tier: stage/optics.ts RENDER). At one ray a pixel the stone's grain
   * is faded wherever it falls under the pixel, so on a 1× screen its faces
   * read smooth and smudged, its lichen soft blotches, and its top — seen at
   * ~4°, many times foreshortened — streaked: a low-resolution texture
   * (2026-11-26, the user: the monolith's quality "not good, even on high
   * quality"). Supersampled, the pixel's five rays (its centre and a rotated
   * grid) are all shaded and averaged, and the grain is filtered to half the
   * pixel, so twice the detail is kept, resolved rather than faded. A size of
   * work, never a program: Medium and Low shade the centre alone, as before.
   */
  supersample = false;

  constructor(gl: WebGL2RenderingContext, vao: WebGLVertexArrayObject) {
    this.gl = gl;
    this.vao = vao;
    const names = [...CAMERA_UNIFORMS, ...FOG_UNIFORMS, ...STONE_UNIFORMS, ...WATER_UNIFORMS, "uSlot"];
    const slots = (fragment: string, count: number, extra: readonly string[] = []): Slots => ({
      program: createProgram(gl, fragment, [...names, ...extra]),
      count,
      target: null,
      rect: [0, 0, 0, 0],
      step: [0, 0],
    });
    /* SEEN: five rays' light; their normals, in seenNormals. */
    this.seen = slots(STONE_VIEW_FRAG, 5, ["uStoneNormals", "uSlotStep", "uSlotOrigin", "uStoneSupersample"]);
    this.mirror = slots(STONE_MIRROR_FRAG, 4, ["uMirrorSurface", "uSlotOrigin"]);
    this.surfaceProgram = createProgram(gl, MIRROR_SURFACE_FRAG, [...CAMERA_UNIFORMS, ...STONE_UNIFORMS, ...WATER_UNIFORMS]);
  }

  /** The scene's target was rebuilt: the slots are placed afresh. */
  resize(): void {
    for (const slots of [this.seen, this.mirror]) {
      deleteTarget(this.gl, slots.target);
      slots.target = null;
    }
    deleteTarget(this.gl, this.seenNormals);
    this.seenNormals = null;
    deleteTarget(this.gl, this.surface);
    this.surface = null;
  }

  /**
   * THE ARRIVAL IS OVER: the targets grew for its opening shot, the stone
   * close and its rects large, and grow-only they kept that size for the
   * whole visit — on a phone held upright, 60 MB for the stone seen where
   * it needs 22 at rest (2026-10-22). Let go now; drawn next, they are
   * made again round the rects the resting stone needs. Nothing drawn
   * changes: only what lies outside the rects, which nothing reads.
   */
  refit(): void {
    this.resize();
  }

  /** Places both rects for this frame's camera and draws their slots. */
  render(f: SetFrame): void {
    this.place(this.seen, seenBounds(this.box, f), f);
    this.draw(this.seen, f);
    this.place(this.mirror, mirrorBounds(this.box, f), f);
    this.drawSurface(f);
    this.draw(this.mirror, f);
  }

  /**
   * Where the stone and its reflection can show this frame, as shares of
   * the frame (x0, y0, x1, y1, y up): both rects together, generous as
   * they are drawn. The film pass lays the air over the stone only inside
   * it (stage/shaders/post.ts stoneShown): nothing else of the frame asks.
   */
  extent(width: number, height: number, out: Float32Array): Float32Array {
    /* Empty (x0 > x1) until a rect is laid in; nothing allocated. */
    out[0] = out[1] = 1;
    out[2] = out[3] = 0;
    for (let i = 0; i < 2; i += 1) {
      const rect = i === 0 ? this.seen.rect : this.mirror.rect;
      if (rect[2] === 0 || rect[3] === 0) continue;
      out[0] = Math.min(out[0], rect[0] / width);
      out[1] = Math.min(out[1], rect[1] / height);
      out[2] = Math.max(out[2], (rect[0] + rect[2]) / width);
      out[3] = Math.max(out[3], (rect[1] + rect[3]) / height);
    }
    return out;
  }

  /** Hands the scene pass the slots (texture units from UNITS.stone). */
  bindScene(u: Uniforms): void {
    const gl = this.gl;
    const { seen, mirror } = this;
    if (seen.target) bindTexture(gl, u.uStoneSeen, UNITS.stone, seen.target.tex);
    if (this.seenNormals) bindTexture(gl, u.uStoneNormals, UNITS.stoneNormals, this.seenNormals.tex);
    if (mirror.target) bindTexture(gl, u.uStoneMirror, UNITS.stone + 1, mirror.target.tex);
    gl.uniform4f(u.uStoneSeenRect, ...seen.rect);
    gl.uniform2f(u.uStoneSeenStep, ...seen.step);
    gl.uniform4f(u.uStoneMirrorRect, ...mirror.rect);
    gl.uniform2f(u.uStoneMirrorStep, ...mirror.step);
    gl.uniform1f(u.uStoneSupersample, this.supersample ? 1 : 0);
  }

  dispose(): void {
    this.resize();
    this.gl.deleteProgram(this.seen.program.handle);
    this.gl.deleteProgram(this.mirror.program.handle);
    this.gl.deleteProgram(this.surfaceProgram.handle);
  }

  /**
   * Fits the slots' rect round `box` (px of the scene's target, clipped to
   * it). The corner snaps to even pixels, so the slots' 2×2 quads are the
   * scene's (stage/shaders/pixel.ts). The targets grow with headroom when
   * the rect outgrows them, and are kept otherwise. ONLY THE RECT IS
   * DRAWN, and read (the scene finds no stone past it): drawn to the
   * targets' size, a slot also worked out the headroom, up to a third more
   * than the stone can reach.
   */
  private place(slots: Slots, box: Box, f: SetFrame): void {
    const even = (v: number) => 2 * Math.floor(v / 2);
    const x0 = even(Math.max(0, box[0]));
    const y0 = even(Math.max(0, box[1]));
    const w = Math.max(0, even(Math.min(f.width, box[2]) - x0 + 1.999));
    const h = Math.max(0, even(Math.min(f.height, box[3]) - y0 + 1.999));
    const rect = slots.rect;
    /* Off the frame (or not a number): nothing to draw, nothing to read. */
    if (!(w > 0 && h > 0)) {
      rect.fill(0);
      return;
    }
    let size = this.slotSize(slots);
    if (w > size[0] || h > size[1]) {
      size = [even(w * 1.15 + 1.999), even(h * 1.15 + 1.999)];
      if (!this.allocate(slots, size[0], size[1])) {
        rect.fill(0);
        return;
      }
    }
    rect[0] = x0;
    rect[1] = y0;
    rect[2] = w;
    rect[3] = h;
  }

  /** One slot's size in the current targets (0 × 0 if none). */
  private slotSize(slots: Slots): [number, number] {
    const t = slots.target;
    if (!t) return [0, 0];
    return slots.step[0] > 0 ? [slots.step[0], t.height] : [t.width, slots.step[1]];
  }

  /**
   * The slots stacked along whichever axis makes the shorter stack: a wide
   * rect one above another, a tall one (a phone's near water) side by side —
   * so neither side outgrows the GPU's largest texture.
   */
  private allocate(slots: Slots, w: number, h: number): boolean {
    const gl = this.gl;
    deleteTarget(gl, slots.target);
    slots.target = null;
    const across = h > w;
    const width = across ? w * slots.count : w;
    const height = across ? h : h * slots.count;
    if (Math.max(width, height) > (gl.getParameter(gl.MAX_TEXTURE_SIZE) as number)) return false;
    slots.target = createTarget(gl, width, height, exactTargetFormat(gl), gl.NEAREST);
    slots.step[0] = across ? w : 0;
    slots.step[1] = across ? 0 : h;
    if (slots === this.mirror) {
      deleteTarget(gl, this.surface);
      this.surface = createTarget(gl, w, h, gl.RGBA32UI, gl.NEAREST);
    }
    if (slots === this.seen) {
      deleteTarget(gl, this.seenNormals);
      this.seenNormals = createTarget(gl, width, height, exactTargetFormat(gl), gl.NEAREST);
    }
    return true;
  }

  /** The lake's surface under the mirror's rect, once a pixel (its four
   *  slots read it): the scene's own pixels, as a slot's are (draw). */
  private drawSurface(f: SetFrame): void {
    const target = this.surface;
    const rect = this.mirror.rect;
    if (!target || rect[2] === 0) return;
    const gl = this.gl;
    const u = this.surfaceProgram.uniforms;
    gl.bindVertexArray(this.vao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
    /* Read only inside the rect, which is drawn whole. */
    discardBound(gl, true);
    gl.useProgram(this.surfaceProgram.handle);
    setCameraUniforms(gl, u, f.camera);
    setStoneUniforms(gl, u, f);
    setWaterUniforms(gl, u, f);
    gl.enable(gl.SCISSOR_TEST);
    gl.viewport(-rect[0], -rect[1], f.width, f.height);
    gl.scissor(0, 0, rect[2], rect[3]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.SCISSOR_TEST);
  }

  private draw(slots: Slots, f: SetFrame): void {
    const target = slots.target;
    const rect = slots.rect;
    if (!target || rect[2] === 0) return;
    const gl = this.gl;
    const u = slots.program.uniforms;
    gl.bindVertexArray(this.vao);
    gl.useProgram(slots.program.handle);
    setCameraUniforms(gl, u, f.camera);
    setFogUniforms(gl, u, f);
    setStoneUniforms(gl, u, f);
    setWaterUniforms(gl, u, f);
    gl.enable(gl.SCISSOR_TEST);
    const normals = slots === this.seen ? this.seenNormals : null;
    if (normals) {
      /* THE NORMALS FIRST (slots 5–9), into their own target: the edge
         rays' light below reads them. Nothing bound where the program
         samples them, which here would be the target drawn into. */
      gl.bindFramebuffer(gl.FRAMEBUFFER, normals.fbo);
      discardBound(gl);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, null);
      this.drawSlots(slots, f, 5);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
    /* Read only inside each slot's rect, which is drawn whole. */
    discardBound(gl);
    if (normals) {
      bindTexture(gl, u.uStoneNormals, 0, normals.tex);
      gl.uniform2f(u.uSlotStep, ...slots.step);
      gl.uniform1f(u.uStoneSupersample, this.supersample ? 1 : 0);
    }
    if (slots === this.mirror && this.surface) bindTexture(gl, u.uMirrorSurface, 0, this.surface.tex);
    this.drawSlots(slots, f, 0);
    gl.disable(gl.SCISSOR_TEST);
  }

  /** Each slot through the scene's own viewport, shifted so the rect lands
   *  on the slot, and scissored to it: the scene's own pixels, its own vUv
   *  and its own 2×2 quads (the shift is even: place). `first`: the
   *  program's slot drawn into the target's first. */
  private drawSlots(slots: Slots, f: SetFrame, first: number): void {
    const gl = this.gl;
    const u = slots.program.uniforms;
    const rect = slots.rect;
    for (let k = 0; k < slots.count; k += 1) {
      const ox = k * slots.step[0];
      const oy = k * slots.step[1];
      gl.viewport(ox - rect[0], oy - rect[1], f.width, f.height);
      gl.scissor(ox, oy, rect[2], rect[3]);
      gl.uniform1f(u.uSlot, first + k);
      gl.uniform2f(u.uSlotOrigin, ox, oy);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }
}

/* ── Where the stone can show ─────────────────────────────────────────── */

/** A world point → the scene's target (px, y up), through this frame's
 *  camera (shaders/camera.ts projectUv); false if behind it. */
function project(out: [number, number], camera: CameraFrame, x: number, y: number, z: number, f: SetFrame): boolean {
  const r = camera.rotation;
  const p = camera.position;
  const vx = x - p[0];
  const vy = y - p[1];
  const vz = z - p[2];
  /* Camera space: the rotation's columns are its right, up and forward. */
  const cx = vx * r[0] + vy * r[1] + vz * r[2];
  const cy = vx * r[3] + vy * r[4] + vz * r[5];
  const cz = vx * r[6] + vy * r[7] + vz * r[8];
  if (cz <= 1e-3) return false;
  out[0] = ((cx / cz) * (camera.focal / camera.view[0]) + camera.center[0]) * f.width;
  out[1] = ((cy / cz) * (camera.focal / camera.view[1]) + camera.center[1]) * f.height;
  return true;
}

const at: [number, number] = [0, 0];
const turned: [number, number] = [0, 0];

/** The block's corners at heights `y0`, `y1` → their bounding box (px). */
function cornersBox(box: Box, f: SetFrame, y0: number, y1: number): Box {
  box[0] = Infinity;
  box[1] = Infinity;
  box[2] = -Infinity;
  box[3] = -Infinity;
  /* As the stone stands turned (the camera frame's `turn`: stage/motion.ts
     TURN). */
  for (const [px, pz] of PLAN_CORNERS) {
    const [dx, dz] = turnXZ(px - STONE.center[0], pz - STONE.center[1], f.camera.turn, turned);
    const x = STONE.center[0] + dx;
    const z = STONE.center[1] + dz;
    for (const y of [y0, y1]) {
      if (!project(at, f.camera, x, y, z, f)) continue;
      box[0] = Math.min(box[0], at[0]);
      box[1] = Math.min(box[1], at[1]);
      box[2] = Math.max(box[2], at[0]);
      box[3] = Math.max(box[3], at[1]);
    }
  }
  return box;
}

/** SEEN: the block above the water, and a few pixels round it. */
function seenBounds(box: Box, f: SetFrame): Box {
  cornersBox(box, f, 0, STONE.top);
  const pad = BOUNDS.seenPx;
  box[0] -= pad;
  box[1] -= pad;
  box[2] += pad;
  box[3] += pad;
  return box;
}

/** MIRROR: the block mirrored under the water, widened by how far the
 *  lake can push its reflection sideways; from the frame's foot up to the
 *  water level with the stone's far corner. */
function mirrorBounds(box: Box, f: SetFrame): Box {
  cornersBox(box, f, 0, -STONE.top);
  const widen = (box[2] - box[0]) * BOUNDS.mirrorReach * Math.max(1, f.params.waver) + BOUNDS.mirrorPx;
  box[0] -= widen;
  box[2] += widen;
  /* The far corner's waterline, across all the frame's width: the camera
     only leans, so it is all but level. */
  let top = -Infinity;
  const half = (0.5 * f.camera.view[0] * BEFORE_STONE) / f.camera.focal;
  for (let i = 0; i <= 8; i += 1) {
    if (project(at, f.camera, STONE.center[0] + half * (i / 4 - 1) * 1.2, 0, BEFORE_STONE, f)) top = Math.max(top, at[1]);
  }
  box[1] = 0;
  box[3] = top + BOUNDS.mirrorPx;
  return box;
}
