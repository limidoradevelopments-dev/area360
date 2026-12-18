/**
 * ─── The bloom · optics ───
 *
 * How the process's flower looks, held still: the footage (npm run
 * process-bloom: a cosmos opening, grey, keyed off its black) printed into
 * the site's dusk, and how many pixels it may draw.
 *
 * MATCHED TO THE HERO'S PRINT (AGENTS.md, THE EVENING): the hero's flowers
 * print their whites ~185 of 255, rolling off rather than clipping, the
 * midtones pressed down by the dusk curve, the blacks held off black on the
 * page's night; a delicate glow round the heads (the halo). The footage's
 * petals run 100–180, its disc 30–50: kept, the midtones a shade down.
 */

/**
 * THE PRINT: the keyed light (0 to 1, over nothing) times `gain`, to the
 * power `gamma` (over 1: the midtones down, as the hero's dusk paper sinks
 * them), and its top rolled off toward `white` (the hero's flowers' ~185).
 * Laid over the night: a pixel of no flower is the page's own black.
 */
export const BLOOM_PRINT = {
  gain: 1.08,
  gamma: 1.18,
  white: 0.74,
} as const;

/**
 * THE GLOW: the flower's own light spread wide, added (the hero's halo
 * round its heads, the stars' glare): two of its mip levels, a hand's and
 * an arm's width at 1920, times `strength`. In the dive it goes to `dive`
 * as the push goes in (motion.ts pushAt): it is the open flower's light,
 * and inside its heart there is none — grown there (to 0.45 until
 * 2026-12-15), the petals' light read from the widest mips lay over the
 * dark heart as a grey veil.
 */
export const BLOOM_GLOW = {
  near: 3.5,
  far: 5.5,
  mix: 0.55,
  strength: 0.16,
  dive: 0,
} as const;

/**
 * HOW MANY PIXELS. The footage holds ~534 of detail across the whole frame
 * and is drawn ~700 CSS px across at 1920: finer than a CSS px is never
 * seen. The stage is the screen; these are its megapixels by the visitor's
 * quality (ui/renderQuality), never over one a CSS px.
 */
export const BLOOM_RENDER = {
  megapixels: { high: 1.1, medium: 0.75, low: 0.45 },
  mostScale: 1,
} as const;

/** The streaks of the dive: taps along a pixel's way to the disc's middle,
 *  dithered so they never band. */
export const BLOOM_STREAK_TAPS = 10;

/**
 * ONE OUTLINE BETWEEN TWO FRAMES (2026-12-18, the user, of a slow scroll
 * through the bud: "that previous image and the next frame has a overlap …
 * no previous frames showing anymore, even if he's slowly scrolling"). The
 * flow carries the two frames onto each other but never their outlines
 * exactly, and wherever one was petal and the other night the mix drew the
 * petal at half its light: the frame before, seen through the next. Each
 * frame's distance to its own outline (npm run process-bloom, shape.webp)
 * lets the in-between have ONE outline, the two frames' distances mixed —
 * an edge that MOVES from the one to the other, never two edges crossfading
 * (shaders/bloom.ts). All in the frames' px (534 across).
 *
 *   soft    the outline's own half-width: the footage's edges rise from the
 *           night to the petal over ~3 px; wider by the arrival's spread
 *   band    how near the outline (either side) the two frames are drawn onto
 *           it: inside it, each frame's edge — its rim of light, the dark
 *           just inside — is carried onto the moving outline, so the two
 *           edges are one (read only as a coverage, the two rims stood a few
 *           px apart, a bright line beside a dark one). Past it the flow
 *           alone, untouched
 *   most    the most a frame is drawn toward it, px: a larger mismatch (the
 *           bud's crack opening, ~10 px) is left to the coverage, which
 *           sweeps it; drawn the whole way, the fold inside the bud tore
 *   slope   the level of the distance its way out is read from, and how far
 *           apart: a level softer, so it turns smoothly through the ridge
 *           between two outlines (read sharp, the samples either side of the
 *           ridge parted, and the crease of the bud tore along it)
 *   floor   the coverage's floor: the share of a frame's light kept where
 *           the moving outline has passed it by (1%: under a level)
 */
export const BLOOM_BETWEEN = {
  soft: 1.25,
  band: 4,
  most: 3,
  slope: { level: 1, reach: 2 },
  floor: 0.01,
} as const;

