/**
 * ─── frameBreakDrive ───
 *
 * What runs a call to act's frame break (ui/FrameBreak.tsx): its rhythm
 * (FrameBreakClock) and the frame loop that draws it while the hand is on
 * the word — the word's copies moved by their own small throws, and behind
 * them the backdrop filters' numbers and the frame's other pieces round it
 * (frameBreakShards.ts), or the break handed to the surface that draws it
 * (ui/frameBreakCore.ts). ITS OWN CHUNK: asked for once the page is idle,
 * and only where a pointer hovers finely; the first load carries only the
 * markup.
 */

import { FrameBreakClock, SHARD_NUMBERS, SHARDS_MOST } from "./frameBreakClock";
import { createShardLayers } from "./frameBreakShards";
import { watchHandSpeed } from "./handSpeed";
import { canBreakAnyBackdrop, drawnBehind, FRAME_SHARD, frameBreakSurface, STRATA, type FrameBreakFrame, type FrameBreakSize } from "./frameBreakCore";
import { FRAME_BREAK } from "./motion";
import { printPx } from "./scale";
import { isSeen } from "./sight";

/* ── The loop ── */

/* A frame longer than this is a stall, not motion: not honoured. */
const MAX_FRAME = 0.1;

/** A call to act's parts (ui/FrameBreak.tsx's markup), and its filters'
 *  id. */
export interface FrameBreakParts {
  readonly link: HTMLElement;
  readonly layer: HTMLElement;
  readonly copies: HTMLElement;
  readonly filters: SVGSVGElement;
  readonly id: string;
  /** Whose hover breaks it: the link, or a larger press area round it (a
   *  row of a list whose name it is). */
  readonly trigger?: HTMLElement;
  /** A small word, cut once through its centre, or a large, in three
   *  strata (FrameBreak's size). */
  readonly size?: FrameBreakSize;
  /** Again while the hand stays (the contact's way), or once a hover
   *  (FrameBreakClock). */
  readonly repeat?: boolean;
}

/**
 * Watches the hand on the link and draws the break while it is there and
 * as it mends after. Returns the undo: listeners off, the loop stopped,
 * the word whole.
 */
