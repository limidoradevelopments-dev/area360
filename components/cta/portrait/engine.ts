/**
 * ─── Portrait · the engine ───
 *
 * The closing section's portrait, dissolving and never still: the user's
 * study (shaders/portrait.ts) drawn over the section, the footer and the
 * end of the section before, in one program and one texture. Loaded only
 * as the visitor nears it (PortraitStage): nothing here is in the page's
 * first script.
 *
 * A CANVAS THE PICTURE'S HEIGHT, DRAWN ONLY WHERE IT IS SEEN. It lies in the
 * page and scrolls with it on the compositor, so the words over it and the
 * picture under them never part (a canvas fixed to the screen and redrawn
 * from the scroll trails a phone's native scroll by a frame). Each frame
 * draws the strip on the screen and a little past it (PORTRAIT_RENDER
 * margin); the rest KEEPS WHAT IT LAST HELD (`preserveDrawingBuffer`), so a
 * flick scrolls onto a picture a moment old, never onto a blank.
 *
 * WHERE THE PICTURE STANDS IS THE STYLESHEET'S (cta.css: the portrait's
 * box): read on a resize, never worked out here.
 *
 * THE FRAME BREAK OF "BOOK A CALL" (ui/FrameBreak) is drawn here, as the
 * hero's scene draws its own (hero/break): a stratum thrown across, or one
 * of the frame's other pieces round it, is this same picture worked out a
 * little to the side, over a scissored strip — nothing copied, no second
 * program. Its softness is left out: the picture
 * is already spread twenty times as far.
 *
 * THE HAND MOVES IT (2026-12-04, the user: the current over "our CTA images and
 * every image"): the portrait lies under the same water as the works'
 * pictures (ui/current/scene.ts). The scene is drawn as it always is; while
 * the water moves, what it drew is copied and laid back drawn out along it.
 * The frame break is drawn over that.
 *
 * THE PASSAGE (motion.ts PORTRAIT_PASSAGE, ../landing.ts): under the
 * process's flower it is dark; as the flower's light goes its own comes up
 * out of that dark on the landing's playhead (triggered by the scroll,
 * played by the clock), in its own place from its first light, the
 * camera's momentum exposed in it — trails of its light running back
 * toward the screen's middle by the playhead's own speed (uZoom), the
 * study's spread widened, its light round the face first — all settling as
 * the camera comes to rest; dark and drawn dark, nothing is drawn again.
 *
 * PARKED off the screen and with the tab hidden. Every listener, observer,
 * download and GPU object is let go by `dispose`, and at once if the
 * context is lost or the picture never comes.
 */

import { createSceneCurrent, type SceneCurrent } from "@/components/ui/current/scene";
import { approach } from "@/components/ui/easing";
import { FRAME_SHARD, hoversFinely, type FrameBreakFrame } from "@/components/ui/frameBreakCore";
import { FRAME_BREAK } from "@/components/ui/motion";
import { renderQuality } from "@/components/ui/renderQuality";
import { isSeen } from "@/components/ui/sight";

import { trackLanding } from "../landing";
import { landedAt, landingSpeedAt, lightAt, PORTRAIT_CLOCK, PORTRAIT_CURRENT, PORTRAIT_FOCUS, PORTRAIT_LATE, PORTRAIT_PASSAGE, PORTRAIT_PETALS, PORTRAIT_REDUCED } from "./motion";
import { PORTRAIT_BREAK, PORTRAIT_FADE, PORTRAIT_GROUND, PORTRAIT_LOOK, PORTRAIT_PICTURE, PORTRAIT_RENDER } from "./optics";
import { PORTRAIT_FRAG, PORTRAIT_VERT } from "./shaders/portrait";

const UNIFORMS = [
  "uMap", "uPortrait", "uTime", "uLook", "uFace", "uAspect", "uPetal", "uLeaf", "uNight", "uGround", "uLit", "uFade", "uSeed",
  "uShift", "uZoom", "uPart", "uLayer", "uBand", "uRim",
] as const;
type Uniform = (typeof UNIFORMS)[number];

export interface PortraitScene {
  /** The hand is on the call, or has left it. */
  focus(on: boolean): void;
  /** The hand's way over it, the screen's px; or that it has left. */
  hand(x: number, y: number): void;
  lift(): void;
  /** Whether it can draw a frame break now. */
  readonly canBreak: boolean;
  dispose(): void;
}

