/**
 * ─── The bloom · the engine ───
 *
 * The process's flower: the user's footage of a cosmos opening (npm run
 * process-bloom), drawn on the held stage under the words, OPENING AS THE
 * VISITOR SCROLLS THROUGH THE STEPS and, once open, THE CAMERA GOING INTO IT
 * — the dive the page closes on, one push into its dark heart, out of which
 * the closing call comes (motion.ts DIVE). Loaded only as the visitor nears it (BloomStage): nothing here is
 * in the page's first script.
 *
 * THE SCROLL DRIVES IT (pin.ts): where the held scroll stands picks how
 * open the flower is and how far the camera has gone in. How far in is
 * followed at a crane's weight, on a spring; how open is ASKED FOR A WHOLE
 * FRAME AT A TIME and played there on the clock (play.ts, motion.ts
 * BLOOM_PLAY), so the flower never rests between two of the footage's
 * frames. Where a frame falls in the scroll goes by the picture's own
 * change, not the footage's frame count (pace.ts). Between two of the
 * footage's twelve frames the flower is carried along its optical flow, on
 * one curve through the frames, with ONE OUTLINE moving from the one
 * frame's to the other's (shaders/bloom.ts), never crossfaded.
 *
 * THE CAMERA FRAMES IT AS THE STYLESHEET SAYS (process.css: the bud's box
 * and the open flower's, read on a resize): the bud's head stands in the
 * first, the open head in the second, and between them the camera draws back
 * as the head widens, so the flower grows on the screen less than it opens —
 * as a camera operator widens on a thing that is growing; its way the head's
 * smoothed centre of light (pace.ts trackAt), never a petal's edge.
 *
 * THE STAGE'S GROUND, ITS OWN ALPHA: the night where there is no flower,
 * opaque until the last of its light goes in the dive (the closing call
 * held under the stage, its portrait dark until then: cta.css), when it
 * goes clear with it. The great word behind it is laid over it by its light (process.css: the
 * watermark, mix-blend-mode lighten), so the flower hides it where it is
 * brighter, as the frame draws the bud in front of it.
 *
 * THE HAND MOVES IT, as it does every picture of the site's but the hero's
 * (ui/current/scene.ts): the flower drawn, then while the water moves, what
 * was drawn copied and laid back drawn out along it.
 *
 * PARKED off the screen, with the tab hidden, and whenever nothing moves:
 * the scroll wakes it. Every listener, observer, download and GPU object is
 * let go by `dispose`, and at once if the context is lost or a picture never
 * comes.
 */

import { createSceneCurrent, type SceneCurrent } from "@/components/ui/current/scene";
import { clamp01, follow, type Follower } from "@/components/ui/easing";
import { hoversFinely } from "@/components/ui/frameBreakCore";
import { renderQuality } from "@/components/ui/renderQuality";
import { isSeen } from "@/components/ui/sight";

import { diveAt, measurePin, stepsAt, type ProcessPin } from "../pin";
import BLOOM from "./bloom.json";
import { BLOOM_ARRIVAL, BLOOM_BREATH, BLOOM_CLOCK, BLOOM_CURRENT, BLOOM_OPEN, BLOOM_PLAY, BLOOM_REDUCED, DIVE, pushAt, pushSpeedAt } from "./motion";
import { BLOOM_GLOW, BLOOM_PRINT, BLOOM_RENDER } from "./optics";
import { frameAt, shoulders, trackAt, type Track } from "./pace";
import { ask, seat, type Goal } from "./play";
import { BLOOM_FRAG, BLOOM_UNIFORMS, BLOOM_VERT } from "./shaders/bloom";

type Uniform = (typeof BLOOM_UNIFORMS)[number];

/** The footage's files, each URL its content's version (public/_headers:
 *  served immutable). */
export const BLOOM_FILES = {
  frames: `/process/bloom/frames.webp?v=${BLOOM.version}`,
  flow: `/process/bloom/flow.webp?v=${BLOOM.version}`,
  shape: `/process/bloom/shape.webp?v=${BLOOM.version}`,
} as const;