export function driveFrameBreak({ link, layer, copies, filters, id, trigger = link, size = "small", repeat = true }: FrameBreakParts): () => void {
  const backdropFilters = canBreakAnyBackdrop();
  const bands = STRATA.map((name) => layer.querySelector<HTMLElement>(`[data-frame-break-stratum="${name}"]`)!);
  const echo = layer.querySelector<HTMLElement>("[data-frame-break-echo]")!;
  const cuts = STRATA.map((name) => copies.querySelector<HTMLElement>(`[data-frame-break-cut="${name}"] > span`)!);
  /* A large word's soft double (FrameBreak): a small word has none. */
  const mist = copies.querySelector<HTMLElement>("[data-frame-break-mist]");
  const offsets = STRATA.map((_, i) => filters.querySelector(`#${id}-${i} feOffset`)!);
  const blurs = STRATA.map((_, i) => filters.querySelector(`#${id}-${i} feGaussianBlur`)!);
  const echoOffset = filters.querySelector(`#${id}-echo feOffset`)!;
  const echoBlur = filters.querySelector(`#${id}-echo feGaussianBlur`)!;
  const large = size === "large";
  const beat = { repeat, cuts: large ? 3 : 1 } as const;
  let clock = new FrameBreakClock(beat);
  /* The strata that draw: one cut leaves the middle empty (0 tall), and
     its backdrop filter off. */
  const drawn = (i: number) => large || i !== 1;
  /* The frame's other pieces, where the backdrop filters draw them. */
  const shardLayers = createShardLayers(layer, filters, id);
  /* The hand's speed, for its first burst's strength (FRAME_BREAK.arrival). */
  const stopHand = watchHandSpeed();

  /* What each filter's one number last was: a frame writes only what
     changed (each write re-runs that band's filter). */
  const written = new Map<Element, string>();
  const set = (el: Element, name: string, value: string) => {
    if (written.get(el) === value) return;
    written.set(el, value);
    el.setAttribute(name, value);
  };

  /* The break a surface behind draws: one object, refilled. */
  const surface: FrameBreakFrame = {
    left: 0, top: 0, width: 0, height: 0,
    cuts: new Float32Array(2), shift: new Float32Array(3), soft: new Float32Array(3), span: new Float32Array(6),
    echoShift: 0, echoSoft: 0, echoLight: 0,
    shards: new Float32Array(SHARDS_MOST * FRAME_SHARD), shardCount: 0,
  };
  /* The pieces as they were dealt, CSS px from the word's middle: their
     box, their throw, their light (FRAME_SHARD). */
  const dealt = new Float32Array(SHARDS_MOST * FRAME_SHARD);
  /* An em of the word, CSS px: its own throws' unit. */
  let em = 16;

  /* Who draws behind the word, decided as the hand comes: the surface,
     the backdrop filters, or nothing. */
  let behind: "surface" | "filters" | "none" = "none";
  let hovering = false;
  let unit = 16;
  let held = false;
  let raf = 0;
  let last = 0;

  const show = (on: boolean) => {
    link.toggleAttribute("data-frame-breaking", on);
    if (on && behind !== "none") layer.setAttribute("data-live", behind === "surface" ? "surface" : "");
    else layer.removeAttribute("data-live");
    if (!on && frameBreakSurface.current === surface) frameBreakSurface.current = null;
    if (!on) shardLayers.clear();
  };

  /* The clock's pieces laid round this word: each past its box by its ring,
     the way it lies — or the other way, with its throw, where that one is
     off the screen (a call to act at the margin breaks inward). */
  const scatter = () => {
    const halfW = link.offsetWidth / 2;
    const at = link.getBoundingClientRect();
    const middle = at.left + at.width / 2;
    const halfH = link.offsetHeight / 2;
    for (let j = 0; j < clock.shardCount; j += 1) {
      const from = j * SHARD_NUMBERS;
      const to = j * FRAME_SHARD;
      const [across, down, ringX, ringY, wide, tall, throwX, throwY, light] = clock.shards.subarray(from, from + SHARD_NUMBERS);
      const out = across * (halfW + ringX * unit);
      const side = middle + out > window.innerWidth || middle + out < 0 ? -1 : 1;
      dealt[to] = side * out - (wide * unit) / 2;
      dealt[to + 1] = down * (halfH + ringY * unit) - (tall * unit) / 2;
      dealt[to + 2] = wide * unit;
      dealt[to + 3] = tall * unit;
      dealt[to + 4] = side * throwX * unit;
      dealt[to + 5] = throwY * unit;
      dealt[to + 6] = light;
    }
  };

  const paint = () => {
    /* Measured where it stands now (a scroll moves it), before anything is
       written: a read of a clean layout. */
    if (behind === "surface") {
      const box = layer.getBoundingClientRect();
      surface.left = box.left;
      surface.top = box.top;
      surface.width = box.width;
      surface.height = box.height;
      surface.cuts[0] = bands[1].getBoundingClientRect().top - box.top;
      surface.cuts[1] = bands[2].getBoundingClientRect().top - box.top;
    }
    if (clock.dealt) {
      if (behind !== "none") scatter();
      for (let i = 0; i < 3; i += 1) {
        bands[i].style.left = `${(clock.span[2 * i] * 100).toFixed(2)}%`;
        bands[i].style.right = `${(clock.span[2 * i + 1] * 100).toFixed(2)}%`;
      }
    }
    /* The word: its own throws, in its own ems, and a large word's soft
       double with the echo. TO A TENTH OF A PIXEL: a pulse is held longer
       than it moves, and a word that stands still is not painted again (over
       the live scene every paint of the page costs it frames: measured, a
       single moving pixel as much as the word). */
    const echoShift = clock.echoWay * FRAME_BREAK.echo.reach * unit;
    for (let i = 0; i < 3; i += 1) cuts[i].style.transform = `translateX(${(clock.letters[i] * em).toFixed(1)}px)`;
    if (mist) {
      mist.style.transform = `translateX(${(clock.echoWay * FRAME_BREAK.echo.letters * em).toFixed(1)}px)`;
      mist.style.opacity = clock.echoLight.toFixed(3);
    }

    if (behind === "filters") {
      for (let i = 0; i < 3; i += 1) {
        set(offsets[i], "dx", (clock.shift[i] * unit).toFixed(2));
        set(blurs[i], "stdDeviation", `${(clock.soft[i] * unit).toFixed(2)} 0`);
      }
      set(echoOffset, "dx", echoShift.toFixed(2));
      echo.style.opacity = clock.echoLight.toFixed(3);
      if (clock.dealt) shardLayers.lay(dealt, clock.shardCount);
      else if (!clock.shardCount) shardLayers.clear();
    } else if (behind === "surface") {
      for (let i = 0; i < 3; i += 1) {
        surface.shift[i] = clock.shift[i] * unit;
        surface.soft[i] = clock.soft[i] * unit;
      }
      surface.span.set(clock.span);
      surface.echoShift = echoShift;
      surface.echoSoft = FRAME_BREAK.echo.soft * unit;
      surface.echoLight = clock.echoLight;
      surface.shardCount = clock.shardCount;
      surface.shards.set(dealt);
      for (let j = 0; j < clock.shardCount; j += 1) {
        surface.shards[j * FRAME_SHARD] += surface.left + surface.width / 2;
        surface.shards[j * FRAME_SHARD + 1] += surface.top + surface.height / 2;
      }
      frameBreakSurface.current = surface;
    }
  };

  const frame = (now: number) => {
    const seconds = last ? Math.min((now - last) / 1000, MAX_FRAME) : 0;
    last = now;
    const was = clock.live;
    if (held) return;
    clock.update(seconds, hovering);
    if (clock.live !== was) show(clock.live);
    if (clock.live) paint();
    /* Whole and no hand: nothing runs. */
    if (!clock.live && !hovering) {
      raf = 0;
      last = 0;
      return;
    }
    raf = requestAnimationFrame(frame);
  };

  const enter = (event?: PointerEvent) => {
    if (event?.pointerType === "touch") return;
    hovering = true;
    unit = printPx();
    em = parseFloat(getComputedStyle(link).fontSize);
    const drawer = drawnBehind(link);
    const next = drawer === "now" ? "surface" : drawer === null && backdropFilters ? "filters" : "none";
    /* A break drawn by the filters makes what the warm would have; one that
       finds this layer being warmed takes it over. */
    if (next === "filters") warmed = true;
    if (warming) endWarm();
    if (next !== behind) {
      behind = next;
      const on = behind === "filters";
      bands.forEach((band, i) => (band.style.backdropFilter = on && drawn(i) ? `url(#${id}-${i})` : ""));
      echo.style.backdropFilter = on ? `url(#${id}-echo)` : "";
      set(echoBlur, "stdDeviation", (FRAME_BREAK.echo.soft * unit).toFixed(2));
    }
    if (!raf) raf = requestAnimationFrame(frame);
  };
  const leave = () => {
    hovering = false;
  };
  trigger.addEventListener("pointerenter", enter);
  trigger.addEventListener("pointerleave", leave);
  /* The hand already there as this arrived: its break begins now. */
  if (trigger.matches(":hover")) enter();

  /* THE FIRST BREAK'S COST, PAID UNSEEN (WARM): drawn by backdrop filters,
     this one draws its layer once, at a light no screen shows, so the browser
     makes what it draws them with now — and its word's copies the same, over
     the word itself (standing in for it, they changed a few of its pixels).
     EVERY SOFTNESS IT WILL PASS THROUGH, swept from the whole throw's to none
     and back: a blur is another program at each few pixels of its size. */
  const warm = (): boolean => {
    /* Drawn by a surface (or soon): nothing of this to make. */
    if (warmed || drawnBehind(link) !== null) return true;
    if (hovering || clock.live || behind !== "none") return false;
    warmed = true;
    unit = printPx();
    const throws = FRAME_BREAK.shear[large ? "three" : "one"];
    offsets.forEach((offset, i) => set(offset, "dx", (throws[i] * unit).toFixed(2)));
    set(echoOffset, "dx", (FRAME_BREAK.echo.reach * unit).toFixed(2));
    set(echoBlur, "stdDeviation", (FRAME_BREAK.echo.soft * unit).toFixed(2));
    shardLayers.warm();
    bands.forEach((band, i) => (band.style.backdropFilter = drawn(i) ? `url(#${id}-${i})` : ""));
    echo.style.backdropFilter = `url(#${id}-echo)`;
    for (const part of [...bands, echo, copies]) part.style.opacity = `${WARM.light}`;
    if (mist) mist.style.opacity = "1";
    copies.style.display = "block";
    layer.setAttribute("data-live", "");
    let from = 0;
    const sweep = (now: number) => {
      from ||= now;
      const through = (now - from) / (WARM.stand * 1000);
      if (through >= 1) return endWarm();
      const share = Math.abs(1 - 2 * through);
      blurs.forEach((blur, i) => set(blur, "stdDeviation", `${(Math.abs(throws[i]) * FRAME_BREAK.soft * unit * share).toFixed(2)} 0`));
      warming = requestAnimationFrame(sweep);
    };
    warming = requestAnimationFrame(sweep);
    return true;
  };
  let warming = 0;
  const endWarm = () => {
    cancelAnimationFrame(warming);
    warming = 0;
    show(false);
    bands.forEach((band) => {
      band.style.opacity = "";
      band.style.backdropFilter = "";
    });
    echo.style.opacity = "0";
    echo.style.backdropFilter = "";
    if (mist) mist.style.opacity = "0";
    copies.style.opacity = "";
    copies.style.display = "";
  };
  const stopWarming = backdropFilters && !warmed ? warmWhenSeen(link, warm) : null;

  /* Development: `__kaviBreak(selector, seconds)` holds the break of the
     first call to act under it that many seconds into its first burst, at
     its whole (a capture); null lets it run. */
  const hold = (seconds: number | null) => {
    held = seconds !== null;
    clock = new FrameBreakClock({ ...beat, arrival: () => 1 });
    hovering = held;
    if (seconds === null) return show(false);
    enter();
    cancelAnimationFrame(raf);
    raf = 0;
    clock.update(0, true);
    show(true);
    paint();
    for (let t = 0; t + 1 / 240 <= seconds; t += 1 / 240) {
      clock.update(1 / 240, true);
      if (clock.live) paint();
    }
    show(clock.live);
  };
  if (process.env.NODE_ENV !== "production") {
    holds.set(link, hold);
    (window as unknown as { __kaviBreak?: unknown }).__kaviBreak = (selector: string, seconds: number | null) => {
      for (const [el, run] of holds) {
        if (!el.matches(selector) && !el.closest(selector)) continue;
        run(seconds);
        return true;
      }
      return false;
    };
  }

  return () => {
    holds.delete(link);
    shardLayers.dispose();
    trigger.removeEventListener("pointerenter", enter);
    trigger.removeEventListener("pointerleave", leave);
    stopHand();
    stopWarming?.();
    if (warming) endWarm();
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    show(false);
  };
}

