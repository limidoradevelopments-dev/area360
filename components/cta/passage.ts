/**
 * ─── The passage: how far the closing call has come in ───
 *
 * The frame lies under the process's held stage and is held still there
 * (cta.css): over the scroll that brings its top from the screen's foot to
 * the screen's top — its view timeline's entry, or its own height where it
 * is shorter than the screen — the camera goes through the process's flower
 * into it. This is that stretch, 0 to 1, read FROM THE LAYOUT (offsetTop:
 * the hold is a transform, so what is on the screen says nothing).
 *
 * Measured once, on a change of size and when the page above or below it
 * changes height: no layout is read while scrolling.
 */

export interface Passage {
  /** How far through, 0 to 1, the scroll at `y`. */
  at(y: number): number;
  dispose(): void;
}

export function trackPassage(frame: HTMLElement): Passage {
  let from = 0;
  let length = 1;
  const measure = () => {
    let top = 0;
    for (let el: HTMLElement | null = frame; el; el = el.offsetParent as HTMLElement | null) top += el.offsetTop;
    const screen = window.innerHeight;
    from = top - screen;
    length = Math.max(1, Math.min(frame.offsetHeight, screen));
  };
  const sizes = new ResizeObserver(measure);
  sizes.observe(frame);
  sizes.observe(document.body);
  window.addEventListener("resize", measure);
  measure();
  return {
    at: (y) => Math.min(1, Math.max(0, (y - from) / length)),
    dispose: () => {
      sizes.disconnect();
      window.removeEventListener("resize", measure);
    },
  };
}
