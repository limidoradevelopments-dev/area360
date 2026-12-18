/**
 * ─── The ink · its look ───
 *
 * The user's study (webgl-organic-dissolve-cta.html), its numbers read and
 * carried into this site's units: every length is in the TITLE'S OWN EMS,
 * never the screen's, so the same title condenses through the same ink at
 * every width (AGENTS.md, Scaling System: a measurement in em of a glyph),
 * as a poster's ink is printed larger with the poster.
 *
 * THE TYPE IS THE INK (2026-12-09, the second build; the user: "the
 * dissolving is like another layer on top of that text … the text comes from
 * this dissolving"). The first build drew two pictures — the type torn into
 * threads, and the whole type — and swept a front between them: the threads
 * were on the screen at once, at the type's whole light, and the type was
 * crossfaded in behind them, a wipe over a layer. Now there is ONE picture:
 * the title's own type at some SPREAD (1 carried off into the water, 0 the
 * type), and every place goes through every spread on its own clock. What
 * the spread does is read off ink in water, not off the study:
 *
 *   CARRIED, NEVER COPIED   the type is taken back along a CURRENT: the curl
 *            of a potential, so it is divergence-free — the water neither
 *            gathers nor empties anywhere (Bridson, Hourihan & Nordenstam,
 *            "Curl-Noise for Procedural Fluid Flow", SIGGRAPH 2007) — followed
 *            in steps (`steps`), so the type is a flow map's image: stretched
 *            into filaments and folded, never shown twice (the study's one
 *            shift laid a moved copy over the type wherever the shift's slope
 *            passed 1). The way back shortens as the square of the spread, so
 *            the last of it is drawn in gently.
 *   EDDIES AS WATER'S        the potential is a sum of `eddies`, plane waves
 *            in six directions, their speeds by Kolmogorov's law (an eddy's
 *            speed as its size to the 1/3, its turnover as its size to the
 *            2/3): the big ones carry, the small ones curl. Analytic, so its
 *            curl is exact and costs no texture read; value noise's own
 *            derivative is zero along its lattice and drew the grid.
 *   GREY WHERE IT IS THIN    stirred ink is stretched into filaments whose
 *            width stops at the Batchelor scale, where diffusion balances the
 *            stretch, and a stretched filament is grey (Villermaux, "Mixing
 *            as a correlated aggregation process", JFM 2024): so the ink is
 *            averaged along its way (`smear`), softened (`blur`, as the
 *            square root of the spread, diffusion's law) and dimmer (`grey`)
 *            the further it is spread, and condenses to the type's whole
 *            light only as it is drawn in.
 *   OUT OF CLEAR WATER       the study's cut — the type kept where a warped
 *            field is over a threshold — now attached to the INK, read where
 *            the ink came from, so the clear water between the threads is
 *            carried and stretched with it; its threshold falls from over the
 *            field's highest (`cut`: nothing, clear water) to under its
 *            lowest (the whole letter), so the first ink to show is the field's
 *            finest crests, a few threads, which thicken and close as they
 *            are drawn in. No fade from a layer: it comes out of nothing.
 *
 * WHAT CHANGED FROM THE STUDY, AND WHY (the field):
 *   octaves  4, not 5: the fifth's cells are under a pixel at a 40 px title
 *            and only shimmer; the sum is normalised to the study's range.
 *   noise    read from a seeded lattice (a texture), not a sine hash: the
 *            hash's lattice showed as a weave at fine scales (hero/stone/
 *            noise.ts, 2026-10-29), and one filtered read is four hashes.
 *   edges    antialiased by the field's own slope at the pixel: at a 28 px
 *            phone title the threads are finer than a pixel and only the
 *            study's fixed width would have shimmered.
 *   drift    right to left, the fog's way and the rain's.
 */
