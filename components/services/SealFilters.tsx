/**
 * ─── SealFilters ───
 *
 * The cut every seal is carved with (ServiceSeal), defined once for the
 * section: an SVG filter in the carving's own units, so its light is the
 * same picture at every size, drawn at the screen's own pixels; and drawn
 * once a seal comes into view — nothing in it moves. (The stone it is cut
 * into is one image every seal draws, public/services/stone.svg; where it
 * shows is each seal's wear, cut by the dissolve below.)
 *
 * THE CUT: a V-groove lit by a raking light from the upper left, as a
 * letter cutter's work is read (CUT, below; it replaced the first build's
 * shifted copies of the stroke, which lit every groove the same whatever
 * its shape).
 *
 * TWO PRINTS (2026-12-04, SEAL_PRINTS): the page's, and a phone's — the
 * same cut and the same wear, exposed for a small screen held in daylight.
 *
 * Laid in a box of no size, not display: none — a filter inside an
 * undisplayed SVG draws nothing in some browsers (ui/FrameBreak's filters
 * stand the same way).
 *
 * Server component: markup only.
 */

/** The prints a seal is made in: a desktop's and a tablet's, and a phone's
 *  (services.css shows the one its width is for). */
export const SEAL_PRINTS = ["wide", "phone"] as const;
export type SealPrint = (typeof SEAL_PRINTS)[number];

/**
 * THE CUT'S NUMBERS, in the sigil's own units (a seal's carving is drawn in
 * them). After the letter cutter's craft: a V-cut reads only under a light
 * that rakes across the face — one wall lit, the other in shadow — and
 * reads finest at low contrast (the user, 2026-11-29: "a real stone
 * embed").
 *
 *   spread    how far the groove's walls run from its line (σ).
 *   toLight   one step toward the light, upper left, low: where the slope
 *             is read from (the light's way, reversed, as an offset).
 *   lit       a lit wall's light per unit of slope (white).
 *   shadow    a shaded wall's dark per unit of slope (black).
 *   floor     the groove's floor, dark by its depth (black).
 *
 * ON A PHONE (2026-12-04, the user: the icons "are not clear … give it a
 * visibility and make it real, just like our desktop version") the step is
 * longer and the walls wider (with the groove's width, services.css): Chrome
 * lays an offset on WHOLE DEVICE PIXELS, so a step of under half of one is
 * none, and the lit walls go with it (the seal at 83px on a 1x screen: dark
 * smudges). Down, this one is a pixel at 1x and three at 3x; across, half of
 * that and less: at equal steps a 30° line, the isometric sigil's, is barely
 * lit and its wall breaks into dashes at 1x.
 */
const CUT: Record<SealPrint, { spread: number; toLight: readonly [number, number]; lit: number; shadow: number; floor: number }> = {
  wide: {
    spread: 0.8,
    toLight: [0.45, 0.75],
    /* Softer than first built (2026-11-29, the user: the cut "feels like too
       much lighty … decrease it … subtle"): the lit wall a third dimmer, the
       shade and the floor a little lighter, so the cut is read, not shone. */
    lit: 0.7,
    shadow: 1.5,
    floor: 0.42,
  },
  phone: { spread: 0.9, toLight: [0.5, 1.2], lit: 0.85, shadow: 1.5, floor: 0.5 },
};

/**
 * THE WEAR'S NUMBERS, in the seal's units: how far the carving's lines are
 * spread (σ), how much of that field and of the noise go into the cut and
 * where it falls (the field × k2 + the noise × k3 + k4), and the noise's
 * octaves.
 *
 * ON A PHONE THE STONE HOLDS TOGETHER UNDER THE DRAWING: spread less and
 * counted more, the noise a little less, so it is granite from groove to
 * groove, dying out just past the outermost lines — on the desktop it comes
 * through in patches, which at a phone's size were smudges. One octave more
 * for an edge that breaks as stone does; a fourth crumbled it into specks
 * (dust: below).
 */
const WEAR: Record<SealPrint, { spread: number; field: number; noise: number; cut: number; octaves: number; table: string }> = {
  wide: { spread: 17, field: 1.7, noise: 1.7, cut: -1.2, octaves: 2, table: "0 0 0.04 0.3 0.75 0.96 1 1" },
  phone: { spread: 14, field: 2.1, noise: 1.3, cut: -0.95, octaves: 3, table: "0 0 0.03 0.26 0.78 0.97 1 1" },
};

