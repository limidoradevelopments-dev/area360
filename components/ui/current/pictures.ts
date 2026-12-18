/**
 * ─── The current over pictures ───
 *
 * The hand over a section's pictures moves the water they lie under (field.ts,
 * motion.ts CURRENT): the works' cards and a work's own page. Loaded only for
 * a hand that can hover (a mouse, a pen: a finger's way is the scroll's),
 * once a section asks (ui/current/wake.ts): nothing here is in a page's first
 * script.
 *
 * ONE CONTEXT, ONE CANVAS, LAID WITH THE PICTURE THE HAND IS ON. A canvas a
 * picture would be a WebGL context a picture, and Chrome keeps ~16 a page
 * before it takes the OLDEST away — the hero's. So one canvas moves to the
 * picture the hand comes to, and goes with it on the compositor — the card
 * floating, rising, the page scrolling (a canvas fixed to the screen and
 * drawn from the scroll would trail it by a frame). What the hand left on
 * the last picture is copied once into a plain canvas there and fades
 * (CURRENT.handOff) while the next takes the canvas.
 *
 * THE FRAME IS TAKEN WITH ITS PICTURE (2026-11-29, the user, of the effect
 * before this one: "treat this as a full frame image … the edges, the boxes
 * also need to react"): the canvas is laid in the picture's STAGE, outside
 * the frame's clip, over the frame and as far round it as a streak can
 * reach; and the hand moves the water from a little before it is on the
 * picture until a little after it has left.
 *
 * THE PICTURES ARE ON THE GPU BEFORE THE HAND IS ON THEM: each as it comes
 * near the screen (CURRENT_LOAD.near), and the one the hand comes nearest,
 * read off the main thread (decoder.ts); the last few kept, so going from one
 * card to the next and back waits for nothing. (One was kept at first: every
 * card the hand came to began with a wait.) Until it is there the water is
 * still.
 *
 * PARKED: a frame is drawn only while the water moves. Off the screen or with
 * the tab hidden, nothing.
 */

import { printPx } from "../scale";
import { isSeen } from "../sight";

import { createDecoder } from "./decoder";
import { CurrentField } from "./field";
import { CURRENT, CURRENT_LOAD } from "./motion";
import { CURRENT_LOOK } from "./optics";
import { FieldTexture, makeProgram } from "./program";
import { CURRENT_VERT } from "./shaders/current";
import { PICTURE_FRAG, PICTURE_UNIFORMS } from "./shaders/picture";

/** Where a section's pictures are found: selectors for the frame the hand
 *  moves (the picture's box, which clips it), the stage the canvas is laid
 *  in (an ancestor of the frame, positioned, not clipping: the canvas reaches
 *  past the frame) and the picture, looked for inside the frame. */
export interface PictureHooks {
  readonly frame: string;
  readonly stage: string;
  readonly image: string;
}

/** The canvas's device pixels a CSS px, at most (past 2 a streak is no finer
 *  to the eye), and in all. */
const MOST_DPR = 2;
const MOST_PIXELS = 5e6;
/** A picture is uploaded no larger than this a side, and this many are kept:
 *  as many as a screen shows at once (~5 MB each at 1920, with its levels). */
const MOST_TEXTURE = 2048;
const MOST_KEPT = 3;
/** An empty frame's grain: a tiling field this many texels a side (the
 *  shader's 256). */
const GRAIN = 256;
/** How long a read's footprint may be along the way, against its width: past
 *  it the browser's GPU reads a softer level, under the streak's own. */
const MOST_ANISOTROPY = 4;

/** Starts it on `root`'s pictures; returns what stops it: every listener,
 *  observer and GPU object let go. */
