import ring from "./ring.json";

/**
 * ─── HandRing ───
 *
 * The pen's ring round the call (the user's frame; npm run cta-images):
 * ink, not a stroke — its edge wanders, it swells where the hand leans and
 * splits into bristles where the brush runs dry.
 *
 * ITS DRAWING IS ONE FILE (public/cta/ring.svg) every ring points at: the
 * one that stands, and the copies its frame break throws (ui/FrameBreak).
 * `pen` lays the masks that draw it in, the way the hand went (cta/
 * entrance.ts): two, met over its top, because its end crosses its
 * beginning; each says which share of the hand's way it is.
 *
 * Ornament, beside the word it goes round. Server component: markup only.
 */
const VIEW = `0 0 ${ring.width} ${ring.height}`;
const penId = (k: number) => `cta-ring-pen-${k}`;

/* The masks' own box: the whole drawing and the pen's width round it. */
const ROOM = 40;

export default function HandRing({ pen = false }: { pen?: boolean }) {
  return (
    <svg data-cta-ring viewBox={VIEW} fill="currentColor" aria-hidden="true" focusable="false">
      {pen
        ? ring.parts.map((part, k) => (
            <mask
              key={part.id}
              id={penId(k)}
              maskUnits="userSpaceOnUse"
              x={-ROOM}
              y={-ROOM}
              width={ring.width + 2 * ROOM}
              height={ring.height + 2 * ROOM}
            >
              <path data-cta-ring-pen={`${part.from} ${part.to}`} d={part.pen} pathLength={1} />
            </mask>
          ))
        : null}
      {ring.parts.map((part, k) => (
        <use key={part.id} href={`${ring.src}#${part.id}`} mask={pen ? `url(#${penId(k)})` : undefined} />
      ))}
    </svg>
  );
}
