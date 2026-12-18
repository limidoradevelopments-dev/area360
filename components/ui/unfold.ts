/**
 * ─── unfold ───
 *
 * A panel opened or shut by its height, from wherever it stands (a press
 * mid-way turns it back), as Web Animations let go once landed: the one
 * layout among the house's motions, and only while it moves. The stylesheet
 * holds the two still states (open: its own height; shut: none, out of the
 * visibility tree) keyed on its item's [data-open]; while it moves the
 * panel carries [data-moving] and the animation rules its height.
 *
 * Opening is the hand's answer (ANSWER, starting at once); shutting
 * accelerates away on the wipe, its words fading first so nothing is seen
 * cut by the closing edge (the services' panels, written once).
 */

import { ANSWER, WIPE } from "./rhythm";

export interface UnfoldTiming {
  readonly openSeconds: number;
  readonly closeSeconds: number;
  /** The words' fade as it shuts. */
  readonly fadeSeconds: number;
}

interface Running {
  height: Animation;
  fade: Animation | null;
}

const running = new WeakMap<HTMLElement, Running>();

/** Moves `panel` (its contents' box: `inner`) to open or shut. Call it in
 *  the same task the stylesheet's state changed (a layout effect), so the
 *  new state is never painted before it. `calm`: at once. */
export function unfold(panel: HTMLElement, inner: HTMLElement, open: boolean, timing: UnfoldTiming, calm: boolean): void {
  const was = running.get(panel);
  const whole = inner.offsetHeight;
  /* Where it stands: moving, the animation's own height (it rules the
     stylesheet's); still, where it was before this change. */
  const from = was ? panel.getBoundingClientRect().height : open ? 0 : whole;
  was?.height.cancel();
  was?.fade?.cancel();
  running.delete(panel);
  if (calm) {
    panel.removeAttribute("data-moving");
    return;
  }
  panel.setAttribute("data-moving", "");
  const height = panel.animate([{ height: `${from}px` }, { height: `${open ? whole : 0}px` }], {
    duration: (open ? timing.openSeconds : timing.closeSeconds) * 1000,
    easing: open ? ANSWER.css : WIPE.css,
  });
  const fade = open
    ? null
    : inner.animate([{ opacity: getComputedStyle(inner).opacity }, { opacity: 0 }], {
        duration: timing.fadeSeconds * 1000,
        easing: "linear",
        fill: "forwards",
      });
  const entry: Running = { height, fade };
  running.set(panel, entry);
  height.addEventListener(
    "finish",
    () => {
      if (running.get(panel) !== entry) return;
      running.delete(panel);
      panel.removeAttribute("data-moving");
      height.cancel();
      fade?.cancel();
    },
    { once: true },
  );
}

/** Whatever is moving on `panel`, stopped where the stylesheet says. */
export function stopUnfold(panel: HTMLElement): void {
  const was = running.get(panel);
  was?.height.cancel();
  was?.fade?.cancel();
  running.delete(panel);
  panel.removeAttribute("data-moving");
}