export function startCurrent(root: HTMLElement, hooks: PictureHooks): () => void {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("data-current", "");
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
  /* No WebGL2: the pictures are simply the pictures. */
  if (!context) return () => {};
  const gl: WebGL2RenderingContext = context;

  let alive = true;
  const field = new CurrentField();
  const fieldTexture = new FieldTexture(gl);
  const vao = gl.createVertexArray();
  const grain = makeGrain(gl);
  const anisotropic = gl.getExtension("EXT_texture_filter_anisotropic");
  const anisotropy = anisotropic ? Math.min(MOST_ANISOTROPY, gl.getParameter(anisotropic.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number) : 1;
  const program = makeProgram(gl, [CURRENT_VERT, PICTURE_FRAG], PICTURE_UNIFORMS, () => {
    /* Its executable at one unseen draw (ANGLE makes a program's on its
       first: on the hand's first move, that was a hitch). */
    if (!alive || !program) return;
    render(true);
    request();
  });

  /* ── The picture the hand is on ── */
  let media: HTMLElement | null = null;
  let stage: HTMLElement | null = null;
  let image: HTMLImageElement | null = null;
  /* The frame in the stage, how far the canvas reaches past it, its CSS
     size. */
  let margin = 0;
  let cssW = 1;
  let cssH = 1;
  let scale = 1;
  let unit = printPx();
  /* Where the frame stood on the screen at the hand's last move. */
  let wasLeft = 0;
  let wasTop = 0;

  /** How far (x, y), the screen's, is from a frame, in print units past its
   *  edge: 0 on it. */
  function away(rect: DOMRect, x: number, y: number): number {
    return Math.hypot(Math.max(rect.left - x, 0, x - rect.right), Math.max(rect.top - y, 0, y - rect.bottom)) / unit;
  }

  /** The frame nearest a place on the screen, and how far it is; `pictured`:
   *  of those that hold a picture. */
  function nearest(x: number, y: number, pictured = false): { frame: HTMLElement; rect: DOMRect; far: number } | null {
    let found: { frame: HTMLElement; rect: DOMRect; far: number } | null = null;
    for (const frame of root.querySelectorAll<HTMLElement>(hooks.frame)) {
      if (pictured && !frame.querySelector(hooks.image)) continue;
      const rect = frame.getBoundingClientRect();
      const far = away(rect, x, y);
      if (!found || far < found.far) found = { frame, rect, far };
    }
    return found;
  }

  function onMove(event: PointerEvent): void {
    if (event.pointerType === "touch" || !alive) return;
    const x = event.clientX;
    const y = event.clientY;
    const on = event.target instanceof Element ? event.target.closest<HTMLElement>(hooks.frame) : null;
    let next: HTMLElement | null = on && root.contains(on) ? on : null;
    let rect = (next ?? media)?.getBoundingClientRect();
    if (!next) {
      /* Near the one it was on, it is still on it; else the nearest, near
         enough. */
      if (media && rect && away(rect, x, y) <= CURRENT.outsidePrint) next = media;
      else {
        const other = nearest(x, y);
        if (other && other.far < CURRENT.outsidePrint) {
          next = other.frame;
          rect = other.rect;
        } else if (!field.live) {
          const ahead = nearest(x, y, true);
          if (ahead) takePicture(ahead.frame);
        }
      }
    }
    if (!next || !rect) {
      field.lift();
      return;
    }
    if (next !== media) {
      moveTo(next);
      wasLeft = rect.left;
      wasTop = rect.top;
    }
    takePicture(next);
    /* The frame may be leaning as it rises (works.css): its box on the screen
       is not its own size. */
    const across = rect.width ? cssW / rect.width : 1;
    const down = rect.height ? cssH / rect.height : 1;
    /* WHAT THE PAGE DID IS NOT THE HAND'S: the frame scrolled or floated
       since, the hand is moved with it and stirs nothing by it. */
    field.ride((wasLeft - rect.left) * across, (wasTop - rect.top) * down);
    wasLeft = rect.left;
    wasTop = rect.top;
    /* Its picture still on its way: the water waits for it, or what the hand
       had already done would come in at once. */
    if (image && !kept.get(image)?.texture) {
      field.lift();
      return;
    }
    field.hand((x - rect.left) * across + margin, (y - rect.top) * down + margin);
    request();
  }

  const onLeave = (event: PointerEvent) => {
    if (event.pointerType !== "touch") field.lift();
  };

  function moveTo(target: HTMLElement): void {
    if (stage) handOff(stage);
    media = target;
    stage = target.closest<HTMLElement>(hooks.stage) ?? target.parentElement ?? target;
    stage.appendChild(canvas);
    place();
    readGrounds(target, stage);
    image = target.querySelector<HTMLImageElement>(hooks.image);
    resize.disconnect();
    resize.observe(target);
  }

  /** The canvas over the frame and as far round it as a streak can reach.
   *  FROM THE LAYOUT, not from what is seen: a card leans while it rises. */
  function place(): void {
    if (!media || !stage) return;
    unit = printPx();
    cssW = media.offsetWidth || 1;
    cssH = media.offsetHeight || 1;
    margin = Math.ceil(CURRENT.reachPrint * unit) + 2;
    const wide = cssW + 2 * margin;
    const high = cssH + 2 * margin;
    const at = within(media, stage);
    canvas.style.left = `${at.x - margin}px`;
    canvas.style.top = `${at.y - margin}px`;
    canvas.style.width = `${wide}px`;
    canvas.style.height = `${high}px`;
    scale = Math.min(window.devicePixelRatio || 1, MOST_DPR, Math.sqrt(MOST_PIXELS / (wide * high)));
    const w = Math.max(1, Math.round(wide * scale));
    const h = Math.max(1, Math.round(high * scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    field.size(wide, high, unit);
    drewLast = false;
  }

  /* ── The hand moving on: what it left here fades, a copy of it ── */
  const copies = new Set<HTMLCanvasElement>();
  function handOff(old: HTMLElement): void {
    if (field.live && canvas.width > 1) {
      /* Drawn now and copied in the same task: the canvas's buffer is the
         frame's only until the page is next composited. */
      render();
      const copy = document.createElement("canvas");
      copy.width = canvas.width;
      copy.height = canvas.height;
      copy.setAttribute("data-current", "");
      copy.setAttribute("aria-hidden", "true");
      copy.style.cssText = canvas.style.cssText;
      copy.getContext("2d")?.drawImage(canvas, 0, 0);
      old.appendChild(copy);
      copies.add(copy);
      const done = () => {
        copy.remove();
        copies.delete(copy);
      };
      copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: CURRENT.handOff * 1000, easing: "ease-out", fill: "forwards" }).finished.then(done, done);
    }
    field.clear();
    clearCanvas();
  }

  /* ── The grounds: the frame's own (the whole of one with no picture) and
     the page's round it (the stage's where it has one, a mat; else the
     night) ── */
  let card = 0.07;
  let night = 0.04;
  /* The picture in its colours (1) or its greys (0), as the page draws it. */
  let colour = 0;
  function readGrounds(target: HTMLElement, around: HTMLElement): void {
    night = parseGrey(getComputedStyle(around).backgroundColor) ?? parseGrey(getComputedStyle(document.documentElement).getPropertyValue("--color-night")) ?? night;
    card = parseGrey(getComputedStyle(target).backgroundColor) ?? night;
    colour = colourOf(target.querySelector<HTMLImageElement>(hooks.image));
  }

  /* ── The picture, as the page lays it ── */
  const map = new Float32Array(4);
  const decoder = createDecoder();
  /* The pictures on the GPU and on their way there (no texture yet), the one
     longest unasked for first. */
  const kept = new Map<HTMLImageElement, { texture: WebGLTexture | null }>();

  /** A frame's picture put on the GPU, and kept there while it is among the
   *  last asked for. */
  function takePicture(target: HTMLElement): void {
    const img = target.querySelector<HTMLImageElement>(hooks.image);
    if (!img) return;
    const held = kept.get(img);
    const taken = held ?? { texture: null };
    kept.delete(img);
    kept.set(img, taken);
    if (held) return;
    for (const [old, { texture }] of kept) {
      if (kept.size <= MOST_KEPT) break;
      /* Never the one the hand is on. */
      if (old === image || old === img) continue;
      gl.deleteTexture(texture);
      kept.delete(old);
    }
    const upload = () => {
      if (!alive || kept.get(img) !== taken || !img.naturalWidth) return;
      const fit = fitOf(img);
      const dpr = Math.min(window.devicePixelRatio || 1, MOST_DPR);
      const width = Math.max(1, Math.round(Math.min(MOST_TEXTURE, filePixels(img), fit.width * dpr)));
      const height = Math.max(1, Math.round((width * img.naturalHeight) / img.naturalWidth));
      decoder.read(img, width, height).then(
        (bitmap) => {
          if (!alive || kept.get(img) !== taken) {
            bitmap.close();
            return;
          }
          taken.texture = gl.createTexture();
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, taken.texture);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
          bitmap.close();
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          if (anisotropic) gl.texParameterf(gl.TEXTURE_2D, anisotropic.TEXTURE_MAX_ANISOTROPY_EXT, anisotropy);
          if (img === image && !field.live) render(true);
          request();
        },
        () => {
          if (kept.get(img) === taken) kept.delete(img);
        },
      );
    };
    if (img.complete) upload();
    else img.addEventListener("load", upload, { once: true });
  }

  /** The frame's CSS px → the picture's uv: in its own box, covering it or
   *  filling it. */
  function mapPicture(img: HTMLImageElement, frame: HTMLElement): Float32Array {
    const fit = fitOf(img);
    const at = within(img, frame);
    map[0] = 1 / fit.width;
    map[1] = 1 / fit.height;
    map[2] = -(at.x + (img.offsetWidth - fit.width) / 2) / fit.width;
    map[3] = -(at.y + (img.offsetHeight - fit.height) / 2) / fit.height;
    return map;
  }

  /* ── The frame ── */
  let raf = 0;
  let last = 0;
  let visible = false;
  let drewLast = false;
  /* A capture holds the water where it is (development). */
  let held = false;
  const request = () => {
    if (!raf && alive && visible && !document.hidden) raf = requestAnimationFrame(frame);
  };
  const park = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  };

  function frame(now: number): void {
    raf = 0;
    if (!alive) return;
    const seconds = last ? (now - last) / 1000 : 1 / 60;
    last = now;
    const moving = held || field.update(seconds);
    render();
    if (moving) request();
    else last = 0;
  }

  /** The canvas shows its last frame until it is drawn again: drawn clear. */
  function clearCanvas(): void {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.disable(gl.SCISSOR_TEST);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    drewLast = false;
  }

  /** Draws the canvas now: what the water has taken, over the box it has
   *  taken it in. `warm`: once, unseen, a pixel. */
  function render(warm = false): void {
    if (!program?.ready() || (!warm && !field.live && !drewLast)) return;
    clearCanvas();
    const picture = (image && kept.get(image)?.texture) ?? null;
    const hasImage = picture !== null;
    const ready = media !== null && field.live && (hasImage || !image);
    if (!ready && !warm) return;
    const w = field.window;
    const x0 = Math.max(0, Math.floor(w.x0 * field.cell * scale));
    const x1 = Math.min(canvas.width, Math.ceil(w.x1 * field.cell * scale));
    const y0 = Math.max(0, Math.floor(w.y0 * field.cell * scale));
    const y1 = Math.min(canvas.height, Math.ceil(w.y1 * field.cell * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.enable(gl.SCISSOR_TEST);
    /* The window's y is up. */
    if (ready) gl.scissor(x0, canvas.height - y1, Math.max(0, x1 - x0), Math.max(0, y1 - y0));
    else gl.scissor(0, 0, 1, 1);

    const { at } = program;
    gl.useProgram(program.handle);
    gl.bindVertexArray(vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, picture);
    gl.uniform1i(at.uImage, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, grain);
    gl.uniform1i(at.uGrain, 1);
    gl.activeTexture(gl.TEXTURE2);
    fieldTexture.send(field, at.uGrid);
    gl.uniform1i(at.uField, 2);
    gl.uniform2f(at.uSize, cssW, cssH);
    gl.uniform1f(at.uMargin, margin);
    gl.uniform1f(at.uPx, scale);
    gl.uniform1f(at.uHigh, canvas.height);
    gl.uniform1i(at.uHasImage, hasImage ? 1 : 0);
    gl.uniform1f(at.uColour, colour);
    if (hasImage && image && media) gl.uniform4fv(at.uMap, mapPicture(image, media));
    gl.uniform1f(at.uAlong, anisotropic ? 1 : 0.5);
    gl.uniform1f(at.uCard, card);
    gl.uniform1f(at.uNight, night);
    gl.uniform1f(at.uGrainPx, (CURRENT_LOOK.surface.grain * unit) / 16);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    drewLast = true;
  }

  /* ── The scroll at rest ──
     THE CANVAS GOES TO THE PICTURE NEAREST THE HAND (the screen's middle, if
     it has not moved yet) AS THE SCROLL STOPS, not as the hand first moves:
     its buffer, its layer and its picture's first draw are a frame of 70–150
     ms, there in the middle of the first stroke (its longest frame 83 ms, 42
     with this), here while nothing moves. Laid there as the card came near,
     it was a frame of its rise. */
  let still = 0;
  let handX = -1;
  let handY = -1;
  /* Wherever on the page it is: it has not come to a picture yet. */
  const onHand = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    handX = event.clientX;
    handY = event.clientY;
  };
  const onScroll = () => {
    window.clearTimeout(still);
    still = window.setTimeout(settle, CURRENT.settle * 1000);
  };
  function settle(): void {
    if (!alive || !visible || field.live || document.hidden) return;
    const found = handX < 0 ? nearest(window.innerWidth / 2, window.innerHeight / 2) : nearest(handX, handY);
    if (!found || found.frame === media || found.rect.bottom < 0 || found.rect.top > window.innerHeight) return;
    moveTo(found.frame);
    takePicture(found.frame);
    render(true);
  }

  /* ── Listening ── */
  const onVisibility = () => {
    if (document.hidden) park();
    else request();
  };
  const sight = new IntersectionObserver((entries) => {
    visible = isSeen(entries);
    if (visible) return;
    park();
    field.clear();
    clearCanvas();
  });
  const resize = new ResizeObserver(() => {
    if (!media || (media.offsetWidth === cssW && media.offsetHeight === cssH)) return;
    place();
    request();
  });
  root.addEventListener("pointermove", onMove, { passive: true });
  root.addEventListener("pointerleave", onLeave, { passive: true });
  window.addEventListener("pointermove", onHand, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("webglcontextlost", stop);
  sight.observe(root);
  /* Each picture as it comes near the screen. */
  const near = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) if (isIntersecting && target instanceof HTMLElement) takePicture(target);
      onScroll();
    },
    { rootMargin: CURRENT_LOAD.near },
  );
  for (const frame of root.querySelectorAll<HTMLElement>(hooks.frame)) near.observe(frame);

  if (process.env.NODE_ENV !== "production") {
    handle().__kaviCurrent = {
      state: () => ({ frame: media ? Array.from(root.querySelectorAll(hooks.frame)).indexOf(media) : -1, live: field.live, window: { ...field.window }, grid: [field.cols, field.rows, field.cell], hasImage: Boolean(image && kept.get(image)?.texture), kept: kept.size, grounds: [card, night], margin, scale, most: furthest(field) }),
      /** A hand across frame `index`, from and to as shares of it (past 0–1:
       *  off its edge), over `seconds`, and then `after` seconds more without
       *  it; HELD there (a capture) until `run`. `steps`: a curve's points,
       *  a share of the frame's height it bows by. */
      stroke(index: number, from: [number, number], to: [number, number], seconds = 0.35, after = 0, bow = 0) {
        const target = root.querySelectorAll<HTMLElement>(hooks.frame)[index];
        if (!target) return;
        if (target !== media) moveTo(target);
        takePicture(target);
        field.clear();
        const step = 1 / 120;
        const point = (t: number) => {
          const x = from[0] + (to[0] - from[0]) * t;
          const y = from[1] + (to[1] - from[1]) * t + bow * Math.sin(Math.PI * t);
          field.hand(x * cssW + margin, y * cssH + margin);
        };
        point(0);
        for (let t = 0; t < seconds; t += step) {
          point(Math.min(1, (t + step) / seconds));
          field.update(step);
        }
        field.lift();
        for (let t = 0; t < after; t += step) field.update(step);
        held = true;
        render();
        request();
      },
      /** GPU ms a drawing of what is held, waited for to the end (a one-pixel
       *  read every eight, so the GPU is kept at work: idle, it runs at a
       *  fraction of its clock), the median of `frames`. */
      time(frames = 60) {
        const pixel = new Uint8Array(4);
        const times: number[] = [];
        for (let k = 0; k < frames; k += 1) {
          const from = performance.now();
          for (let n = 0; n < 8; n += 1) render();
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
          times.push((performance.now() - from) / 8);
        }
        return times.sort((p, q) => p - q)[frames >> 1];
      },
      run() {
        held = false;
        request();
      },
    };
  }

  function stop(): void {
    if (!alive) return;
    alive = false;
    decoder.dispose();
    park();
    root.removeEventListener("pointermove", onMove);
    root.removeEventListener("pointerleave", onLeave);
    window.removeEventListener("pointermove", onHand);
    window.removeEventListener("scroll", onScroll);
    window.clearTimeout(still);
    document.removeEventListener("visibilitychange", onVisibility);
    canvas.removeEventListener("webglcontextlost", stop);
    sight.disconnect();
    near.disconnect();
    resize.disconnect();
    for (const copy of copies) copy.remove();
    copies.clear();
    canvas.remove();
    if (process.env.NODE_ENV !== "production") delete handle().__kaviCurrent;
    if (gl.isContextLost()) return;
    program?.dispose();
    fieldTexture.dispose();
    gl.deleteVertexArray(vao);
    for (const { texture } of kept.values()) gl.deleteTexture(texture);
    gl.deleteTexture(grain);
  }

  return stop;
}

