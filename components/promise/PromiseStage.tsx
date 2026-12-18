/**
 * ─── PromiseStage ───
 *
 * Where the mark is written: a box the mark's size (749 × 560 on the
 * artboard), HELD at the screen's middle while the passages' letters land
 * along the mark's lines, beat its wings and are thrown from it
 * (assembly.ts measures this box), for the room after it (the pin,
 * promise.css). NOTHING IS DRAWN IN IT: the letters alone write the mark
 * (2026-11-29, the user: the engraving, public/promise/mark.svg, removed;
 * two rows of amber dots marked its corners until 2026-11-28).
 *
 * Ornament: the passages are the words. Server component: markup and
 * data- hooks only.
 */
export default function PromiseStage() {
  return (
    <div data-promise-stage aria-hidden="true">
      <div data-promise-held>
        <div data-promise-mark />
      </div>
      {/* The room the mark is held for while its letters land and fall. */}
      <div data-promise-pin />
    </div>
  );
}
