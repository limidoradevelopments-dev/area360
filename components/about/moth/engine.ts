/**
 * ─── About · the resting moth · its engine ───
 *
 * The promise's moth (components/promise: its passages written along the
 * mark's outlines, the calligram) AT REST on the about page's surface, on
 * its own WebGL2 canvas over the moth's box and a margin round it
 * (optics.ts): its shadow first, then its wings' membranes and its letters
 * (shaders.ts), posed a frame by its rest (rest.ts). A chunk of its own
 * (RestingMoth asks for it as the page mounts).
 *
 * MADE ONCE, LAID AGAIN ON A RESIZE: the letters' atlas in the copy's own
 * face and size (the promise's glyphAtlas), the calligram at the box's
 * size (the promise's layCalligram: one letter size for both passages, the
 * largest the lines hold), the membranes once. A frame sends ~20 numbers
 * and two instanced draws a mode; nothing is allocated a frame.
 *
 * PARKED: drawn only while the box is on the screen and the tab is seen.
 * No WebGL2, or the context lost: the root is marked (data-about-moth
 * "still") and the stylesheet stands the mark's own drawing in its place.
 */

import { layCalligram, type CalligramIn, type PassageIn } from "@/components/promise/calligram";
import { PROMISE_ABOVE, PROMISE_BELOW } from "@/components/promise/content";
import { buildAtlas, type GlyphAtlas } from "@/components/promise/glyphAtlas";
import { MARK_ANTENNA_BASE, MARK_AXIS, MARK_BODY, MARK_VIEW, markLines, roomAlong, type MarkPart } from "@/components/promise/markLines";
import { CALLIGRAM } from "@/components/promise/motion";
import { isSeen } from "@/components/ui/sight";

import { buildMembrane } from "./membrane";
import { MOTH_LONGEST_FRAME, MOTH_REST } from "./motion";
import { MOTH_LOOK } from "./optics";
import { createRest, REST_POSE } from "./rest";
import { LETTERS_FRAG, LETTERS_VERT, MEMBRANE_FRAG, MEMBRANE_VERT } from "./shaders";

export interface MothParts {
  /** The moth's box: the mark's size and place. */
  readonly root: HTMLElement;
  /** Over the box and a margin round it. */
  readonly canvas: HTMLCanvasElement;
  /** A word in the copy's voice: the face and size the letters are drawn in. */
  readonly type: HTMLElement;
}

export interface MothOptions {
  /** Reduced motion: it is simply there. */
  readonly calm: boolean;
}

/* Which lines each passage writes, in its reading order: the promise's own
   (assembly.ts RUNS) — the passage above on the forewings, the one below on
   the hindwings and then the antennae, ending on the right antenna's tip. */
const RUNS = {
  above: [
    { part: "fore", side: "right" },
    { part: "fore", side: "left" },
  ],
  below: [
    { part: "hind", side: "right" },
    { part: "hind", side: "left" },
    { part: "antenna", side: "left" },
    { part: "antenna", side: "right" },
  ],
} as const;

const PART_CODE: Readonly<Record<MarkPart, number>> = { fore: 0, hind: 1, antenna: 2 };

/* Floats a letter: aSlot, aUv, aCell, aKind. */
const STRIDE = 16;

/** The membranes' texture, texels a unit of the mark: a little over the
 *  screen's at its largest; its edges are soft. */
const MEMBRANE_TEXELS = 1.25;

