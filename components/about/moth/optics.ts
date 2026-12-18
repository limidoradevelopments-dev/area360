/**
 * ─── About · the resting moth · its look ───
 *
 * How the moth is lit and seen on its surface (public/about/hero-bg.jpeg:
 * a grey ground, brightest toward its upper left, falling to the night at
 * its foot). The light comes from there, so the shadow falls to the lower
 * right; a soft overhead light, so the shadow is soft and short — a
 * contact shadow under the body, parting from the wings only toward their
 * raised tips, softening as it parts (a penumbra grows with the height of
 * what casts it).
 */
export const MOTH_LOOK = {
  /** ITS TURN ON THE SURFACE, rad (counter-clockwise on the screen): a moth
   *  is never squared to the frame it rests in. Its head toward the upper
   *  left, into the light. */
  heading: (-16 * Math.PI) / 180,

  /** The lens the wings are seen through, as the promise's: its focal
   *  length in the moth's widths (long: a raised wing barely grows). */
  focal: 2.4,

  /** THE SURFACE: the wings' plane above it at the body, in the moth's
   *  widths (a resting moth's wings lie a millimetre or two above what it
   *  stands on, its span ~5 cm: ~1/40). */
  height: 0.024,

  /** THE SHADOW: where a point `h` px above the surface casts, h × `dir`
   *  px across the screen (the light up and to the left, high); how dark
   *  at the contact, falling as it parts (`fall`: to half at this height,
   *  in the moth's widths); how much softer per px of height (0 sharp, 1
   *  its softest copy at `soft` widths up). The letters' own shadows
   *  lighter: they are thin. */
  shadow: {
    dir: [0.32, 0.46] as readonly [number, number],
    strength: 0.34,
    letters: 0.22,
    fall: 0.09,
    soft: 0.05,
  },

  /** THE WINGS' MEMBRANE: the scales' dust, a little darker than the
   *  surface (`dark`, a share of the light taken), with a sheen that moves
   *  as the wing turns (`sheen` at `glintAt` rad of turn, as sharp as
   *  `sharpness`): it brightens as a raised wing meets the light. Its
   *  shadow copy blurred `blur` of the mark's units. Seen through it, the
   *  surface under it is in its shadow too: the two together take ~40% of
   *  the light at the body, the frame's dusty wing. */
  membrane: { dark: 0.12, sheen: 0.05, glintAt: 0.3, sharpness: 18, blur: 9 },

  /** THE LETTERS: the copy's soft white over the surface, a glint as their
   *  wing meets the light; read from an atlas `soft` blurred twice (the
   *  promise's, for their shadows). */
  letters: { light: 0.8, glint: 0.18, soft: [1.1, 3.2] as readonly [number, number] },

  /** The canvas past the moth's box each way, a share of its width: room
   *  for its turn, its raised wings and its shadow. */
  margin: 0.22,

  /** Up to this many pixels a CSS px: finer is not seen in letters this
   *  size. */
  maxPixelRatio: 2,
} as const;
