/**
 * ─── The ink · its engine ───
 *
 * A title condensing out of ink (motion.ts INK, optics.ts INK_LOOK). ITS OWN
 * CHUNK, asked for before a title needs it (title.ts prepareInk): nothing
 * here is in a page's first script.
 *
 * ONE CONTEXT, ONE CANVAS, LAID IN THE TITLE THAT IS ARRIVING. A canvas a
 * title would be a WebGL context a title, and Chrome keeps ~16 a page before
 * it takes the OLDEST away — the hero's (ui/current's rule). The canvas is
 * laid inside the title, absolute, so it scrolls with the type on the
 * compositor (one fixed to the screen and drawn from the scroll trails a
 * phone's native scroll by a frame). Titles arrive far apart down the page;
 * one that comes while another is condensing waits its turn.
 *
 * THE TYPE IS THE PAGE'S: read off it as it stands (measure.ts), drawn once
 * into a texture, the ink worked out from it every frame, and handed back:
 * over the landing's last note the page's type comes up under the canvas
 * as the canvas gives way, exactly in step (shaders/ink.ts `uHand`), both
 * written in the same frame; then the canvas is taken out and let go. The
 * page's type was there all along, transparent: read, selected and heard
 * as ever.
 *
 * READY BEFORE IT IS NEEDED: its program compiled off the main thread
 * (KHR_parallel_shader_compile: no status asked for until it says it is
 * done) and drawn once, unseen, at once (ANGLE makes a program's executable
 * on its first draw: on a title's first frame that was a hitch). Parked
 * between titles: no frame loop, the canvas 1 × 1 and out of the page.
 */

import { INK, inkSeconds } from "./motion";
import { INK_LOOK } from "./optics";
import { drawTitle, readTitle, type TitleRead } from "./measure";
import { INK_FRAG, INK_UNIFORMS, INK_VERT, type InkUniform } from "./shaders/ink";

export interface InkEngine {
  /** Condenses `title` (marked data-reveal-ink, its type waiting unseen)
   *  `at` s from now; returns what stops it (the title back as it waited). */
  condense(title: HTMLElement, at: number): () => void;
}

interface Job {
  readonly title: HTMLElement;
  /** When it may start, performance.now() ms. */
  readonly due: number;
  /** Set once it has begun: the clock's start, what it draws from. */
  start: number;
  read: TitleRead | null;
  /** The title's children that hold its type (faded in at the hand-off). */
  type: HTMLElement[];
  /** Its place in the field. */
  seed: readonly [number, number];
  /** Fonts still loading before it can be read. */
  waiting: boolean;
}

/** The engine, or null where there is no WebGL2 or the program will not
 *  link; resolved once it has drawn once. */