/** Starts it; returns what stops it (everything let go). */
export function startMoth(parts: MothParts, options: MothOptions): () => void {
  const { root, canvas } = parts;
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) {
    root.setAttribute("data-about-moth", "still");
    return () => root.setAttribute("data-about-moth", "");
  }

  let alive = true;
  let frame = 0;
  let visible = false;
  let last = Number.NaN;
  let layout: Layout | null = null;
  let atlas: GlyphAtlas | null = null;
  let atlasKey = "";
  let rebuild = 0;
  let measured = "";

  const rest = createRest(options.calm);
  const pose = new Float32Array(REST_POSE.size);

  const letters = makeProgram(gl, LETTERS_VERT, LETTERS_FRAG, LETTER_UNIFORMS);
  const wings = makeProgram(gl, MEMBRANE_VERT, MEMBRANE_FRAG, MEMBRANE_UNIFORMS);
  const letterVao = gl.createVertexArray();
  const letterBuffer = gl.createBuffer();
  const wingVao = gl.createVertexArray();
  const wingBuffer = gl.createBuffer();
  const atlasTexture = gl.createTexture();
  const membraneTexture = gl.createTexture();

  /* THE MEMBRANES, once: four instances, each a wing and its side. */
  const membrane = buildMembrane(MOTH_LOOK.membrane.blur, MEMBRANE_TEXELS);
  upload(gl, membraneTexture, membrane.pixels, membrane.width, membrane.height);
  gl.bindVertexArray(wingVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, wingBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 1, 0, 0, 0, -1, 0, 0, 1, 1, 0, 0, 1, -1, 0, 0]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);
  gl.vertexAttribDivisor(0, 1);
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);

  /* ── The frame ── */
  const request = () => {
    if (!frame && alive && visible && !document.hidden) frame = requestAnimationFrame(draw);
  };

  function draw(now: number) {
    frame = 0;
    if (!layout || !letters.ready() || !wings.ready()) {
      if (layout) request();
      return;
    }
    const dt = Number.isNaN(last) ? 0 : Math.min((now - last) / 1000, MOTH_LONGEST_FRAME);
    last = now;
    rest.step(dt);
    rest.pose(pose);
    render(layout);
    if (rest.moving) request();
    else last = Number.NaN;
  }

  function render(l: Layout) {
    const g = gl as WebGL2RenderingContext;
    g.viewport(0, 0, canvas.width, canvas.height);
    g.clearColor(0, 0, 0, 0);
    g.clear(g.COLOR_BUFFER_BIT);
    g.enable(g.BLEND);
    const look = MOTH_LOOK;
    const w = REST_POSE.wings;
    const a = REST_POSE.antennae;
    const set = (u: Record<string, WebGLUniformLocation | null>) => {
      g.uniform2f(u.uView, l.width, l.height);
      g.uniform2f(u.uBody, l.body[0], l.body[1]);
      g.uniform2f(u.uBodyMark, MARK_AXIS * l.scale, MARK_BODY * l.scale);
      g.uniform2f(u.uHeading, Math.cos(look.heading), Math.sin(look.heading));
      g.uniform4f(u.uWing, pose[w], pose[w + 1], pose[w + 2], pose[w + 3]);
      g.uniform3f(u.uAntenna, pose[a], pose[a + 1], MOTH_LOOK_ANTENNA_LIFT);
      g.uniform2f(u.uAntennaBase, MARK_ANTENNA_BASE.x * l.scale, MARK_ANTENNA_BASE.y * l.scale);
      g.uniform1f(u.uFocal, look.focal * l.markWidth);
      g.uniform1f(u.uHeight, look.height * l.markWidth);
      g.uniform4f(u.uShadow, look.shadow.dir[0], look.shadow.dir[1], 1 / (look.shadow.soft * l.markWidth), look.shadow.strength);
      g.uniform1f(u.uFall, look.shadow.fall * l.markWidth);
      g.uniform1f(u.uShown, pose[REST_POSE.light]);
    };

    /* ITS SHADOW: black, each pixel as dark as the darkest shadow over it
       (alpha by MAX: two wings' shadows over one another are one shadow). */
    g.blendEquationSeparate(g.FUNC_ADD, g.MAX);
    g.blendFuncSeparate(g.ONE, g.ONE_MINUS_SRC_ALPHA, g.ONE, g.ONE);
    drawWings(l, set, 0);
    drawLetters(l, set, 0);

    /* ITSELF: over its shadow. */
    g.blendEquation(g.FUNC_ADD);
    g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    drawWings(l, set, 1);
    drawLetters(l, set, 1);
    g.bindVertexArray(null);
  }

  function drawWings(l: Layout, set: (u: Record<string, WebGLUniformLocation | null>) => void, mode: number) {
    const g = gl as WebGL2RenderingContext;
    const u = wings.uniforms;
    const m = MOTH_LOOK.membrane;
    g.useProgram(wings.handle);
    set(u);
    g.uniform1f(u.uMode, mode);
    g.uniform4f(u.uBox, membrane.box[0] * l.scale, membrane.box[1] * l.scale, membrane.box[2] * l.scale, membrane.box[3] * l.scale);
    g.uniform1f(u.uAxis, MARK_AXIS * l.scale);
    g.uniform4f(u.uSheen, m.sheen, m.glintAt, m.sharpness, glintAt(MOTH_REST_DIHEDRAL, m.glintAt, m.sharpness) * m.sheen);
    g.uniform1f(u.uDark, m.dark);
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, membraneTexture);
    g.uniform1i(u.uMembrane, 0);
    g.bindVertexArray(wingVao);
    g.drawArraysInstanced(g.TRIANGLES, 0, 6, 4);
  }

  function drawLetters(l: Layout, set: (u: Record<string, WebGLUniformLocation | null>) => void, mode: number) {
    const g = gl as WebGL2RenderingContext;
    const u = letters.uniforms;
    const t = MOTH_LOOK.letters;
    const m = MOTH_LOOK.membrane;
    g.useProgram(letters.handle);
    set(u);
    g.uniform1f(u.uMode, mode);
    if (mode === 0) g.uniform4f(u.uShadow, MOTH_LOOK.shadow.dir[0], MOTH_LOOK.shadow.dir[1], 1 / (MOTH_LOOK.shadow.soft * l.markWidth), MOTH_LOOK.shadow.letters);
    g.uniform4f(u.uLight, t.light, t.glint, m.glintAt, m.sharpness);
    g.uniform1f(u.uRestGlint, glintAt(MOTH_REST_DIHEDRAL, m.glintAt, m.sharpness) * t.glint);
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, atlasTexture);
    g.uniform1i(u.uAtlas, 0);
    g.bindVertexArray(letterVao);
    g.drawArraysInstanced(g.TRIANGLES, 0, 6, l.count);
  }

  /* ── Measured, laid out, sent ── */
  function build() {
    if (!alive) return;
    const next = measure(parts);
    if (!next) return;
    const ratio = Math.min(window.devicePixelRatio || 1, MOTH_LOOK.maxPixelRatio);
    const scale = Math.min(4, Math.max(2, Math.ceil(ratio * 1.5)));
    const key = `${next.font.family}|${next.font.size}|${next.font.weight}|${scale}`;
    if (key !== atlasKey) {
      atlas = buildAtlas([...PASSAGES.above.chars, ...PASSAGES.below.chars], next.font, scale, MOTH_LOOK.letters.soft);
      atlasKey = key;
      upload(gl as WebGL2RenderingContext, atlasTexture, atlas.pixels, atlas.width, atlas.height);
    }
    if (!atlas) return;
    layout = lay(next, atlas);
    const width = Math.max(1, Math.round(layout.width * ratio));
    const height = Math.max(1, Math.round(layout.height * ratio));
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    send(layout);
    measured = sizeOf();
    request();
  }

  function send(l: Layout) {
    const g = gl as WebGL2RenderingContext;
    g.bindVertexArray(letterVao);
    g.bindBuffer(g.ARRAY_BUFFER, letterBuffer);
    g.bufferData(g.ARRAY_BUFFER, l.data, g.STATIC_DRAW);
    for (let k = 0; k < 4; k += 1) {
      g.enableVertexAttribArray(k);
      g.vertexAttribPointer(k, 4, g.FLOAT, false, STRIDE * 4, k * 16);
      g.vertexAttribDivisor(k, 1);
    }
    g.bindVertexArray(null);
    g.bindBuffer(g.ARRAY_BUFFER, null);
  }

  /* ── Watching ── */
  const sizeOf = () => `${root.clientWidth}x${root.clientHeight}x${canvas.clientWidth}x${canvas.clientHeight}`;
  const resize = new ResizeObserver(() => {
    if (sizeOf() === measured) return;
    window.clearTimeout(rebuild);
    rebuild = window.setTimeout(build, 150);
  });
  const sight = new IntersectionObserver((entries) => {
    visible = isSeen(entries);
    if (visible) request();
    else {
      cancelAnimationFrame(frame);
      frame = 0;
      last = Number.NaN;
    }
  });
  const onVisibility = () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      last = Number.NaN;
    } else request();
  };
  const onLost = (event: Event) => {
    event.preventDefault();
    alive = false;
    cancelAnimationFrame(frame);
    frame = 0;
    root.setAttribute("data-about-moth", "still");
  };
  canvas.addEventListener("webglcontextlost", onLost);

  if (process.env.NODE_ENV !== "production") {
    /* Development handle: the pose now, and the rest's clock run on (a
       hidden pane runs no frames: `skip` then `draw` for a capture). */
    (window as unknown as { __kaviMoth?: unknown }).__kaviMoth = {
      pose: () => Array.from(pose, (v) => Math.round(v * 1000) / 1000),
      skip: (seconds: number) => {
        for (let s = 0; s < seconds; s += 1 / 60) rest.step(1 / 60);
        rest.pose(pose);
        return Array.from(pose, (v) => Math.round(v * 1000) / 1000);
      },
      draw: () => {
        rest.pose(pose);
        if (layout) render(layout);
      },
    };
  }

  document.fonts.ready.then(() => {
    if (!alive) return;
    build();
    resize.observe(root);
    resize.observe(canvas);
    sight.observe(root);
    document.addEventListener("visibilitychange", onVisibility);
    letters.whenReady(request);
    wings.whenReady(request);
  });

  return () => {
    alive = false;
    cancelAnimationFrame(frame);
    frame = 0;
    window.clearTimeout(rebuild);
    resize.disconnect();
    sight.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
    canvas.removeEventListener("webglcontextlost", onLost);
    letters.dispose();
    wings.dispose();
    gl.deleteVertexArray(letterVao);
    gl.deleteVertexArray(wingVao);
    gl.deleteBuffer(letterBuffer);
    gl.deleteBuffer(wingBuffer);
    gl.deleteTexture(atlasTexture);
    gl.deleteTexture(membraneTexture);
    root.setAttribute("data-about-moth", "");
    if (process.env.NODE_ENV !== "production") delete (window as unknown as { __kaviMoth?: unknown }).__kaviMoth;
  };
}

