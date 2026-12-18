/**
 * ─── The process's pin ───
 *
 * Where the held scroll stands, shared by the steps (processMotion) and the
 * flower (bloom/engine): the stage is held (process.css, the pin) for the
 * STEPS — a screen of scroll each, over which the flower opens — and then for
 * THE DIVE, the camera going into the open flower and through it into the
 * closing call (bloom/motion.ts DIVE). The dive's room is its own
 * box at the pin's foot (`[data-process-dive]`), so both lengths are the
 * stylesheet's and read here, never worked out.
 *
 * Measured once and on a resize: nothing here reads layout while scrolling.
 */

export interface ProcessPin {
  /** The pin's top, in the page, px. */
  readonly top: number;
  /** The scroll the steps are held for, and the dive's after it, px: AT
   *  MOST WHAT THE PAGE HAS LEFT TO SCROLL — on a phone the closing call
   *  under it is shorter than the screen and the page ends before the
   *  stage is let go, so the dive is done where the page ends. */
  readonly steps: number;
  readonly dive: number;
}

export function measurePin(root: HTMLElement): ProcessPin | null {
  const pin = root.querySelector<HTMLElement>("[data-process-pin]");
  const stage = root.querySelector<HTMLElement>("[data-process-stage]");
  if (!pin || !stage) return null;
  const dive = root.querySelector<HTMLElement>("[data-process-dive]")?.offsetHeight ?? 0;
  const top = pin.getBoundingClientRect().top + window.scrollY;
  const steps = Math.max(1, pin.offsetHeight - stage.offsetHeight - dive);
  const scroller = document.scrollingElement ?? document.documentElement;
  const left = scroller.scrollHeight - window.innerHeight - top - steps;
  return { top, steps, dive: Math.max(1, Math.min(dive, left)) };
}

/** How far through the steps the scroll `y` stands, 0 to 1. */
export function stepsAt(pin: ProcessPin, y: number): number {
  return clamp01((y - pin.top) / pin.steps);
}

/** How far through the dive, 0 to 1. */
export function diveAt(pin: ProcessPin, y: number): number {
  return clamp01((y - pin.top - pin.steps) / pin.dive);
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