export interface BloomScene {
  /** The hand's way over it, the screen's px. */
  hand(x: number, y: number): void;
  /** The hand has left. */
  lift(): void;
  dispose(): void;
}

export interface BloomParts {
  readonly canvas: HTMLCanvasElement;
  /** The section, whose pin the scroll is read against. */
  readonly root: HTMLElement;
  /** The held stage the canvas covers. */
  readonly stage: HTMLElement;
  /** Where the bud's head stands and the open flower's (process.css). */
  readonly bud: HTMLElement;
  readonly open: HTMLElement;
  /** The page's black, 0 to 1. */
  readonly night: number;
}

export interface BloomHooks {
  /** Its first frame is drawn (all night: the arrival lights it). */
  onReady(): void;
  /** There will be no scene: the still stands in. */
  onLost(): void;
}

const [FRAME_W, FRAME_H] = BLOOM.size;
const FRAMES = BLOOM.frames;
const PAIRS = BLOOM.flow.pairs;
const [FLOW_W, FLOW_H] = BLOOM.flow.size;
const [SHAPE_W, SHAPE_H] = BLOOM.shape.size;
/** The frame's height over its width. */
const ASPECT = FRAME_H / FRAME_W;
const HEADS = BLOOM.heads;
const [DISC_X, DISC_Y] = BLOOM.disc;
/* The bud's head and the open flower's, as wide as the boxes say. */
const HEAD_FIRST = HEADS[0][2] - HEADS[0][0];
const HEAD_LAST = HEADS[FRAMES - 1][2] - HEADS[FRAMES - 1][0];
/* The stem's foot, the lean's pivot: where it leaves the frame. */
const STEM_FOOT = [0.49, 1] as const;