/** The development handle's home. */
function handle(): { __kaviCurrent?: Record<string, unknown> } {
  return window as unknown as { __kaviCurrent?: Record<string, unknown> };
}

/** The longest streak now, CSS px (development). */
function furthest(field: CurrentField): number {
  let most = 0;
  for (let k = 0; k < field.out.length; k += 2) most = Math.max(most, Math.hypot(field.out[k], field.out[k + 1]));
  return most;
}

/** Where an element lies in an ancestor's padding box, as it is laid out:
 *  whatever moves either on the screen. */
function within(element: HTMLElement, ancestor: HTMLElement): { x: number; y: number } {
  let x = 0;
  let y = 0;
  let at: HTMLElement | null = element;
  while (at && at !== ancestor) {
    x += at.offsetLeft;
    y += at.offsetTop;
    at = at.offsetParent instanceof HTMLElement ? at.offsetParent : null;
  }
  return { x, y };
}

/**
 * How many pixels across the file the picture shows: never drawn larger
 * into the texture than that. WITH A SRCSET, THE CHOSEN FILE'S OWN WIDTH
 * (its `w`): `naturalWidth` is then its width at the density the browser
 * chose — a 1280 file for a 640 px box on a 2x screen reads 640 — and would
 * have held the water's copy of it to half the screen's pixels.
 */