/* The antennae's lift and the rest dihedral (motion.ts). */
const MOTH_LOOK_ANTENNA_LIFT = MOTH_REST.antenna.lift;
const MOTH_REST_DIHEDRAL = MOTH_REST.dihedral;

/** A glint's strength at a wing's turn, before its own strength. */
function glintAt(angle: number, at: number, sharpness: number): number {
  return Math.max(Math.cos(angle - at), 0) ** sharpness;
}

/* ─────────────────────────────── The passages ──────────────────────────── */

interface Passage {
  readonly chars: readonly string[];
  readonly words: readonly (readonly number[])[];
}

/** A passage as its letters and its words (no spaces: a space is the gap
 *  between two words). */
function passageOf(paragraphs: readonly string[]): Passage {
  const chars: string[] = [];
  const words: number[][] = [];
  for (const word of paragraphs.join(" ").split(/\s+/).filter(Boolean)) {
    const letters: number[] = [];
    for (const char of Array.from(word)) {
      letters.push(chars.length);
      chars.push(char);
    }
    words.push(letters);
  }
  return { chars, words };
}

const PASSAGES = { above: passageOf(PROMISE_ABOVE), below: passageOf(PROMISE_BELOW) } as const;

/* ─────────────────────────────── Measuring ─────────────────────────────── */

