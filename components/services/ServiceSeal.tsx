import fs from "node:fs";
import path from "node:path";

import { SEAL_ID, SEAL_PRINTS, type SealPrint } from "./SealFilters";

/**
 * ─── ServiceSeal ───
 *
 * A service's seal (2026-11-29, the user: "deboss those illustration into
 * this box and add that monolith material … a part of this whole system,
 * not just a separated deboss illustration"): A SLAB OF THE HERO'S STONE,
 * ITS SIGIL CARVED INTO IT. The frame's grey box is the slab: the
 * monolith's granite at dusk (services.css, the seal's ground: its grain, its few centimetres
 * of relief, its dark flecks and pale crystals, its face lit from the sky
 * above), faded into the night at its edges so no square is drawn round
 * it (services.css: a slab seen in the dark, not an inserted picture);
 * the user's sigil cut into it as an inscription is — a V-cut groove, its
 * floor in the stone's shade, its upper wall darker, its lower wall and
 * lower lip lit (the user's own engraving's light, from the upper left).
 * And as its panel opens, a light passes along the carving once (the
 * sheen: ServicesSection, motion.ts SERVICES_SHEEN).
 *
 * THE SIGIL IS THE USER'S FILE, READ AT THE BUILD (public/services: a
 * drawing in strokes on a 160 × 160 box): its strokes laid inline, so the
 * carving's light is worked out at the screen's own pixels at any size,
 * and a new drawing in that folder is carved as it is. The slab and the
 * carving are drawn ONCE: no script, nothing moves in them; the sheen is
 * a layer of its own over them, so passing it repaints only itself.
 *
 * TWO PRINTS OF IT (2026-12-04, SealFilters SEAL_PRINTS): the page's and a
 * phone's, the same carving under the same light, and the stylesheet
 * displays one (the other is never drawn). A phone's is a stronger exposure:
 * at the desktop's, held at a phone's size, the stone was a shade off the
 * night and its grooves half a pixel of light (the user: "almost
 * invisible").
 *
 * Hidden from a reader: a drawing beside the words, which say it all.
 *
 * Server component: read at the build, markup and data- hooks only.
 */
export interface ServiceSealProps {
  /** The sigil, from /public (content.ts Service.sigil). */
  sigil: string;
  /** Its service's slug: its wear's mask is its own. */
  id: string;
}

/* The slab's own box (its viewBox): the carving's units are the sigil's,
   placed in it by CARVE_SCALE about the middle. */
const SLAB = 160;
/* The sigil's share of the seal's box (the sigils reach to ~12 of their
   160 from every edge): nearly all of it, there being no slab round it to
   leave a margin of (the stone is its wear). */
const CARVE_SCALE = 0.92;
/* How far below a groove's middle its lit lower wall stands, in the slab's
   units: the sheen's copy of the strokes is moved down onto it. */
const SEAL_LIGHT_DROP = 0.45;
/* How far past the seal's box the stone may show, its units: the wear has
   no edge of its own, so nothing may cut it square (npm run
   services-granite draws the stone this far round the box too). */
const STONE_REACH = 40;
/* The stone (npm run services-granite): one image for every seal. */
const STONE_SRC = "/services/stone.svg";
/* How many times a print lays the granite over its tone, each deepening it:
   once on a desktop, where it is honed to be barely seen; on a phone its
   grain must be, or the stone is a grey patch. */
const GRANITE_COATS: Record<SealPrint, number> = { wide: 1, phone: 2 };

interface Sigil {
  /** Its drawing inside its <svg>, as the file has it. */
  readonly markup: string;
  /** Its own box. */
  readonly box: readonly [number, number, number, number];
}

/** The file's drawing and its box. A file that cannot be read is the
 *  build's error, not a blank seal. */
function readSigil(src: string): Sigil {
  const file = path.join(process.cwd(), "public", src);
  const text = fs.readFileSync(file, "utf8");
  const root = /<svg\b([^>]*)>([\s\S]*)<\/svg>/i.exec(text);
  if (!root) throw new Error(`ServiceSeal: no <svg> in ${src}`);
  const view = /viewBox="([^"]+)"/i.exec(root[1]);
  const box = (view ? view[1].trim().split(/[\s,]+/).map(Number) : [0, 0, SLAB, SLAB]) as [number, number, number, number];
  return { markup: root[2].trim(), box };
}

export default function ServiceSeal({ sigil, id }: ServiceSealProps) {
  const { markup, box } = readSigil(sigil);
  const [bx, by, bw, bh] = box;
  /* The sigil's box fitted into the carving's share of the slab, centred. */
  const scale = (SLAB * CARVE_SCALE) / Math.max(bw, bh);
  const dx = (SLAB - bw * scale) / 2 - bx * scale;
  const dy = (SLAB - bh * scale) / 2 - by * scale;
  const place = `translate(${dx.toFixed(3)} ${dy.toFixed(3)}) scale(${scale.toFixed(4)})`;
  /* The strokes as the file draws them; their width, colour and caps are
     the stylesheet's (services.css: the groove's width is its own). */
  const strokes = { __html: markup };
  const reach = { x: -STONE_REACH, y: -STONE_REACH, width: SLAB + 2 * STONE_REACH, height: SLAB + 2 * STONE_REACH };

  return (
    <span data-services-seal data-reveal-card aria-hidden="true">
      {SEAL_PRINTS.map((print) => {
        const mask = `services-seal-wear-${id}-${print}`;
        return (
          <svg key={print} data-services-stone={print} viewBox={`0 0 ${SLAB} ${SLAB}`} focusable="false">
            {/* THE WEAR: where the stone shows — round the carving's own lines,
                broken unevenly (SealFilters' dissolve), so its outline is the
                drawing's, never a square or a fade from the middle. */}
            <defs>
              <mask id={mask} maskUnits="userSpaceOnUse" {...reach}>
                <g filter={`url(#${SEAL_ID[print].dissolve})`}>
                  <rect {...reach} fill="#000" />
                  <g data-services-wear transform={place} dangerouslySetInnerHTML={strokes} />
                </g>
              </mask>
            </defs>
            {/* The stone, its tone and its granite, only where it is worn. */}
            <g mask={`url(#${mask})`}>
              <rect data-services-face {...reach} />
              {Array.from({ length: GRANITE_COATS[print] }, (_, coat) => (
                <image key={coat} href={STONE_SRC} {...reach} preserveAspectRatio="none" />
              ))}
            </g>
            {/* The carving: cut into the stone, and past it into the night. */}
            <g data-services-carving transform={place} filter={`url(#${SEAL_ID[print].carve})`} dangerouslySetInnerHTML={strokes} />
          </svg>
        );
      })}
      {/* The light passing along the carving (its lower walls), a layer of
          its own: unlit at rest. */}
      <svg data-services-sheen viewBox={`0 0 ${SLAB} ${SLAB}`} focusable="false">
        <g transform={`translate(0 ${SEAL_LIGHT_DROP}) ${place}`} dangerouslySetInnerHTML={strokes} />
      </svg>
    </span>
  );
}