function filePixels(img: HTMLImageElement): number {
  const chosen = img.currentSrc;
  if (chosen && img.srcset) {
    for (const candidate of img.srcset.split(",")) {
      const [url, descriptor] = candidate.trim().split(/\s+/);
      if (descriptor?.endsWith("w") && new URL(url, document.baseURI).href === chosen) return Number.parseInt(descriptor, 10);
    }
  }
  return img.naturalWidth;
}

/** How large a picture is drawn, CSS px: past its box where it covers it. */
function fitOf(img: HTMLImageElement): { width: number; height: number } {
  const width = img.offsetWidth || 1;
  const height = img.offsetHeight || 1;
  if (getComputedStyle(img).objectFit !== "cover") return { width, height };
  const fit = Math.max(width / img.naturalWidth, height / img.naturalHeight);
  return { width: img.naturalWidth * fit, height: img.naturalHeight * fit };
}

/** How much of its colour the page shows a picture with, 0 to 1: its own
 *  filter's `grayscale()` taken away (the works' cards are greyed whole; a
 *  work's page shows its pictures as they are). */
function colourOf(img: HTMLImageElement | null): number {
  if (!img) return 0;
  const grey = /grayscale\(([\d.]+)(%?)\)/.exec(getComputedStyle(img).filter);
  if (!grey) return 1;
  const amount = Number.parseFloat(grey[1]) / (grey[2] ? 100 : 1);
  return 1 - Math.min(1, Math.max(0, amount));
}