interface Measured {
  readonly font: { family: string; size: number; weight: string };
  /** The canvas, CSS px. */
  readonly width: number;
  readonly height: number;
  /** The mark's box: its top left on the canvas, and its width. */
  readonly markLeft: number;
  readonly markTop: number;
  readonly markWidth: number;
}

function measure({ root, canvas, type }: MothParts): Measured | null {
  const box = root.getBoundingClientRect();
  const area = canvas.getBoundingClientRect();
  if (box.width < 1 || area.width < 1) return null;
  const style = getComputedStyle(type);
  return {
    font: { family: style.fontFamily, size: Number.parseFloat(style.fontSize), weight: style.fontWeight },
    width: canvas.clientWidth,
    height: canvas.clientHeight,
    markLeft: box.left - area.left,
    markTop: box.top - area.top,
    markWidth: box.width,
  };
}

/* ─────────────────────────────── Laying out ────────────────────────────── */

interface Layout {
  readonly data: Float32Array;
  readonly count: number;
  readonly width: number;
  readonly height: number;
  /** CSS px a unit of the mark. */
  readonly scale: number;
  readonly markWidth: number;
  /** The body on the canvas, px. */
  readonly body: readonly [number, number];
}

let rooms: Record<MarkPart, Float64Array> | null = null;