/* ── THE WARM ──
 *
 * The first break drawn by backdrop filters on a page held its frame
 * 250–320 ms (measured, production, headless Chrome, 1920 × 1080, the AMD
 * integrated GPU: the services' first name hovered), every later one
 * nothing: the browser makes what it draws those filters with on their
 * first draw (Direct3D compiles a program then), once for the page — any
 * break's layer warms them all, its filters being alike. So one break draws
 * its layer once, unseen: as it will draw it, but at a light under a level
 * of the screen (until 2026-12-04 at a hair's throw alone: a blur that small
 * is not run, and the first break still made it, 50–150 ms), ONLY
 * WHILE IT IS ON THE SCREEN (offscreen nothing is drawn, nothing made) and
 * ONLY ONCE THE PAGE IS STILL — the scroll rested long enough for an
 * entrance to have landed, and the browser idle — since what it costs is
 * a held frame. Drawn by a surface (the hero's scene) a break needs none.
 */
const WARM = {
  /** The strata's, the double's and the copies' opacity while they are
   *  warmed: drawn, and a level of the screen at most. */
  light: 0.004,
  /** How much of THE WORD is on the screen before it: the word's own box,
   *  never the press area round it (a row a pixel in, its word still under
   *  the screen, was warmed undrawn, and one visit in two paid on the hover). */
  seen: 0.6,
  /** How long it stands, s: longer than what it makes (its masks alone held
   *  the browser's raster 0.4 s), or it is taken down undrawn. */
  stand: 1.25,
  /** The scroll's rest before it, s: past an entrance's landing. */
  rest: 1.5,
  /** At the latest, once rested, ms. */
  idleTimeout: 1000,
} as const;

