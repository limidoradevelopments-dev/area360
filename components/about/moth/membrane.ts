/**
 * ─── About · the resting moth · its membranes ───
 *
 * The wings' own shapes (the mark's outlines, components/promise/
 * markLines.ts MARK_WING_PATHS), filled, for the moth's membranes and the
 * shadow they cast: the right half only (the left is its mirror), drawn
 * once into four channels of one texture —
 *
 *   R  the forewing, sharp          G  the hindwing, sharp
 *   B  the forewing, soft           A  the hindwing, soft
 *
 * — the soft copies a Gaussian's blur of `blur` of the mark's units, for
 * a shadow softening as it parts from its wing (shaders.ts mixes the two,
 * as the promise's letters mix their sharp and soft copies).
 *
 * THE BLUR IS A SHADOW'S (as the letters' atlas's, promise/glyphAtlas.ts):
 * the canvas `filter` is not in every browser; a shadow's blur is, its
 * Gaussian σ half its `shadowBlur`, in the bitmap's pixels. The shape is
 * drawn far off its texture and only its shadow lands on it.
 */

import { MARK_AXIS, MARK_VIEW, MARK_WING_PATHS } from "@/components/promise/markLines";

export interface Membrane {
  readonly pixels: Uint8Array;
  readonly width: number;
  readonly height: number;
  /** The texture's box on the mark, in its units: x from, y from, x to,
   *  y to (the right half, and room for the soft copies' spread). */
  readonly box: readonly [number, number, number, number];
}

const OFFSTAGE = 8192;

/** Drawn at `texels` a unit of the mark. */
export function buildMembrane(blur: number, texels: number): Membrane {
  const pad = Math.ceil(blur * 3) + 2;
  const box = [MARK_AXIS - pad, -pad, MARK_VIEW.width + pad, MARK_VIEW.height + pad] as const;
  const width = Math.ceil((box[2] - box[0]) * texels);
  const height = Math.ceil((box[3] - box[1]) * texels);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("moth: no 2D canvas");

  const pixels = new Uint8Array(width * height * 4);
  const passes = [
    { path: MARK_WING_PATHS.fore, channel: 0, sigma: 0 },
    { path: MARK_WING_PATHS.hind, channel: 1, sigma: 0 },
    { path: MARK_WING_PATHS.fore, channel: 2, sigma: blur },
    { path: MARK_WING_PATHS.hind, channel: 3, sigma: blur },
  ];
  for (const { path, channel, sigma } of passes) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const shift = sigma > 0 ? OFFSTAGE : 0;
    ctx.setTransform(texels, 0, 0, texels, -box[0] * texels - shift, -box[1] * texels);
    ctx.fillStyle = "#fff";
    ctx.shadowColor = sigma > 0 ? "#fff" : "transparent";
    ctx.shadowBlur = sigma * 2 * texels;
    ctx.shadowOffsetX = shift;
    ctx.fill(new Path2D(path));
    const data = ctx.getImageData(0, 0, width, height).data;
    for (let i = 0; i < width * height; i += 1) pixels[i * 4 + channel] = data[i * 4 + 3];
  }
  return { pixels, width, height, box };
}
