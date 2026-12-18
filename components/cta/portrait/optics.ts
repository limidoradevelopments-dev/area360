import { CTA_PORTRAIT } from "../content";

/**
 * ─── Portrait · optics ───
 *
 * How the portrait looks, held still: the user's own settings of their
 * study (assets/sources/cta/floral-dissolve-live.html, 2026-12-04), the
 * geometry its constants were tuned in, and how many pixels it may draw.
 */

/**
 * THE USER'S SETTINGS, read off the study's own panel in their capture
 * (dissolve 57%, blur spread 78%, blur motion 42%, highlight light 53%; the
 * motion's speed, 27%, is motion.ts).
 *   dissolve  how far the shutter drifts to one side
 *   blur      how far each point is spread across
 *   reach     how much the long slow waves bend that spread
 *   light     the highlights' own glow
 */
export const PORTRAIT_LOOK = {
  dissolve: 0.57,
  blur: 0.78,
  reach: 0.42,
  light: 0.53,
} as const;

/**
 * THE PICTURE (public/cta/portrait.webp) AND THE STUDY'S. The study was
 * tuned on this portrait the other way round (its great flower on the
 * right) and the user's frame turns it back: so the scene works in THE
 * STUDY'S OWN COORDINATES, mirrored and measured up from the foot, and only
 * the picture is read through the mirror. Every wave, every petal's lane
 * and the way the streaks lean come out as they are in the user's frame.
 */
export const PORTRAIT_PICTURE = {
  /** Height over width: the study's was 2048 ÷ 1418. */
  aspect: CTA_PORTRAIT.height / CTA_PORTRAIT.width,
  /** The face, where the blur is held back a little (the study's
   *  `interior`): its middle and its half-sizes, the study's carried onto
   *  this picture by its flowers' places in both. */
  face: { x: 0.521, y: 0.5265, w: 0.233, h: 0.156 },
} as const;

/**
 * ITS GROUND IS THE PAGE'S BLACK. The picture's own is a shade over the
 * night (12–16 of 255 against 10): laid on it as it is, the picture showed
 * as a faint box wherever it does not cover the screen. So its ground is
 * taken down onto the night and everything over it keeps its light: the
 * level taken as black, and the knee that keeps the last of the dark from
 * ending at a line.
 */
export const PORTRAIT_GROUND = { level: 15 / 255, knee: 4 / 255 } as const;

/**
 * AND ITS EDGES GO INTO IT: its shoulders run out of its sides and its foot.
 * Shares of its width and height each edge comes in over.
 */
export const PORTRAIT_FADE = {
  side: 0.14,
  top: 0.08,
  foot: 0.1,
  /**
   * AND AS IT ARRIVES, THE FACE FIRST (2026-12-15): out of the flower's
   * dark its light gathers round the face — whole within `inner` of the
   * face's half-sizes (PORTRAIT_PICTURE face), none by `outer`: past its
   * sides (~2.1) and its top and foot (~3) — and the rest of the picture
   * comes up as the camera comes to rest, from `open` of the way (motion.ts
   * landedAt: ~0.25 s and ~0.85 s in). The eye finds the person before the
   * place, as a lit subject is found in a dark frame; never an edge moving
   * (the user read the flower's heart opening as an iris: this brightens
   * in place). Landed, nothing of it. (Built first for a picture flown in
   * from a fifth of its size, whose dark foot stood as a box on a phone.)
   */
  around: { inner: 1.2, outer: 2.2, open: [0.4, 0.9] },
} as const;

/**
 * HOW MANY PIXELS. Everything in it is spread across ~4% of its width, so
 * it is drawn under the screen's own pixels and the browser's smoothing
 * finishes it (the user's study drew the whole picture 1200 px tall; here
 * it is 2880 at 1920). The canvas is the page's height of it, only the
 * part on the screen is drawn: these are that part's megapixels, by the
 * visitor's quality (ui/renderQuality), never over one a CSS px.
 */
export const PORTRAIT_RENDER = {
  megapixels: { high: 0.9, medium: 0.6, low: 0.35 },
  mostScale: 1,
  /** How far past the screen's edges it is drawn, a share of the screen's
   *  height: a flick never scrolls onto a strip not drawn yet. */
  margin: 0.2,
} as const;

/** The scene's frame break (ui/FrameBreak, drawn here as hero/break draws
 *  the hero's): mirrors frame-break.css --size-frame-break-feather (22%)
 *  and --size-frame-break-fade (70%). */
export const PORTRAIT_BREAK = { feather: 0.22, fade: 0.7 } as const;