export interface PortraitParts {
  readonly canvas: HTMLCanvasElement;
  /** What the canvas covers. */
  readonly stage: HTMLElement;
  /** Where the picture stands in it. */
  readonly portrait: HTMLElement;
  /** The section itself, whose top the stage rises over. */
  readonly section: HTMLElement;
  /** The picture. */
  readonly src: string;
  /** The page's black, 0 to 1. */
  readonly night: number;
}

export interface PortraitHooks {
  /** Its first frame is drawn (all night still: the arrival lights it). */
  onReady(): void;
  /** There will be no scene: the still stands in. */
  onLost(): void;
  /** The frame break to draw now, or null (ui/frameBreakCore). */
  readBreak(): FrameBreakFrame | null;
}

/** Starts it. `calm`: the picture holds still and only fades up. */
export function createPortraitScene(parts: PortraitParts, hooks: PortraitHooks, calm: boolean): PortraitScene {
  const { canvas, stage, portrait, section } = parts;
  const none: PortraitScene = { focus: () => {}, hand: () => {}, lift: () => {}, canBreak: false, dispose: () => {} };
  const context = canvas.getContext("webgl2", {
    alpha: false,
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

  /* ── The program, compiled off the main thread where the driver can: no
     status is asked for until it says it is done (the hero's rule: stage/
     gl.ts). ── */
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const program = gl.createProgram();
  const shaders = [gl.createShader(gl.VERTEX_SHADER), gl.createShader(gl.FRAGMENT_SHADER)];
  [PORTRAIT_VERT, PORTRAIT_FRAG].forEach((source, k) => {
    const shader = shaders[k];
    if (!program || !shader) return;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  });
  if (program) gl.linkProgram(program);
  const vao = gl.createVertexArray();
  let picture: WebGLTexture | null = null;
  const at = {} as Record<Uniform, WebGLUniformLocation | null>;

  const linked = new Promise<void>((resolve, reject) => {
    const check = () => {
      if (!alive) return;
      if (parallel && program && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR) && !gl.isContextLost()) {
        requestAnimationFrame(check);
        return;
      }
      if (program && gl.getProgramParameter(program, gl.LINK_STATUS)) resolve();
      else reject(new Error(`portrait: ${shaders.map((s) => (s ? gl.getShaderInfoLog(s) : "")).join(" ")}`));
    };
    requestAnimationFrame(check);
  });

  const loaded = fetch(parts.src, { signal: abort.signal })
    .then((response) => {
      if (!response.ok) throw new Error(`portrait: ${response.status}`);
      return response.blob();
    })
    .then((blob) => createImageBitmap(blob, { colorSpaceConversion: "none", premultiplyAlpha: "none" }));

  /* ── The picture's place, in the canvas's CSS px ── */
  let cssW = 1;
  let cssH = 1;
  let scale = 1;
  const map = new Float32Array(4);
  let rise = 0;
  let pictureW = 1;
  let pictureH = 1;
  let pictureLeft = 0;
  let pictureTop = 0;
  let dirty = true;

  function place(): void {
    const box = stage.getBoundingClientRect();
    const image = portrait.getBoundingClientRect();
    cssW = Math.max(1, box.width);
    cssH = Math.max(1, box.height);
    pictureW = Math.max(1, image.width);
    pictureH = Math.max(1, image.height);
    pictureLeft = image.left - box.left;
    pictureTop = image.top - box.top;
    /* Its reach over the call's frame (cta.css): what it fades in over,
       above where the call's room begins. */
    rise = Math.max(0, (stage.parentElement ?? section).getBoundingClientRect().top - box.top);
    aim(box.top);

    const seen = cssW * Math.min(cssH, window.innerHeight);
    const most = PORTRAIT_RENDER.megapixels[renderQuality.current.level ?? "high"] * 1e6;
    scale = Math.min(PORTRAIT_RENDER.mostScale, Math.sqrt(most / seen));
    const w = Math.max(1, Math.round(cssW * scale));
    const h = Math.max(1, Math.round(cssH * scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    current?.size(cssW, cssH, scale);
    dirty = true;
  }

  /* Its arrival out of the process's flower, shared with the words over
     it (../landing.ts). */
  const landing = trackLanding(section.closest<HTMLElement>("[data-cta-frame]") ?? section);

  /** The study's coordinates over the canvas, its top at `boxTop` on the
   *  screen: the picture where the stylesheet lays it (never scaled: it
   *  stands in its place from its first light), and the screen's middle in
   *  the same coordinates, where its trails run back to; and what the
   *  landing makes of it, its spread and its light round the face. */
  function aim(boxTop: number): void {
    const landed = calm ? 1 : landedAt(shown);
    const cy = window.innerHeight / 2 - boxTop;
    /* The study's coordinates: mirrored, up from the foot (optics.ts). */
    map[0] = 1 + pictureLeft / pictureW;
    map[1] = 1 + (pictureTop - cssH) / pictureH;
    map[2] = -cssW / pictureW;
    map[3] = cssH / pictureH;
    middle[0] = map[0] + map[2] * 0.5;
    middle[1] = map[1] + map[3] * (1 - cy / cssH);
    spread = 1 + (PORTRAIT_PASSAGE.spread - 1) * (1 - landed);
    const [opens, open] = PORTRAIT_FADE.around.open;
    const u = Math.min(1, Math.max(0, (landed - opens) / (open - opens)));
    around = 1 - u * u * (3 - 2 * u);
  }

  /* ── The water over it, where a hand can hover ── */
  let current: SceneCurrent | null = null;
  /* Where the canvas stood on the screen at the hand's last move. */
  let wasTop = 0;

  function hand(x: number, y: number): void {
    if (!alive || !current) return;
    const box = canvas.getBoundingClientRect();
    /* The page's scroll since is not the hand's. */
    current.field.ride(0, wasTop - box.top);
    wasTop = box.top;
    current.field.hand(x - box.left, y - box.top);
  }

  /* ── The clocks ── */
  let phase: number = PORTRAIT_CLOCK.start;
  /* Its light coming up, 0 to 1 over `arrivalSeconds`: under reduced
     motion, or ready after its passage (PORTRAIT_LATE); whole otherwise. */
  let arrival = 1;
  let arrivalSeconds = 1;
  /* The landing's playhead as this frame drew it; the spread it makes
     (aim). */
  let shown = 0;
  /* The screen's middle in the study's coordinates (aim); the streak
     drawn. */
  const middle = new Float32Array(2);
  let streak = 0;
  /* How much of its light is the face's alone (aim). */
  let around = 0;
  /* Whether what is on the screen was drawn in the flower's dark. */
  let drawnDark = false;
  let spread = 1;
  let wantFocus = false;
  let focused = 0;
  const petals = new Float32Array(12);
  const leaves = new Float32Array(6);
  PORTRAIT_PETALS.forEach(({ radius, opacity }, k) => leaves.set([radius, opacity], k * 2));

  /* Each petal where it has fallen to (the study's petalPose). */
  function posePetals(): void {
    PORTRAIT_PETALS.forEach(({ seed, start, period, lane }, k) => {
      const turns = (phase - start) / period;
      const turn = Math.floor(turns);
      const progress = (turns - turn) / 0.75;
      const o = k * 4;
      if (turns < 0 || progress > 1) {
        petals.fill(-4, o, o + 4);
        return;
      }
      const draw = Math.sin(seed + turn * 19.17) * 417.31;
      const variation = draw - Math.floor(draw);
      const about = seed + variation * 6.283;
      const sway = Math.sin(progress * 7 + about);
      petals[o] = lane + 0.12 * (variation - 0.5) + 0.025 * sway;
      petals[o + 1] = 1.035 - 1.07 * progress + 0.003 * Math.sin(progress * 14 + about);
      petals[o + 2] = 0.2 + 0.55 * sway;
      petals[o + 3] = Math.cos(progress * 10 + about);
    });
  }

  /* ── Drawing ── */
  function setLook(): void {
    /* Out of the flower's dark as the passage has it (reduced motion: a
       dissolve, lit whole under it), and up on the tide if it came late. */
    const lit = calm ? arrival : PORTRAIT_LATE.light(arrival) * lightAt(shown);
    const f = focused;
    const toward = (share: number) => 1 + (share - 1) * f;
    gl.uniform4f(
      at.uLook,
      PORTRAIT_LOOK.dissolve * toward(PORTRAIT_FOCUS.dissolve),
      PORTRAIT_LOOK.blur * toward(PORTRAIT_FOCUS.blur) * spread,
      PORTRAIT_LOOK.reach * toward(PORTRAIT_FOCUS.reach),
      PORTRAIT_LOOK.light,
    );
    gl.uniform1f(at.uLit, lit);
  }

  /** The strip of the canvas from `top` to `bottom`, CSS px down it. */
  function draw(top: number, bottom: number): void {
    const y0 = Math.max(0, Math.floor((cssH - bottom) * scale));
    const y1 = Math.min(canvas.height, Math.ceil((cssH - top) * scale));
    if (y1 <= y0) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.scissor(0, y0, canvas.width, y1 - y0);
    gl.uniform4fv(at.uMap, map);
    gl.uniform1f(at.uTime, phase);
    setLook();
    gl.uniform4fv(at.uPetal, petals);
    gl.uniform4f(at.uFade, PORTRAIT_FADE.side, PORTRAIT_FADE.top, PORTRAIT_FADE.foot, Math.max(rise / cssH, 1e-4));
    gl.uniform1f(at.uSeed, calm ? 0 : (phase * 61.7) % 97);
    gl.uniform1i(at.uPart, 0);
    gl.uniform3f(at.uShift, 0, 0, 1);
    gl.uniform4f(at.uZoom, middle[0], middle[1], calm ? 0 : streak, around);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** The call's frame break over the frame just drawn, the canvas's top
   *  left at (`left`, `top`) on the screen. */
  function drawBreak(f: FrameBreakFrame, left: number, top: number): void {
    const x = (f.left - left) * scale;
    const w = f.width * scale;
    const h = f.height * scale;
    const foot = canvas.height - (f.top - top) * scale - h;
    if (x + w <= 0 || x >= canvas.width || foot + h <= 0 || foot >= canvas.height) return;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform4f(at.uLayer, x, foot, w, h);
    const strip = (from: number, to: number) => {
      const y0 = Math.max(0, Math.round(foot + h - to));
      const y1 = Math.min(canvas.height, Math.round(foot + h - from));
      const x0 = Math.max(0, Math.floor(x));
      const x1 = Math.min(canvas.width, Math.ceil(x + w));
      if (y1 <= y0 || x1 <= x0) return false;
      gl.scissor(x0, y0, x1 - x0, y1 - y0);
      return true;
    };
    const cuts = [0, f.cuts[0] * scale, f.cuts[1] * scale, h];
    gl.uniform1i(at.uPart, 1);
    for (let i = 0; i < 3; i += 1) {
      if (cuts[i + 1] - cuts[i] < 0.5 || !strip(cuts[i], cuts[i + 1])) continue;
      gl.uniform3f(at.uShift, f.shift[i] / pictureW, 0, 1);
      gl.uniform4f(at.uBand, f.span[2 * i], 1 - f.span[2 * i + 1], PORTRAIT_BREAK.feather, 0);
      /* The outer two come in from the layer's top and foot. */
      const over = PORTRAIT_BREAK.fade * (cuts[i + 1] - cuts[i]);
      if (i === 0) gl.uniform2f(at.uRim, foot + h, -1 / over);
      else if (i === 2) gl.uniform2f(at.uRim, foot, 1 / over);
      else gl.uniform2f(at.uRim, -1, 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (f.echoLight > 0.004 && strip(0, h)) {
      gl.uniform1i(at.uPart, 2);
      gl.uniform3f(at.uShift, f.echoShift / pictureW, 0, 1);
      gl.uniform4f(at.uBand, 0, 1, 1, f.echoLight);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    /* The frame's other pieces: each a strip of its own, whole to its top
       and foot. */
    gl.uniform1i(at.uPart, 1);
    gl.uniform4f(at.uBand, 0, 1, FRAME_BREAK.shards.feather, 0);
    gl.uniform2f(at.uRim, -1, 1);
    for (let j = 0; j < f.shardCount; j += 1) {
      const o = j * FRAME_SHARD;
      const wide = f.shards[o + 2] * scale;
      const tall = f.shards[o + 3] * scale;
      const px = (f.shards[o] - left) * scale;
      const py = canvas.height - (f.shards[o + 1] - top) * scale - tall;
      const x0 = Math.max(0, Math.floor(px));
      const x1 = Math.min(canvas.width, Math.ceil(px + wide));
      const y0 = Math.max(0, Math.round(py));
      const y1 = Math.min(canvas.height, Math.round(py + tall));
      if (x1 <= x0 || y1 <= y0) continue;
      gl.scissor(x0, y0, x1 - x0, y1 - y0);
      gl.uniform4f(at.uLayer, px, py, wide, tall);
      gl.uniform3f(at.uShift, f.shards[o + 4] / pictureW, f.shards[o + 5] / pictureH, f.shards[o + 6]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND);
  }

  /* ── The loop ── */
  let raf = 0;
  let last = 0;
  let seen = false;
  /* How much later than the rate asks a frame may come and still be drawn:
     a display's frames are never exactly even. */
  const apart = 1000 / PORTRAIT_CLOCK.fps - 4;

  function frame(now: number): void {
    raf = 0;
    if (!alive || !ready || !seen || document.hidden) {
      last = 0;
      return;
    }
    if (last && now - last < apart) {
      raf = requestAnimationFrame(frame);
      return;
    }
    const seconds = last ? Math.min((now - last) / 1000, PORTRAIT_CLOCK.longest) : 0;
    last = now;
    if (!calm) {
      phase += seconds * PORTRAIT_CLOCK.speed;
      posePetals();
    }
    focused = approach(focused, wantFocus && !calm ? 1 : 0, wantFocus ? PORTRAIT_FOCUS.come : PORTRAIT_FOCUS.go, seconds);

    const box = canvas.getBoundingClientRect();
    const screen = window.innerHeight;
    /* Where its arrival stands this frame, on the clock. */
    shown = landing.at(now);
    aim(box.top);
    streak = calm ? 0 : streakAt(shown, landing.pace());
    if (arrival < 1) {
      arrival = Math.min(1, arrival + seconds / arrivalSeconds);
      dirty = true;
    }
    const margin = screen * PORTRAIT_RENDER.margin;
    /* In the flower's dark and drawn dark: nothing to see, nothing drawn
       (the whole of it once it lights: the strip on the screen may be
       stale). The water stirs nothing in the dark. */
    const dark = !calm && shown <= 0;
    if (dark && drawnDark) {
      dirty = true;
      raf = requestAnimationFrame(frame);
      return;
    }
    drawnDark = dark;
    /* Standing still: the whole of it, when it changes. */
    if (calm) {
      if (dirty) draw(0, cssH);
    } else draw(-box.top - margin, screen - box.top + margin);
    dirty = false;
    if (current?.field.update(seconds)) {
      current.draw(-box.top - margin, screen - box.top + margin, (phase * 37.3) % 97);
      gl.useProgram(program);
    }
    const broken = calm ? null : hooks.readBreak();
    if (broken) drawBreak(broken, box.left, box.top);
    /* Standing still and up: nothing left to draw. */
    if (calm && arrival >= 1) {
      last = 0;
      return;
    }
    raf = requestAnimationFrame(frame);
  }

  function wake(): void {
    if (alive && ready && seen && !document.hidden && !raf) raf = requestAnimationFrame(frame);
  }

  /* ── Listening ── */
  const sight = new IntersectionObserver((entries) => {
    seen = isSeen(entries);
    wake();
  });
  const resized = new ResizeObserver(() => {
    place();
    if (!ready) return;
    /* A canvas sized again is blank: drawn now, before it is shown. */
    draw(0, cssH);
    wake();
  });
  const onVisibility = () => wake();
  const onContextLost = () => lose();
  sight.observe(stage);
  canvas.addEventListener("webglcontextlost", onContextLost);
  document.addEventListener("visibilitychange", onVisibility);

  Promise.all([linked, loaded]).then(
    ([, bitmap]) => {
      if (!alive || !program) {
        bitmap.close();
        return;
      }
      for (const name of UNIFORMS) at[name] = gl.getUniformLocation(program, name);
      picture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, picture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, bitmap);
      bitmap.close();
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      /* One program, one texture, one vertex array, for good. */
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.enable(gl.SCISSOR_TEST);
      const { face, aspect } = PORTRAIT_PICTURE;
      gl.uniform1i(at.uPortrait, 0);
      gl.uniform4f(at.uFace, face.x, face.y, face.w, face.h);
      gl.uniform1f(at.uAspect, aspect);
      gl.uniform2fv(at.uLeaf, leaves);
      gl.uniform1f(at.uNight, parts.night);
      gl.uniform2f(at.uGround, PORTRAIT_GROUND.level, PORTRAIT_GROUND.knee);
      place();
      posePetals();
      ready = true;
      if (calm || landing.at() > 0) {
        arrival = 0;
        arrivalSeconds = calm ? PORTRAIT_REDUCED.fadeSeconds : PORTRAIT_LATE.seconds;
      }
      /* Its first frame: Direct3D makes the program's executable on this
         draw (the night, if it comes up late). */
      draw(0, cssH);
      hooks.onReady();
      resized.observe(stage);
      wake();
      if (calm || !hoversFinely()) return;
      current = createSceneCurrent(gl, PORTRAIT_CURRENT, parts.night, () => {
        if (!alive || !current) return;
        current.warm();
        gl.useProgram(program);
      });
      current.size(cssW, cssH, scale);
      /* (Making its textures left another bound.) */
      gl.bindTexture(gl.TEXTURE_2D, picture);
    },
    (error: unknown) => {
      if (!alive) return;
      if (process.env.NODE_ENV !== "production") console.error(error);
      lose();
    },
  );

  if (process.env.NODE_ENV !== "production") {
    handle().__kaviCta = {
      state: () => ({ ready, seen, phase, arrival, focused, scale, canvas: [canvas.width, canvas.height], rise, landing: shown, streak, map: Array.from(map) }),
      /** Draws the whole canvas `seconds` after its first frame, at a
       *  focus (0 to 1), `through` its landing (0 to 1, ../landing.ts,
       *  as if arriving at its pace; null: where it stands), and holds the
       *  loop off it (a capture). */
      hold(seconds = 0, focus = 0, through: number | null = null) {
        seen = false;
        cancelAnimationFrame(raf);
        raf = 0;
        phase = PORTRAIT_CLOCK.start + seconds * PORTRAIT_CLOCK.speed;
        arrival = 1;
        focused = focus;
        shown = through ?? landing.at();
        aim(canvas.getBoundingClientRect().top);
        streak = calm ? 0 : streakAt(shown, 1);
        posePetals();
        draw(0, cssH);
      },
      /** A hand across the screen, from and to as shares of it, over
       *  `seconds`, held there over the held picture (a capture). */
      stroke(from: [number, number], to: [number, number], seconds = 0.4, after = 0) {
        if (!current) return;
        const box = canvas.getBoundingClientRect();
        const { field } = current;
        const step = 1 / 120;
        const point = (t: number) => field.hand((from[0] + (to[0] - from[0]) * t) * window.innerWidth - box.left, (from[1] + (to[1] - from[1]) * t) * window.innerHeight - box.top);
        field.clear();
        point(0);
        for (let t = 0; t < seconds; t += step) {
          point(Math.min(1, (t + step) / seconds));
          field.update(step);
        }
        field.lift();
        for (let t = 0; t < after; t += step) field.update(step);
        draw(0, cssH);
        current.draw(0, cssH, 0);
        gl.useProgram(program);
      },
      /** Lets the clocks run again. */
      run() {
        seen = true;
        wake();
      },
      /** GPU ms a frame over the strip on the screen, waited for to the end
       *  (a one-pixel read), the median of `frames`. */
      time(frames = 60) {
        const pixel = new Uint8Array(4);
        const box = canvas.getBoundingClientRect();
        const margin = window.innerHeight * PORTRAIT_RENDER.margin;
        const times: number[] = [];
        for (let k = 0; k < frames; k += 1) {
          const from = performance.now();
          draw(-box.top - margin, window.innerHeight - box.top + margin);
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
          times.push(performance.now() - from);
        }
        return times.sort((p, q) => p - q)[frames >> 1];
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
    /* A picture that came as it was torn down is let go. */
    loaded.then((bitmap) => bitmap.close()).catch(() => {});
    linked.catch(() => {});
    cancelAnimationFrame(raf);
    raf = 0;
    sight.disconnect();
    resized.disconnect();
    landing.dispose();
    canvas.removeEventListener("webglcontextlost", onContextLost);
    document.removeEventListener("visibilitychange", onVisibility);
    if (process.env.NODE_ENV !== "production") delete handle().__kaviCta;
    if (gl.isContextLost()) return;
    current?.dispose();
    gl.deleteTexture(picture);
    gl.deleteVertexArray(vao);
    gl.deleteProgram(program);
    for (const shader of shaders) gl.deleteShader(shader);
  }

  return {
    focus(on) {
      wantFocus = on;
      wake();
    },
    hand,
    lift() {
      current?.field.lift();
    },
    get canBreak() {
      return alive && ready;
    },
    dispose,
  };
}

/** Its motion blur with the landing at `at` and its playhead at `pace`
 *  of its arriving speed (negative going back): how far a point's streak
 *  reaches either way along its line to the screen's middle, a share of
 *  its way there (motion.ts PORTRAIT_PASSAGE streak). */
function streakAt(at: number, pace: number): number {
  const most = PORTRAIT_PASSAGE.streak;
  const streak = Math.min(most, most * landingSpeedAt(at) * Math.abs(pace));
  return streak < 1e-3 ? 0 : streak;
}

/** The development handle's home. */
function handle(): { __kaviCta?: Record<string, unknown> } {
  return window as unknown as { __kaviCta?: Record<string, unknown> };
}