/* A colour (1 white, 0 black) whose strength is the input's alpha times a
   gain: the cut's results are alpha alone. */
const fromAlpha = (white: 0 | 1, gain: number) =>
  `0 0 0 0 ${white}  0 0 0 0 ${white}  0 0 0 0 ${white}  0 0 0 ${gain} 0`;

/** The ids the seals draw with: one section, one set a print. */
export const SEAL_ID: Record<SealPrint, { carve: string; dissolve: string }> = {
  wide: { carve: "services-seal-carve", dissolve: "services-seal-dissolve" },
  phone: { carve: "services-seal-carve-phone", dissolve: "services-seal-dissolve-phone" },
};

/** One print's cut and wear. */
function PrintFilters({ print }: { print: SealPrint }) {
  const cut = CUT[print];
  const wear = WEAR[print];
  return (
    <>
      {/* THE CUT, A V-GROOVE UNDER A RAKING LIGHT. THE DEPTH: the strokes'
          alpha, spread a little, is the groove — deepest along its line,
          its two walls sloping up to the face. THE LIGHT: the depth read a
          step toward the light, less the depth here, is how far the surface
          here turns toward it — a height field's slope along the light, in
          the carving's own units, so the same at every pixel density (a
          lighting primitive measures its slope per device pixel). Where it
          turns toward the light, the wall is lit; away, in shadow; and the
          floor, where little light reaches, darker by its depth. */}
      <filter id={SEAL_ID[print].carve} filterUnits="userSpaceOnUse" x="-20" y="-20" width="200" height="200" colorInterpolationFilters="sRGB">
        <feGaussianBlur in="SourceAlpha" stdDeviation={cut.spread} result="depth" />
        <feOffset in="depth" dx={cut.toLight[0]} dy={cut.toLight[1]} result="ahead" />
        <feComposite in="ahead" in2="depth" operator="arithmetic" k2="1" k3="-1" result="facing" />
        <feComposite in="depth" in2="ahead" operator="arithmetic" k2="1" k3="-1" result="away" />
        <feColorMatrix in="facing" type="matrix" values={fromAlpha(1, cut.lit)} result="lit" />
        <feColorMatrix in="away" type="matrix" values={fromAlpha(0, cut.shadow)} result="shadow" />
        <feColorMatrix in="depth" type="matrix" values={fromAlpha(0, cut.floor)} result="floor" />
        <feMerge>
          <feMergeNode in="floor" />
          <feMergeNode in="shadow" />
          <feMergeNode in="lit" />
        </feMerge>
      </filter>

      {/* THE WEAR (each seal's mask, ServiceSeal): the carving's lines,
          drawn wide in white, spread into a field that is strongest where
          the drawing is densest and falls away from its outermost lines —
          then shaped by a slow noise added before it is cut (a dissolve:
          the threshold pushed in and out), so the stone's edge wanders in
          broad, deliberate curves and dies out unevenly into the night. NO
          FINE NOISE: a finer one crumbled its edge into specks, which read
          as dust (the user: "make it intentional").
          In the seals' shared units, so every seal wears alike. */}
      <filter id={SEAL_ID[print].dissolve} filterUnits="userSpaceOnUse" x="-40" y="-40" width="240" height="240" colorInterpolationFilters="sRGB">
        <feGaussianBlur in="SourceGraphic" stdDeviation={wear.spread} result="field" />
        <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves={wear.octaves} seed="7" />
        <feColorMatrix type="matrix" values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0 1" result="grain" />
        <feComposite in="field" in2="grain" operator="arithmetic" k2={wear.field} k3={wear.noise} k4={wear.cut} />
        {/* Cut steeply: a short soft edge, then stone or night. */}
        <feComponentTransfer>
          <feFuncR type="table" tableValues={wear.table} />
          <feFuncG type="table" tableValues={wear.table} />
          <feFuncB type="table" tableValues={wear.table} />
        </feComponentTransfer>
      </filter>
    </>
  );
}

export default function SealFilters() {
  return (
    <svg data-services-filters aria-hidden="true" focusable="false">
      <defs>
        {SEAL_PRINTS.map((print) => (
          <PrintFilters key={print} print={print} />
        ))}
      </defs>
    </svg>
  );
}