function lay(m: Measured, atlas: GlyphAtlas): Layout {
  rooms ??= {
    fore: roomAlong("fore", CALLIGRAM.roomStep, CALLIGRAM.roomReach),
    hind: roomAlong("hind", CALLIGRAM.roomStep, CALLIGRAM.roomReach),
    antenna: roomAlong("antenna", CALLIGRAM.roomStep, CALLIGRAM.roomReach),
  };
  const scale = m.markWidth / MARK_VIEW.width;
  const asInput = (passage: Passage): PassageIn => ({
    letters: passage.chars.map((char) => ({ advance: atlas.glyphs.get(char)?.advance ?? atlas.space })),
    words: passage.words,
    space: atlas.space,
  });
  const inputs: CalligramIn[] = [
    { passage: asInput(PASSAGES.above), runs: RUNS.above },
    { passage: asInput(PASSAGES.below), runs: RUNS.below },
  ];
  const slotsOf = layCalligram(inputs, markLines(), { ...CALLIGRAM, scale, fontSize: m.font.size, room: rooms });

  const total = PASSAGES.above.chars.length + PASSAGES.below.chars.length;
  const data = new Float32Array(total * STRIDE);
  let count = 0;
  (
    [
      [PASSAGES.above, slotsOf[0], RUNS.above],
      [PASSAGES.below, slotsOf[1], RUNS.below],
    ] as const
  ).forEach(([passage, slots, runs]) => {
    passage.chars.forEach((char, k) => {
      const glyph = atlas.glyphs.get(char);
      const slot = slots[k];
      if (!glyph || !slot) return;
      const o = count * STRIDE;
      data[o] = slot.x;
      data[o + 1] = slot.y;
      data[o + 2] = slot.angle;
      data[o + 3] = slot.mirror ? -slot.scale : slot.scale;
      data[o + 4] = glyph.u0;
      data[o + 5] = glyph.v0;
      data[o + 6] = glyph.u1;
      data[o + 7] = glyph.v1;
      data[o + 8] = glyph.width;
      data[o + 9] = glyph.height;
      data[o + 10] = glyph.anchorX;
      data[o + 11] = glyph.anchorY;
      data[o + 12] = PART_CODE[runs[slot.run].part];
      data[o + 13] = slot.x >= MARK_AXIS * scale ? 1 : -1;
      count += 1;
    });
  });

  return {
    data,
    count,
    width: m.width,
    height: m.height,
    scale,
    markWidth: m.markWidth,
    body: [m.markLeft + MARK_AXIS * scale, m.markTop + MARK_BODY * scale],
  };
}

/* ─────────────────────────────── WebGL ─────────────────────────────────── */

const POSE_UNIFORMS = [
  "uView",
  "uBody",
  "uBodyMark",
  "uHeading",
  "uWing",
  "uAntenna",
  "uAntennaBase",
  "uFocal",
  "uHeight",
  "uShadow",
  "uFall",
  "uMode",
  "uShown",
] as const;
const LETTER_UNIFORMS = [...POSE_UNIFORMS, "uLight", "uRestGlint", "uAtlas"] as const;
const MEMBRANE_UNIFORMS = [...POSE_UNIFORMS, "uBox", "uAxis", "uSheen", "uDark", "uMembrane"] as const;

interface Program {
  readonly handle: WebGLProgram;
  readonly uniforms: Record<string, WebGLUniformLocation | null>;
  ready(): boolean;
  whenReady(callback: () => void): void;
  dispose(): void;
}

/**
 * COMPILED OFF THE MAIN THREAD, as every program on the site is: nothing
 * asks it anything until the driver says it is done
 * (KHR_parallel_shader_compile), or a frame has passed where there is no
 * such word.
 */
function makeProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string, names: readonly string[]): Program {
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const handle = gl.createProgram();
  const vs = gl.createShader(gl.VERTEX_SHADER);
  const fs = gl.createShader(gl.FRAGMENT_SHADER);
  if (!handle || !vs || !fs) throw new Error("moth: no program");
  gl.shaderSource(vs, vertex);
  gl.shaderSource(fs, fragment);
  gl.compileShader(vs);
  gl.compileShader(fs);
  gl.attachShader(handle, vs);
  gl.attachShader(handle, fs);
  gl.linkProgram(handle);

  const uniforms: Record<string, WebGLUniformLocation | null> = {};
  let linked = false;
  let waiting: (() => void)[] = [];
  let poll = 0;
  let disposed = false;
  const finish = () => {
    if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
      console.error("moth: program", gl.getProgramInfoLog(handle), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs));
      return;
    }
    for (const name of names) uniforms[name] = gl.getUniformLocation(handle, name);
    linked = true;
    const callbacks = waiting;
    waiting = [];
    for (const callback of callbacks) callback();
  };
  const check = () => {
    poll = 0;
    if (disposed) return;
    if (!parallel || gl.getProgramParameter(handle, parallel.COMPLETION_STATUS_KHR)) finish();
    else poll = requestAnimationFrame(check);
  };
  poll = requestAnimationFrame(check);
  return {
    handle,
    uniforms,
    ready: () => linked,
    whenReady(callback) {
      if (linked) callback();
      else waiting.push(callback);
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(poll);
      gl.deleteProgram(handle);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    },
  };
}

function upload(gl: WebGL2RenderingContext, texture: WebGLTexture | null, pixels: Uint8Array, width: number, height: number) {
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindTexture(gl.TEXTURE_2D, null);
}