/** Development: every break's hold, by its link (`__kaviBreak`). */
const holds = new Map<HTMLElement, (seconds: number | null) => void>();

/** Whether this page has drawn a break by backdrop filters (or warmed). */
let warmed = false;

/** Calls `warm` once the word `el` is on the screen, the scroll has rested
 *  and the page is idle, until it says it is done; returns what stops
 *  watching. */
function warmWhenSeen(el: Element, warm: () => boolean): () => void {
  let seen = false;
  let quiet = 0;
  let idle = 0;
  const idles = typeof window.requestIdleCallback === "function";
  const cancelIdle = () => {
    if (!idle) return;
    if (idles) window.cancelIdleCallback(idle);
    else window.clearTimeout(idle);
    idle = 0;
  };
  const rested = () => {
    cancelIdle();
    const run = () => {
      idle = 0;
      if (warmed || (seen && warm())) stop();
    };
    idle = idles ? window.requestIdleCallback(run, { timeout: WARM.idleTimeout }) : window.setTimeout(run, 0);
  };
  const wait = () => {
    window.clearTimeout(quiet);
    cancelIdle();
    if (seen && !warmed) quiet = window.setTimeout(rested, WARM.rest * 1000);
  };
  const observer = new IntersectionObserver(
    (entries) => {
      seen = isSeen(entries);
      wait();
    },
    { threshold: WARM.seen },
  );
  observer.observe(el);
  window.addEventListener("scroll", wait, { passive: true });
  const stop = () => {
    observer.disconnect();
    window.removeEventListener("scroll", wait);
    window.clearTimeout(quiet);
    cancelIdle();
  };
  return stop;
}
