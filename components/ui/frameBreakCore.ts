/**
 * ─── frameBreakCore ───
 *
 * THE FRAME BREAKS ROUND A MAIN CALL TO ACT under the hand (2026-11-27, the
 * user: "breaking the real WebGL scene and real frame … no matter what it
 * is behind it … an image … a black canvas … a WebGL frame"; cut "like
 * three places", as the curtain cuts its words). ui/FrameBreak.tsx draws
 * it; this module is what it is made of. WHO DRAWS WHAT:
 *
 *   THE WORD     always, in every browser: copies of it cut through its
 *                middle (once through a small word's centre, three strata
 *                through a large word), moved by transforms (the curtain's
 *                own way with its words).
 *   BEHIND IT    a SURFACE THAT KNOWS ITS OWN PIXELS draws its own break,
 *                in every browser (the hero's scene: hero/break/), reading
 *                `frameBreakSurface` — registered here while it can
 *                (addFrameBreakSurface). Anything else (a picture, the
 *                night) through an SVG filter as a backdrop filter, which
 *                hands the filter whatever is drawn behind
 *                (canBreakAnyBackdrop: Chromium alone; Safari and Firefox
 *                draw a backdrop filter's url() as nothing, and there the
 *                frame behind holds). NEVER THE BACKDROP FILTER OVER A
 *                LIVE SCENE: to feed it, Chrome draws the whole screen
 *                offscreen every frame, and over the hero the page fell
 *                from ~108 fps to ~55 with 125 ms hitches while it broke
 *                (measured 2026-11-27, 1920 × 1080, AMD integrated GPU).
 *   ROUND IT     the frame's other pieces, broken in rings out from the word
 *                (ui/motion.ts FRAME_BREAK.shards): whoever draws behind it
 *                draws them too.
 *   WHEN         the burst (ui/frameBreakClock, ui/frameBreakDrive.ts, its own
 *                chunk): three pulses of 1/16 s, each dealt anew and weaker,
 *                then home in one move; whole for a while, an aftershock — on
 *                golden draws, never the same twice.
 */

/** The layer a call to act carries (ui/FrameBreak.tsx). */
export const FRAME_BREAK_LAYER = "[data-frame-break]";

/** Whether this device's pointer hovers finely (a mouse, a pen). */
export function hoversFinely(): boolean {
  return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

/**
 * Whether this browser can break whatever is behind an element: SVG
 * filters as backdrop filters. CHROMIUM ONLY, and asked of the engine, not
 * the parser: Safari and Firefox parse a backdrop filter's url() and draw
 * nothing for it. Chromium alone has userAgentData.
 */
export function canBreakAnyBackdrop(): boolean {
  /* Development: `?break=surface` tries Safari's and Firefox's way here
     (no backdrop filters: over a picture only the word breaks). */
  if (process.env.NODE_ENV !== "production" && new URLSearchParams(window.location.search).get("break") === "surface") return false;
  const brands = (navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } }).userAgentData?.brands;
  return Boolean(brands?.some((b) => b.brand === "Chromium")) && CSS.supports("backdrop-filter", "url(#a)");
}

/** The strata, top to bottom: cut through the word's middle — its cap
 *  height in thirds, or, cut once, the middle stratum empty (0 tall) and
 *  the cut at its centre (frame-break.css). */
export const STRATA = ["cap", "x", "foot"] as const;

/** A small word, cut once through its centre; a large, in three strata
 *  (ui/FrameBreak `size`; ui/motion.ts FRAME_BREAK.shear, .letters). */
export type FrameBreakSize = "small" | "large";

/* ── For a surface that draws the break itself ── */

/** A shard's numbers in a FrameBreakFrame, in order: its box on the screen
 *  (left, top, width, height), its throw across and down, its light (1: as
 *  it is). */
export const FRAME_SHARD = 7;

/**
 * A break for the surface behind it to draw, in viewport CSS px: the
 * layer's box, the two cuts from its top, each stratum's throw, softness
 * and span, the echo, and the frame's other pieces (FRAME_SHARD each; their
 * ends fade over FRAME_BREAK.shards.feather). One object, refilled every
 * frame it breaks.
 */
export interface FrameBreakFrame {
  left: number;
  top: number;
  width: number;
  height: number;
  readonly cuts: Float32Array;
  readonly shift: Float32Array;
  readonly soft: Float32Array;
  readonly span: Float32Array;
  echoShift: number;
  echoSoft: number;
  echoLight: number;
  readonly shards: Float32Array;
  shardCount: number;
}

/** The break a surface should draw now, or null. One at a time: the hand
 *  is on one word. */
export const frameBreakSurface: { current: FrameBreakFrame | null } = { current: null };

/** A surface that draws the break of a call to act standing over it (the
 *  hero's scene), while it can. */
export interface FrameBreakDrawer {
  /** Whether the call to act is over this surface. */
  holds(link: Element): boolean;
  /** Whether it can draw now (its pass made, its context alive). */
  ready(): boolean;
}

const drawers = new Set<FrameBreakDrawer>();

/** Registers a surface that draws breaks; returns its removal. */
export function addFrameBreakSurface(drawer: FrameBreakDrawer): () => void {
  drawers.add(drawer);
  return () => drawers.delete(drawer);
}

/**
 * Whether a surface behind `link` draws its break: "now"; "later" if one
 * holds it but is not ready yet (its pass still compiling: the frame behind
 * holds meanwhile, never the backdrop filter over a live scene); or null,
 * none (a picture, the night: the backdrop filters, where they draw).
 */
export function drawnBehind(link: Element): "now" | "later" | null {
  let later = false;
  for (const d of drawers) {
    if (!d.holds(link)) continue;
    if (d.ready()) return "now";
    later = true;
  }
  return later ? "later" : null;
}
