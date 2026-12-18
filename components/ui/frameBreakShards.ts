/**
 * ─── frameBreakShards ───
 *
 * THE FRAME'S OTHER PIECES, broken round a call to act (ui/motion.ts
 * FRAME_BREAK.shards), where the page's own backdrop filters draw the break:
 * each a strip laid over its place that shows what is behind it from a
 * little aside, through an SVG offset, and a little lighter or darker. (A
 * surface that knows its own pixels draws them itself: the hero's scene,
 * the closing portrait.)
 *
 * MADE BY THE SCRIPT, the first time one is needed, not in the server's
 * markup: the first load carries none of it. Laid once a pulse and left —
 * nothing written between.
 */
import { SHARDS_MOST } from "./frameBreakClock";
import { FRAME_SHARD } from "./frameBreakCore";
import { FRAME_BREAK } from "./motion";

const SVG = "http://www.w3.org/2000/svg";

interface Shard {
  readonly box: HTMLElement;
  readonly offset: SVGFEOffsetElement;
  readonly url: string;
}

export interface ShardLayers {
  /** This pulse's pieces: `count` of them, FRAME_SHARD numbers each, CSS px
   *  from the layer's middle. */
  lay(pieces: Float32Array, count: number): void;
  /** None of them. */
  clear(): void;
  /** One laid WHOLE at a hair's throw, which nothing on the screen shows
   *  (the warm: frameBreakDrive): a layer at its whole opacity is drawn by
   *  another program than one at less. */
  warm(): void;
  dispose(): void;
}

export function createShardLayers(layer: HTMLElement, filters: SVGSVGElement, id: string): ShardLayers {
  let shards: Shard[] | null = null;
  let laid = 0;

  const make = (): Shard[] =>
    Array.from({ length: SHARDS_MOST }, (_, j) => {
      const name = `${id}-shard-${j}`;
      const filter = document.createElementNS(SVG, "filter");
      const box = { id: name, x: "0", y: "0", width: "1", height: "1", "color-interpolation-filters": "sRGB" };
      for (const [key, value] of Object.entries(box)) filter.setAttribute(key, value);
      const offset = document.createElementNS(SVG, "feOffset");
      filter.append(offset);
      filters.append(filter);
      const piece = document.createElement("span");
      piece.setAttribute("data-frame-break-shard", "");
      layer.append(piece);
      return { box: piece, offset, url: `url(#${name})` };
    });

  const put = ({ box, offset, url }: Shard, piece: Float32Array) => {
    const [left, top, width, height, dx, dy, light] = piece;
    /* GROWN BY ITS THROW AND CUT BACK: a backdrop filter is handed only what
       is behind its own box, so a strip no larger than itself would take
       its picture from nothing. */
    const padX = Math.abs(dx) + 1;
    const padY = Math.abs(dy) + 1;
    const fade = FRAME_BREAK.shards.feather * width;
    const s = box.style;
    s.left = `calc(50% + ${(left - padX).toFixed(1)}px)`;
    s.top = `calc(50% + ${(top - padY).toFixed(1)}px)`;
    s.width = `${(width + 2 * padX).toFixed(1)}px`;
    s.height = `${(height + 2 * padY).toFixed(1)}px`;
    s.clipPath = `inset(${padY.toFixed(1)}px 0)`;
    s.maskImage = `linear-gradient(90deg, transparent ${padX}px, #000 ${padX + fade}px, #000 calc(100% - ${padX + fade}px), transparent calc(100% - ${padX}px))`;
    offset.setAttribute("dx", dx.toFixed(2));
    offset.setAttribute("dy", dy.toFixed(2));
    s.backdropFilter = `${url} brightness(${light.toFixed(3)})`;
    s.display = "block";
  };

  const clear = () => {
    if (!shards || !laid) return;
    for (let j = 0; j < laid; j += 1) {
      shards[j].box.style.display = "";
      shards[j].box.style.backdropFilter = "";
    }
    laid = 0;
  };

  return {
    lay(pieces, count) {
      shards ??= make();
      for (let j = 0; j < count; j += 1) put(shards[j], pieces.subarray(j * FRAME_SHARD, (j + 1) * FRAME_SHARD));
      for (let j = count; j < laid; j += 1) shards[j].box.style.display = "";
      laid = count;
    },
    clear,
    warm() {
      shards ??= make();
      put(shards[0], new Float32Array([-32, -8, 64, 16, 0.01, 0.01, 1.001]));
      laid = 1;
    },
    dispose() {
      if (!shards) return;
      for (const { box, offset } of shards) {
        box.remove();
        offset.parentElement?.remove();
      }
      shards = null;
      laid = 0;
    },
  };
}
