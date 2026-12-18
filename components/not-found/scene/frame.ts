/**
 * ─── 404 · how the camera frames the ruin ───
 *
 * EXACTLY AS THE HERO FRAMES ITS STONE (2026-11-05, the user: "exactly hero
 * section placements, its sizing and everything"): the hero's lens and
 * axis on every screen — its close-in on a wide one, its phone crop on an
 * upright one (hero/stage/camera.ts focalPx, frameCenter). The broken
 * stone stands where the whole one stands, the same size, to the pixel.
 */

import { focalPx, frameCenter } from "@/components/hero/stage/camera";

/* How far the hero's frame could reach when this page was registered on it
   (tan): the shores' photograph before the user's wide frame replaced it
   (2026-11-28) reached 0.408 either side of the lens's axis, less the 0.014
   the turn kept and the 0.01 of its fade. Its own field (scene/plate.ts) was
   read off the user's 404 frame for that lens, so a wide screen closes in
   on the ruin as it did, whatever the hero's photograph now reaches. */
const REGISTERED_CLEAR = 0.40797 - 0.014 - 0.01;

export interface LostFraming {
  /** The lens at rest (CSS px). */
  focal: number;
  /** Where its axis meets the frame (uv, y up). */
  center: [number, number];
}

/** The lens and the axis for a frame `width × height` (CSS px), into `out`. */
export function lostFraming(width: number, height: number, out: LostFraming): LostFraming {
  out.focal = focalPx(width, height, REGISTERED_CLEAR);
  frameCenter(width, height, out.focal, out.center);
  return out;
}