export const INK_LOOK = {
  /** Noise cells an em, across and down: wider than tall, as the study's
   *  (its 4.1 stretch over a word ~5 ems long), so the threads lie along
   *  the line. */
  scale: [2.4, 4.4] as const,
  /** The field's domain warped by itself (the study's turbulence). */
  turbulence: 3.4,
  /** The filaments' scale over the cloud's. */
  detail: 2.2,
  /** The finest grain's share of the field (the study's 0.07): at a title's
   *  size its cells are two or three pixels and only crumble the threads. */
  grain: 0.02,
  /** The field is laid in the title's ems, but never in ems smaller than
   *  this, CSS px: ink has a grain of its own size, as film does, and the
   *  same cells on a 41 px title (the works') or a phone's 27 px headline
   *  were two or three pixels, a dust. Over it (the hero's 52 at 1920, the
   *  closing call's 144) the ink scales with the title, as a poster's. The
   *  current is laid in the same ems. */
  fieldEm: 44,
  /** The threads' edges where the ink is drawn in: steeper is crisper ink
   *  (the study's 1.7). */
  contrast: 1.7,
  edge: 0.075,
  /** The field's drift, its cells a second (right to left). */
  drift: 0.75,

  /** THE CURRENT: its eddies as [direction°, wavelength in field ems]; each
   *  one's speed as its size to the 1/3 (Kolmogorov), normalised so the
   *  current's mean speed is 1. Six directions, none a multiple of another,
   *  wavelengths from about a letter down to a stroke's room: never a
   *  pattern seen to repeat across a title. */
  eddies: [
    [12, 2.1],
    [71, 1.55],
    [139, 1.2],
    [197, 0.95],
    [254, 0.74],
    [318, 0.58],
  ] as const,
  /** How far the ink has been carried at its most spread, field ems along
   *  its way: the type's strokes stretched across most of a letter. */
  travel: 0.75,
  /** The way shortens as the spread to this power: the ink is CARRIED IN
   *  FIRST and then fills its letter. At the square (the first try) the
   *  letters stood whole and still bending mid-way, a wavering glass, not
   *  ink: now by half its spread it is within a tenth of an em of its
   *  place, and what is left is its threads closing. */
  travelCurve: 2.5,
  /** The current's mean way, in its own speed: the water moves right to
   *  left as the hero's fog and rain do, and a little up out of it, so the
   *  ink is brought in from the right and from under the line (x right, y
   *  up, the way the water runs). */
  current: [-0.42, 0.12] as const,
  /** Each eddy's turnover, radians a second for a field em: slow, a living
   *  water, never a boil (its own wavelength to the 2/3 below it). */
  turnover: 0.55,
  /** Steps along the way back: enough that a filament bends round an eddy
   *  and never kinks. */
  steps: 5,
  /** At its most spread this share of the ink is the average along its way:
   *  a filament drawn out, grey. */
  smear: 0.7,
  /** Its softness at its most spread, title ems (the type's own edges
   *  diffused; the square root of the spread). */
  blur: 0.07,
  /** The threads' edges softer as they are spread, the field's units. */
  soften: 0.14,
  /** Its light at its most spread: a stretched filament is grey. */
  grey: 0.45,
  /** The cut's threshold from the whole letter to clear water (the field
   *  lies within about 0.3–0.7), and the curve it is lowered on: as the
   *  square root of the spread, so the clear water between the threads
   *  stays while the ink settles into its letter (half the spread: the
   *  field's middle) and closes only over the landing. */
  cut: [-0.06, 0.74] as const,
  cutCurve: 0.6,
  /** The first share of the spread over which the ink comes up from
   *  nothing: the field's highest crests never appear at their whole light. */
  emerge: 0.18,

  /** Line to line, how far one line's clock reaches into the next's, a
   *  share of its height: no seam where their eddies meet. */
  blend: 0.35,
  /** The canvas past the type every way, ems: as far as the current carries
   *  a thread and its smear beyond. */
  pad: 0.8,
  /** The value noise's lattice, cells a side, and its sum's octaves. */
  lattice: 256,
  octaves: 4,
  /** Lines a title may hold (the works' title says its second line in two
   *  under 1280: three). */
  lines: 6,
  /** The canvas's device pixels a CSS px, at most the screen's, and in all
   *  (the closing call's billboard at 2560 on a 2× screen). */
  mostPixels: 3e6,
} as const;
