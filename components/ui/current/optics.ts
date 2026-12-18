/**
 * ─── The current · optics ───
 *
 * How it looks (shaders/): a long exposure of the picture being carried. The
 * lake beside the hero's stone is drawn the same way (hero/water, the long
 * exposure), and so is the portrait the page closes on (cta/portrait): a
 * shutter held open while the picture moves. LIGHT ADDS UP AS IT DOES ON FILM:
 * the moments are averaged by the square of their light (as the portrait's
 * are), so a highlight draws a bright line through the dark it crosses.
 *
 * AS THE PAGE DRAWS THE PICTURE: in its greys where the page greys it (the
 * works' cards: works.css), in its colours where it does not (a work's page,
 * 2026-12-15) — read off the img's own filter (pictures.ts).
 */
export const CURRENT_LOOK = {
  /** THE EXPOSURE'S MOMENTS: one every `apart` px of the canvas along the way,
   *  `moments` at most, each read as a footprint as long as the way to the
   *  next, so a streak is a streak and never a row of copies. Where the water
   *  has hardly gone there are two. (Sixteen everywhere cost three times the
   *  GPU for the same picture.) */
  moments: 16,
  apart: 7,
  /** The shutter lets in this much less by its end: the streak thins away
   *  from where the picture is, so what it was is still read in it. */
  thin: 0.45,
  /** Between these lengths, CSS px, the exposure comes in over the page's own
   *  picture: under the first it is not drawn at all. */
  from: 0.2,
  whole: 1.4,

  /** AN EMPTY CARD'S SURFACE (a work with no picture yet): a faint grain, seen
   *  only where the water runs over it, drawn out into streaks with it — so a
   *  flat grey still answers the hand. `grain` px across at the 1600 artboard,
   *  `light` of white either way, whole only once it is taken `over` CSS px:
   *  over short ways it read as fur. */
  surface: { grain: 3.6, light: 0.26, over: 60 },
} as const;