/** Starts it. `calm`: no breath, no water, no push into the flower. */
export function createBloomScene(parts: BloomParts, hooks: BloomHooks, calm: boolean): BloomScene {
  const { canvas, root, stage } = parts;
  const none: BloomScene = { hand: () => {}, lift: () => {}, dispose: () => {} };
  /* ITS OWN ALPHA: as the dive's last light goes, the closing call held
     under it shows (DIVE.dusk). */
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: true,
  });
  if (!context) {
    hooks.onLost();
    return none;
  }
  const gl: WebGL2RenderingContext = context;

  let alive = true;
  let ready = false;
  const abort = new AbortController();

  /* ── The program, compiled off the main thread where the driver can (the
     hero's rule: stage/gl.ts) ── */
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const program = gl.createProgram();
  const shaders = [gl.createShader(gl.VERTEX_SHADER), gl.createShader(gl.FRAGMENT_SHADER)];
  [BLOOM_VERT, BLOOM_FRAG].forEach((source, k) => {
    const shader = shaders[k];
    if (!program || !shader) return;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  });
  if (program) gl.linkProgram(program);
  const vao = gl.createVertexArray();
  let frames: WebGLTexture | null = null;
  let flow: WebGLTexture | null = null;
  let shape: WebGLTexture | null = null;
  const at = {} as Record<Uniform, WebGLUniformLocation | null>;

  const linked = new Promise<void>((resolve, reject) => {
    const check = () => {
      if (!alive) return;
      if (parallel && program && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR) && !gl.isContextLost()) {
        requestAnimationFrame(check);
        return;
      }
      if (program && gl.getProgramParameter(program, gl.LINK_STATUS)) resolve();
      else reject(new Error(`bloom: ${shaders.map((s) => (s ? gl.getShaderInfoLog(s) : "")).join(" ")}`));
    };
    requestAnimationFrame(check);
  });

  /* Decoded off the main thread (createImageBitmap of the bytes). */
  const fetchBitmap = (src: string) =>
    fetch(src, { signal: abort.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`bloom: ${response.status}`);
        return response.blob();
      })
      .then((blob) => createImageBitmap(blob, { colorSpaceConversion: "none", premultiplyAlpha: "none" }));
  const loaded = Promise.all([fetchBitmap(BLOOM_FILES.frames), fetchBitmap(BLOOM_FILES.flow), fetchBitmap(BLOOM_FILES.shape)]);

  /* ── The stage, the boxes, the canvas ── */
  let cssW = 1;
  let cssH = 1;
  let scale = 1;
  const bud = { x: 0, y: 0, w: 1 };
  const open = { x: 0, y: 0, w: 1 };
  let pin: ProcessPin | null = null;
  let dirty = true;

  function place(): void {
    const box = stage.getBoundingClientRect();
    cssW = Math.max(1, box.width);
    cssH = Math.max(1, box.height);
    for (const [el, into] of [
      [parts.bud, bud],
      [parts.open, open],
    ] as const) {
      const r = el.getBoundingClientRect();
      into.x = r.left - box.left + r.width / 2;
      into.y = r.top - box.top;
      into.w = Math.max(1, r.width);
    }
    pin = measurePin(root);
    const most = BLOOM_RENDER.megapixels[renderQuality.current.level ?? "high"] * 1e6;
    scale = Math.min(BLOOM_RENDER.mostScale, Math.sqrt(most / (cssW * cssH)));
    const w = Math.max(1, Math.round(cssW * scale));
    const h = Math.max(1, Math.round(cssH * scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    current?.size(cssW, cssH, scale);
    dirty = true;
  }

  /* ── The water over it, where a hand can hover ── */
  let current: SceneCurrent | null = null;
  let wasTop = 0;
  let watered = false;

  function hand(x: number, y: number): void {
    if (!alive || !current) return;
    const box = canvas.getBoundingClientRect();
    /* The page's scroll since is not the hand's. */
    current.field.ride(0, wasTop - box.top);
    wasTop = box.top;
    current.field.hand(x - box.left, y - box.top);
    wake();
  }

  /* ── The clocks ── */
  /* How open (0 to the last frame), played to the whole frame asked for;
     how far in (0 to 1), followed. */
  const opening: Follower = { value: 0, speed: 0 };
  const goal: Goal = { frame: 0, way: 1 };
  const going: Follower = { value: 0, speed: 0 };
  let bloom = 0;
  let dive = 0;
  /* What was last drawn of them. */
  let drawnBloom = -1;
  let drawnDive = -1;
  /* The arrival: -1 until the stage is up, then 0 to 1. */
  let arrival = -1;
  /* The breath's own clock, s; the zoom's log a frame ago, for its speed;
     the streak the hand's speed makes (`rush`) and the one drawn, never
     less than the push's own (DIVE.still). */
  let breath = 0;
  let zoomWas = 0;
  let rush = 0;
  let streak = 0;
  let seed = 0;
  /* Whether the flower's light has begun to go in the dive (the water then
     stands down: its pass would lay the flower back over the call). */
  let opened = 0;

  /* What the scroll asks for: `b` the whole frame, `at` where it stands
     between frames, `d` how far in. */
  const want = { b: 0, at: 0, d: 0 };
  const targets = () => {
    if (!pin) {
      want.b = 0;
      want.at = 0;
      want.d = 0;
      return want;
    }
    const y = window.scrollY;
    const through = clamp01((stepsAt(pin, y) - BLOOM_OPEN.from) / (BLOOM_OPEN.to - BLOOM_OPEN.from));
    want.at = frameAt(shoulders(through, BLOOM_OPEN.rise, BLOOM_OPEN.land));
    want.b = ask(goal, want.at, FRAMES - 1, BLOOM_PLAY).frame;
    want.d = diveAt(pin, y);
    return want;
  };

  /** The framing: the stage point (CSS px) the frame's anchor stands at,
   *  the anchor, and the frame's width there. */
  const framing = { x: 0, y: 0, ax: 0, ay: 0, w: 1 };
  const track: Track = { back: 0, x: 0, y: 0 };
  function frame(b: number, d: number): void {
    /* How far the camera has drawn back, and the head's way (pace.ts). */
    const { back } = trackAt(b, track);
    const budW = bud.w / HEAD_FIRST;
    const openW = open.w / HEAD_LAST;
    let w = budW * Math.pow(openW / budW, back);
    let x = bud.x + (open.x - bud.x) * back;
    let y = bud.y + (open.y - bud.y) * back;
    let ax = track.x;
    let ay = track.y;
    if (d > 0 && !calm) {
      /* Anchored on the disc where it stands now, then into it. */
      x += (DISC_X - ax) * w;
      y += (DISC_Y - ay) * w * ASPECT;
      ax = DISC_X;
      ay = DISC_Y;
      const c = smooth(clamp01(d / DIVE.centre));
      x += (cssW / 2 - x) * c;
      y += (cssH / 2 - y) * c;
      w *= Math.exp(Math.log(DIVE.push.depth) * pushAt(d));
    }
    framing.x = x;
    framing.y = y;
    framing.ax = ax;
    framing.ay = ay;
    framing.w = w;
  }

  /* ── Drawing ── */
  function draw(): void {
    frame(bloom, dive);
    const k = Math.min(FRAMES - 2, Math.floor(bloom));
    const t = clamp01(bloom - k);
    const lit = calm ? clamp01(arrival) : arrival < 0 ? 0 : BLOOM_ARRIVAL.light(clamp01(arrival));
    const spread = calm ? 0 : BLOOM_ARRIVAL.spreadFrom * (1 - BLOOM_ARRIVAL.condense(clamp01(arrival)));
    const divedIn = calm ? 0 : smooth(dive);
    const lean = calm ? 0 : BLOOM_BREATH.lean * breathAt(breath) * (1 - smooth(clamp01(dive / BLOOM_BREATH.until)));

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.scissor(0, 0, canvas.width, canvas.height);
    gl.uniform3f(at.uPair, k, t, PAIRS);
    /* The curve's ways (shaders/bloom.ts): frame k's forward and backward,
       frame k + 1's; each frame's speed the mean of its two, or its one at
       the footage's ends. */
    gl.uniform4f(at.uLayers, k, PAIRS + Math.max(0, k - 1), Math.min(k + 1, PAIRS - 1), PAIRS + k);
    const firstFrame = k === 0;
    const lastFrame = k + 1 === FRAMES - 1;
    gl.uniform4f(at.uTangents, firstFrame ? 1 : 0.5, firstFrame ? 0 : 0.5, lastFrame ? 0 : 0.5, lastFrame ? 1 : 0.5);
    gl.uniform4f(at.uMap, framing.x, framing.y, 1 / framing.w, 1 / (framing.w * ASPECT));
    gl.uniform2f(at.uAnchor, framing.ax, framing.ay);
    gl.uniform3f(at.uSway, STEM_FOOT[0], STEM_FOOT[1], lean);
    gl.uniform4f(
      at.uLook,
      lit,
      spread + DIVE.defocus * divedIn * divedIn,
      BLOOM_GLOW.strength + (BLOOM_GLOW.dive - BLOOM_GLOW.strength) * (calm ? 0 : pushAt(dive)),
      calm ? 0 : streak,
    );
    gl.uniform2f(at.uPivot, framing.x, framing.y);
    setShown();
    gl.uniform1f(at.uPx, scale);
    gl.uniform1f(at.uHigh, canvas.height);
    gl.uniform1f(at.uSeed, seed);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    drawnBloom = bloom;
    drawnDive = dive;
  }

  /** The last of the light going (DIVE.dusk), the canvas clear with it.
   *  Reduced motion: no push, the whole flower dissolving over its own
   *  stretch. */
  function setShown(): void {
    const { dusk } = DIVE;
    const [calmFrom, calmTo] = calm ? DIVE.calm : [dusk.from, dusk.to];
    opened = dusk.curve(clamp01((dive - calmFrom) / (calmTo - calmFrom)));
    gl.uniform1f(at.uShown, 1 - opened);
  }

  /* ── The loop ── */
  let raf = 0;
  let last = 0;
  let seen = false;

  function tick(now: number): void {
    raf = 0;
    if (!alive || !ready || !seen || document.hidden) {
      last = 0;
      return;
    }
    const breathing = !calm && dive < BLOOM_BREATH.until && arrival >= 0;
    targets();
    const following = opening.value !== want.b || opening.speed !== 0 || going.value !== want.d || going.speed !== 0;
    const moving = following || (arrival >= 0 && arrival < 1) || rush > 1e-4;
    const fps = moving || current?.field.live ? BLOOM_CLOCK.fps : BLOOM_CLOCK.breathFps;
    if (last && now - last < 1000 / fps - 4) {
      raf = requestAnimationFrame(tick);
      return;
    }
    const seconds = last ? Math.min((now - last) / 1000, BLOOM_CLOCK.longest) : 0;
    last = now;

    /* Played to the frame asked for and followed, each on a spring; the
       first frame lands on the whole frame nearest where the scroll is. */
    if (drawnBloom < 0) {
      want.b = seat(goal, want.at, FRAMES - 1).frame;
      land(want.b, want.d);
    } else {
      follow(opening, want.b, BLOOM_PLAY.rate, seconds);
      follow(going, want.d, BLOOM_OPEN.follow, seconds);
      if (Math.abs(want.b - opening.value) < BLOOM_PLAY.rest.at && Math.abs(opening.speed) < BLOOM_PLAY.rest.speed) {
        opening.value = want.b;
        opening.speed = 0;
      }
      if (Math.abs(want.d - going.value) < 1e-4 && Math.abs(going.speed) < 1e-3) {
        going.value = want.d;
        going.speed = 0;
      }
      bloom = Math.min(FRAMES - 1, Math.max(0, opening.value));
      dive = clamp01(going.value);
    }
    /* The push's speed, as the shutter sees it, and never less than the
       push's own where the scroll stands. */
    const zoom = Math.log(DIVE.push.depth) * pushAt(dive);
    const speed = seconds > 0 ? Math.abs(zoom - zoomWas) / seconds : 0;
    zoomWas = zoom;
    rush = 1 - Math.exp(-speed * DIVE.shutter);
    if (rush < 1e-3) rush = 0;
    streak = streakFor(rush);

    if (arrival < 0 && stage.getBoundingClientRect().top < window.innerHeight * BLOOM_ARRIVAL.at) arrival = 0;
    else if (arrival >= 0 && arrival < 1) arrival = Math.min(1, arrival + seconds / (calm ? BLOOM_REDUCED.fadeSeconds : BLOOM_ARRIVAL.seconds));
    if (breathing) breath += seconds;
    seed = (seed + 7.31) % 97;

    const water = current?.field.update(seconds) ?? false;
    const changed = dirty || bloom !== drawnBloom || dive !== drawnDive || moving || breathing || water || watered;
    if (changed) {
      draw();
      dirty = false;
      if (water && current && !opened) {
        current.draw(0, cssH, seed);
        gl.useProgram(program);
      }
    }
    watered = water;
    /* Nothing moving and nothing to draw: parked until the scroll, the hand
       or a resize wakes it. */
    if (!moving && !breathing && !water && !dirty) {
      last = 0;
      return;
    }
    raf = requestAnimationFrame(tick);
  }

  /** The streak drawn: the hand's, or the push's own where the scroll
   *  stands, the longer, never past the longest. */
  function streakFor(fromHand: number): number {
    const own = DIVE.streak * DIVE.still * pushSpeedAt(dive);
    const s = Math.min(DIVE.streak, Math.max(own, fromHand));
    return s < 1e-3 ? 0 : s;
  }

  /** Where the scroll is, at once, still. */
  function land(b: number, d: number): void {
    opening.value = b;
    opening.speed = 0;
    going.value = d;
    going.speed = 0;
    bloom = b;
    dive = d;
  }

  function wake(): void {
    if (alive && ready && seen && !document.hidden && !raf) raf = requestAnimationFrame(tick);
  }

  /* ── Listening ── */
  const sight = new IntersectionObserver((entries) => {
    const was = seen;
    seen = isSeen(entries);
    /* Back on the screen: its first frame lands where the scroll is (a
       jump to the closing call must find the flower open, never the last
       frame it drew). */
    if (seen && !was) drawnBloom = -1;
    wake();
  });
  /* The page below it changing height (the closing call's words coming
     in): where the dive can end is measured again (pin.ts). */
  const page = new ResizeObserver(() => {
    pin = measurePin(root);
    wake();
  });
  const resized = new ResizeObserver(() => {
    place();
    if (!ready) return;
    /* A canvas sized again is blank: drawn now, before it is shown. */
    draw();
    wake();
  });
  const onScroll = () => wake();
  const onVisibility = () => wake();
  const onContextLost = () => lose();
  sight.observe(stage);
  canvas.addEventListener("webglcontextlost", onContextLost);
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("scroll", onScroll, { passive: true });

  Promise.all([linked, loaded]).then(
    ([, [frameBitmap, flowBitmap, shapeBitmap]]) => {
      if (!alive || !program) {
        frameBitmap.close();
        flowBitmap.close();
        shapeBitmap.close();
        return;
      }
      for (const name of BLOOM_UNIFORMS) at[name] = gl.getUniformLocation(program, name);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      /* The frames: the strip's twelve, one a layer, and their mips (the
         glow, the arrival's spread, the dive's blur). */
      frames = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, frames);
      gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.R8, FRAME_W, FRAME_H, FRAMES, 0, gl.RED, gl.UNSIGNED_BYTE, frameBitmap);
      frameBitmap.close();
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      /* The way: forward pairs then backward, red and green. */
      flow = gl.createTexture();
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, flow);
      gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RG8, FLOW_W, FLOW_H, PAIRS * 2, 0, gl.RG, gl.UNSIGNED_BYTE, flowBitmap);
      flowBitmap.close();
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      /* The outlines: each frame's distance to its own, a layer each, and
         their mips (its way out is read a level softer). */
      shape = gl.createTexture();
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, shape);
      gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.R8, SHAPE_W, SHAPE_H, FRAMES, 0, gl.RED, gl.UNSIGNED_BYTE, shapeBitmap);
      shapeBitmap.close();
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.activeTexture(gl.TEXTURE0);
      /* One program, its three textures, one vertex array, for good. The
         scissor on: the water's pass draws only the box it has moved
         (ui/current/scene.ts), the flower the whole canvas. */
      gl.enable(gl.SCISSOR_TEST);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.uniform1i(at.uFrames, 0);
      gl.uniform1i(at.uFlow, 1);
      gl.uniform1i(at.uShape, 2);
      gl.uniform2f(at.uSize, FRAME_W, FRAME_H);
      gl.uniform3f(at.uPrint, BLOOM_PRINT.gain, BLOOM_PRINT.gamma, BLOOM_PRINT.white);
      gl.uniform3f(at.uGlow, BLOOM_GLOW.near, BLOOM_GLOW.far, BLOOM_GLOW.mix);
      gl.uniform1f(at.uNight, parts.night);
      place();
      ready = true;
      /* Its first frame, all night: Direct3D makes the program's executable
         on this draw, under the page's black. */
      targets();
      want.b = seat(goal, want.at, FRAMES - 1).frame;
      land(want.b, want.d);
      draw();
      hooks.onReady();
      resized.observe(stage);
      resized.observe(root);
      page.observe(document.body);
      wake();
      if (calm || !hoversFinely()) return;
      current = createSceneCurrent(gl, BLOOM_CURRENT, parts.night, () => {
        if (!alive || !current) return;
        current.warm();
        gl.useProgram(program);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, frames);
      });
      current.size(cssW, cssH, scale);
      /* (Making its textures left others bound.) */
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, frames);
    },
    (error: unknown) => {
      if (!alive) return;
      if (process.env.NODE_ENV !== "production") console.error(error);
      lose();
    },
  );

  if (process.env.NODE_ENV !== "production") {
    handle().__kaviBloom = {
      state: () => ({ ready, seen, water: !!current, bloom, goal: { ...goal }, at: want.at, dive, arrival, streak, scale, canvas: [canvas.width, canvas.height], pin, bud, open, framing: { ...framing } }),
      /** Draws the flower `b` open (0 to 11) and `d` into the dive, lit,
       *  `seconds` into its breath, and holds the loop off it (a capture). */
      hold(b = FRAMES - 1, d = 0, seconds = 0, streakAt = 0) {
        seen = false;
        cancelAnimationFrame(raf);
        raf = 0;
        land(b, d);
        arrival = 1;
        breath = seconds;
        streak = streakFor(streakAt);
        draw();
      },
      /** A hand across the stage, from and to as shares of the screen, over
       *  `seconds`, `after` more of the water, over the held flower (a
       *  capture). */
      stroke(from: [number, number], to: [number, number], seconds = 0.4, after = 0) {
        if (!current) return;
        const box = canvas.getBoundingClientRect();
        const { field } = current;
        const step = 1 / 120;
        const point = (t: number) =>
          field.hand((from[0] + (to[0] - from[0]) * t) * window.innerWidth - box.left, (from[1] + (to[1] - from[1]) * t) * window.innerHeight - box.top);
        field.clear();
        point(0);
        for (let t = 0; t < seconds; t += step) {
          point(Math.min(1, (t + step) / seconds));
          field.update(step);
        }
        field.lift();
        for (let t = 0; t < after; t += step) field.update(step);
        draw();
        current.draw(0, cssH, 0);
        gl.useProgram(program);
      },
      /** Lets the clocks run again. */
      run() {
        seen = true;
        wake();
      },
      /** GPU ms a frame, waited for to the end (a one-pixel read), the
       *  median of `frames`. */
      time(count = 60) {
        const pixel = new Uint8Array(4);
        const times: number[] = [];
        for (let k = 0; k < count; k += 1) {
          const from = performance.now();
          draw();
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
          times.push(performance.now() - from);
        }
        return times.sort((p, q) => p - q)[count >> 1];
      },
    };
  }

  function lose(): void {
    if (!alive) return;
    dispose();
    hooks.onLost();
  }

  function dispose(): void {
    if (!alive) return;
    alive = false;
    ready = false;
    abort.abort();
    /* Pictures that came as it was torn down are let go. */
    loaded.then((bitmaps) => bitmaps.forEach((b) => b.close())).catch(() => {});
    linked.catch(() => {});
    cancelAnimationFrame(raf);
    raf = 0;
    sight.disconnect();
    resized.disconnect();
    page.disconnect();
    canvas.removeEventListener("webglcontextlost", onContextLost);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("scroll", onScroll);
    if (process.env.NODE_ENV !== "production") delete handle().__kaviBloom;
    if (gl.isContextLost()) return;
    current?.dispose();
    gl.deleteTexture(frames);
    gl.deleteTexture(flow);
    gl.deleteTexture(shape);
    gl.deleteVertexArray(vao);
    gl.deleteProgram(program);
    for (const shader of shaders) gl.deleteShader(shader);
  }

  return {
    hand,
    lift() {
      current?.field.lift();
      wake();
    },
    dispose,
  };
}

/** The breath: two sines a golden ratio apart, −1 to 1, never the same
 *  twice. */
function breathAt(seconds: number): number {
  const w = (2 * Math.PI) / BLOOM_BREATH.period;
  return (Math.sin(w * seconds) + 0.6 * Math.sin((w / BLOOM_BREATH.ratio) * seconds + 1.3)) / 1.6;
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

/** The development handle's home. */
function handle(): { __kaviBloom?: Record<string, unknown> } {
  return window as unknown as { __kaviBloom?: Record<string, unknown> };
}