/** A computed colour (rgb(), rgba(), color(srgb …) or #hex) as a grey, 0 to
 *  1, weighed as the page's greyscale weighs it; null where it is transparent
 *  or unread. */
function parseGrey(value: string): number | null {
  const text = value.trim();
  let rgb: number[] | null = null;
  let alpha = 1;
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text);
  if (hex) {
    const h = hex[1].length === 3 ? Array.from(hex[1], (c) => c + c).join("") : hex[1];
    rgb = [0, 2, 4].map((i) => Number.parseInt(h.slice(i, i + 2), 16) / 255);
  } else {
    const numbers = text.match(/-?[\d.]+/g)?.map(Number) ?? [];
    if (text.startsWith("color(srgb") && numbers.length >= 3) {
      rgb = numbers.slice(0, 3);
      alpha = numbers[3] ?? 1;
    } else if (text.startsWith("rgb") && numbers.length >= 3) {
      rgb = numbers.slice(0, 3).map((n) => n / 255);
      alpha = numbers[3] ?? 1;
    }
  }
  if (!rgb || alpha < 0.01) return null;
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

/** An empty frame's grain: a tiling field of soft noise (random texels read
 *  through bilinear filtering), the same on every visit. */
function makeGrain(gl: WebGL2RenderingContext): WebGLTexture | null {
  const texture = gl.createTexture();
  const texels = new Uint8Array(GRAIN * GRAIN);
  let state = 0x9e3779b9;
  for (let k = 0; k < texels.length; k += 1) {
    /* xorshift32: fixed, so the grain is one surface. */
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    texels[k] = (state >>> 0) & 255;
  }
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, GRAIN, GRAIN, 0, gl.RED, gl.UNSIGNED_BYTE, texels);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  return texture;
}