export function createInk(): Promise<InkEngine | null> {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("data-ink", "");
  canvas.setAttribute("aria-hidden", "true");
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext("webgl2", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: false,
  });
  if (!context) return Promise.resolve(null);
  const gl: WebGL2RenderingContext = context;

  const vao = gl.createVertexArray();
  const lattice = makeLattice(gl);
  let source = makeSource(gl);

  return linkProgram(gl, [INK_VERT, INK_FRAG], INK_UNIFORMS).then((program) => {
    if (!program) {
      gl.deleteVertexArray(vao);
      gl.deleteTexture(lattice);
      gl.deleteTexture(source);
      return null;
    }
    const at = program.at;
    let lost = false;
    const queue: Job[] = [];
    let active: Job | null = null;
    let raf = 0;
    /* Development: a held moment, s into the active title (null: its
       clock). */
    let held: number | null = null;

    const lines = new Float32Array(INK_LOOK.lines * 4);
    const begins = new Float32Array(INK_LOOK.lines);

    gl.useProgram(program.handle);
    gl.uniform1i(at.uSource, 0);
    gl.uniform1i(at.uLattice, 1);
    /* The clock's constants: the same for every title. */
    gl.uniform1f(at.uLead, INK.lead);
    gl.uniform1f(at.uJitter, INK.jitter);
    gl.uniform1f(at.uSeconds, INK.seconds);
    gl.uniform4f(at.uCurve, ...INK.curve.points);

    /** One draw of the active title at `t` s into it, `hand` of the page's
     *  type under it. */
    function render(job: Job | null, t: number, hand: number): void {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(program!.handle);
      gl.bindVertexArray(vao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, source);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, lattice);
      gl.uniform2f(at.uSize, canvas.width, canvas.height);
      const read = job?.read;
      if (read) {
        const ratio = read.ratio;
        const toX = (x: number) => (x - read.box.left) * ratio;
        const toY = (y: number) => canvas.height - (y - read.box.top) * ratio;
        const first = read.lines[0];
        gl.uniform2f(at.uOrigin, toX(first.left), toY(first.bottom));
        gl.uniform1f(at.uEm, read.em * ratio);
        gl.uniform1f(at.uFieldEm, Math.max(read.em, INK_LOOK.fieldEm) * ratio);
        gl.uniform2f(at.uSeed, job.seed[0], job.seed[1]);
        read.lines.forEach((line, k) => {
          lines.set([toX(line.left), toY(line.bottom), toX(line.right), toY(line.top)], k * 4);
          begins[k] = k * INK.stagger;
        });
        gl.uniform1i(at.uLines, read.lines.length);
      } else {
        gl.uniform2f(at.uOrigin, 0, 0);
        gl.uniform1f(at.uEm, 1);
        gl.uniform1f(at.uFieldEm, 1);
        gl.uniform2f(at.uSeed, 0, 0);
        begins[0] = 0;
        lines.set([0, 0, 1, 1], 0);
        gl.uniform1i(at.uLines, 1);
      }
      gl.uniform4fv(at.uLine, lines);
      gl.uniform1fv(at.uBegin, begins);
      gl.uniform1f(at.uTime, Math.max(0, t));
      gl.uniform1f(at.uHand, hand);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    /* The executable made now, at one unseen draw (mid-way, every path of
       it run), not on a title's first frame. */
    render(null, INK.seconds * 0.3, 0);
    gl.flush();

    /** The title whole, the page's own: the canvas out and let go. */
    function land(job: Job): void {
      for (const el of job.type) {
        el.style.opacity = "";
        el.style.willChange = "";
      }
      job.title.setAttribute("data-reveal-ink", "landed");
      if (active === job) {
        active = null;
        canvas.remove();
        canvas.width = 1;
        canvas.height = 1;
        /* Its levels let go with it: a texture made anew, not level 0 set
           to a pixel under the title's old levels. */
        gl.deleteTexture(source);
        source = makeSource(gl);
      }
    }

    /** Begins a due job: read the title, its type into the texture, the
     *  canvas laid in it. False while its fonts are loading. */
    function begin(job: Job, now: number): boolean {
      const read = readTitle(job.title);
      if (!read) {
        land(job);
        return true;
      }
      /* The type drawn in its own faces, or not at all: a face still coming
         would draw the fallback and hand over to another shape. */
      if (!read.fonts.every((font) => document.fonts.check(font))) {
        if (!job.waiting) {
          job.waiting = true;
          Promise.all(read.fonts.map((font) => document.fonts.load(font))).then(
            () => {
              job.waiting = false;
              request();
            },
            () => {
              job.waiting = false;
              request();
            },
          );
        }
        return false;
      }
      /* Not on the screen as it begins (a page opened on a section further
         down): it is simply there. */
      const box = read.box;
      if (box.top + box.height < 0 || box.top > window.innerHeight || box.left > window.innerWidth || box.left + box.width < 0) {
        land(job);
        return true;
      }
      const drawn = drawTitle(read);
      if (!drawn) {
        land(job);
        return true;
      }
      gl.bindTexture(gl.TEXTURE_2D, source);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawn);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      /* Its levels, once: the ink's diffusion is read from them. */
      gl.generateMipmap(gl.TEXTURE_2D);
      canvas.width = drawn.width;
      canvas.height = drawn.height;
      /* The type's raster is the texture's now. */
      drawn.width = 0;
      drawn.height = 0;

      const style = canvas.style;
      style.left = `${read.inTitle.left}px`;
      style.top = `${read.inTitle.top}px`;
      style.width = `${read.box.width}px`;
      style.height = `${read.box.height}px`;
      job.title.append(canvas);
      job.read = read;
      job.type = Array.from(job.title.children).filter((el): el is HTMLElement => el instanceof HTMLElement && el !== canvas);
      job.start = now;
      active = job;
      return true;
    }

    function frame(now: number): void {
      raf = 0;
      if (lost) return;
      if (!active) {
        const next = queue[0];
        if (next && now >= next.due && !next.waiting) {
          if (begin(next, now)) queue.shift();
        }
      }
      const job = active;
      if (job) {
        const t = held ?? (now - job.start) / 1000;
        const end = inkSeconds(job.read!.lines.length);
        const hand = Math.min(1, Math.max(0, (t - (end - INK.handOff)) / INK.handOff));
        if (t >= end && held === null) land(job);
        else {
          /* The page's type under the canvas, written in the frame the canvas
             is drawn: one commit, so the two never part. */
          for (const el of job.type) {
            el.style.willChange = hand > 0 ? "opacity" : "";
            el.style.opacity = hand > 0 ? String(hand) : "";
          }
          render(job, t, hand);
        }
      }
      if (active || queue.length) request();
    }

    function request(): void {
      if (!raf && !lost) raf = requestAnimationFrame(frame);
    }

    /* A window made wider or narrower mid-way: the type has moved under the
       canvas, and is whole at once. Only the width: a phone's bar sliding
       away as the visitor scrolls changes the height and nothing here. */
    let width = window.innerWidth;
    window.addEventListener("resize", () => {
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      if (active) land(active);
    });

    canvas.addEventListener("webglcontextlost", () => {
      lost = true;
      cancelAnimationFrame(raf);
      raf = 0;
      if (active) land(active);
      for (const job of queue.splice(0)) land(job);
    });

    const engine: InkEngine = {
      condense(title, at) {
        const job: Job = {
          title,
          due: performance.now() + Math.max(0, at) * 1000,
          start: 0,
          read: null,
          type: [],
          seed: seedOf(title.textContent ?? ""),
          waiting: false,
        };
        if (lost) {
          land(job);
          return () => {};
        }
        queue.push(job);
        request();
        return () => {
          const waiting = queue.indexOf(job);
          if (waiting >= 0) queue.splice(waiting, 1);
          if (active === job) {
            land(job);
            /* Stopped, not landed: the title waits again. */
            title.setAttribute("data-reveal-ink", "");
          }
        };
      },
    };

    if (process.env.NODE_ENV !== "production") {
      /* Development: `replay(selector)` condenses a title again from its
         start; `hold(seconds)` holds the active one there for a capture,
         null lets it run. */
      (window as unknown as { __kaviInk?: unknown }).__kaviInk = {
        replay(selector: string, at = 0) {
          const title = document.querySelector<HTMLElement>(selector);
          if (!title) return false;
          if (active?.title === title) land(active);
          title.setAttribute("data-reveal-ink", "");
          engine.condense(title, at);
          return true;
        },
        hold(seconds: number | null) {
          held = seconds;
          request();
        },
        state: () => ({ active: active?.title ?? null, queued: queue.length, lost, held }),
      };
    }

    return engine;
  });
}

/** A title's own place in the field, from its words: the same ink for the
 *  same title on every visit, another for each title. */
function seedOf(text: string): readonly [number, number] {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h >>>= 0;
  return [17 + (h % 997) * 0.173, 23 + ((h >>> 10) % 991) * 0.131];
}

interface LinkedProgram {
  readonly handle: WebGLProgram;
  readonly at: Record<InkUniform, WebGLUniformLocation | null>;
}

/** Linked off the main thread where the driver can; null if it will not. */
function linkProgram(
  gl: WebGL2RenderingContext,
  sources: readonly [vertex: string, fragment: string],
  uniforms: readonly InkUniform[],
): Promise<LinkedProgram | null> {
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const handle = gl.createProgram();
  const shaders = [gl.createShader(gl.VERTEX_SHADER), gl.createShader(gl.FRAGMENT_SHADER)];
  if (!handle || !shaders[0] || !shaders[1]) return Promise.resolve(null);
  shaders.forEach((shader, k) => {
    gl.shaderSource(shader!, sources[k]);
    gl.compileShader(shader!);
    gl.attachShader(handle, shader!);
  });
  gl.linkProgram(handle);
  return new Promise((resolve) => {
    const check = () => {
      if (gl.isContextLost()) return resolve(null);
      if (parallel && !gl.getProgramParameter(handle, parallel.COMPLETION_STATUS_KHR)) {
        requestAnimationFrame(check);
        return;
      }
      const linked = gl.getProgramParameter(handle, gl.LINK_STATUS) as boolean;
      /* The shaders are the program's now: let go either way. */
      for (const shader of shaders) {
        gl.detachShader(handle, shader!);
        gl.deleteShader(shader);
      }
      if (!linked) {
        if (process.env.NODE_ENV !== "production") console.error("ink:", gl.getProgramInfoLog(handle));
        gl.deleteProgram(handle);
        return resolve(null);
      }
      const at = {} as Record<InkUniform, WebGLUniformLocation | null>;
      for (const name of uniforms) at[name] = gl.getUniformLocation(handle, name);
      resolve({ handle, at });
    };
    requestAnimationFrame(check);
  });
}

/** The title's type: premultiplied, its levels the ink's diffusion
 *  (trilinear), a transparent pixel until a title is drawn into it. */
function makeSource(gl: WebGL2RenderingContext): WebGLTexture | null {
  const tex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  return tex;
}

/** One random value a cell, seeded: the same ink on every visit. R8, REPEAT,
 *  LINEAR (the read between cells is the noise's own blend). */
function makeLattice(gl: WebGL2RenderingContext): WebGLTexture | null {
  const n = INK_LOOK.lattice;
  const data = new Uint8Array(n * n);
  let s = 0x1c0de >>> 0;
  for (let i = 0; i < data.length; i += 4) {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    const v = (t ^ (t >>> 14)) >>> 0;
    data[i] = v & 255;
    data[i + 1] = (v >>> 8) & 255;
    data[i + 2] = (v >>> 16) & 255;
    data[i + 3] = v >>> 24;
  }
  const tex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, n, n, 0, gl.RED, gl.UNSIGNED_BYTE, data);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  gl.activeTexture(gl.TEXTURE0);
  return tex;
}
