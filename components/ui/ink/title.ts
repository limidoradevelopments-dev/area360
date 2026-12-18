/**
 * ─── The ink · a title's entrance ───
 *
 * A main title condensing out of ink (motion.ts INK), or, where there is no
 * ink, the line's own entrance. ON THE FIRST LOAD'S SIDE OF THE LINE: the
 * engine and its shader are a chunk of their own (engine.ts), asked for
 * here once, before any title needs it.
 *
 * A TITLE THAT CONDENSES is marked data-reveal-ink="" in the server's
 * markup (utilities.css): its type waits unseen, transparent, where it
 * stands. The attribute then says what became of it: "landed" (the ink
 * handed it over, or it was simply there), "none" (the line's own entrance
 * instead: no WebGL2, the ink late past its grace, reduced motion).
 */

import { raiseLines, type LineFade, type LineRise } from "../raiseLines";
import { whenIdle } from "../whenIdle";

import type { InkEngine } from "./engine";
import { INK } from "./motion";

let made: Promise<InkEngine | null> | null = null;

/** The ink's chunk, its context and its program, once for the page; null
 *  where it cannot be had. */
export function prepareInk(): Promise<InkEngine | null> {
  made ??= import("./engine").then(({ createInk }) => createInk()).catch(() => null);
  return made;
}

/** Asks for it once the page is idle (motion.ts INK.idle); returns the undo
 *  of the asking. */
export function prepareInkWhenIdle(): () => void {
  return whenIdle(() => void prepareInk(), INK.idle * 1000);
}

export interface TitleEntrance {
  /** Seconds from now. */
  readonly at: number;
  /** Where there is no ink: the line's own entrance, for a title of masked
   *  lines (ui/RevealLine); null for one without masks, which fades. */
  readonly rise: (LineRise & { readonly stagger: number }) | null;
  /** Reduced motion (`respectReducedMotion`): no ink, a short fade. */
  readonly calm: LineFade | null;
}

/** Condenses `title` out of ink `at` s from now, or plays its own entrance;
 *  returns what stops it. */
export function condenseTitle(title: HTMLElement, { at, rise, calm }: TitleEntrance): () => void {
  if (calm) return entrance(title, at, rise, calm);
  const due = performance.now() + at * 1000;
  let cancelled = false;
  let stop: (() => void) | null = null;
  prepareInk().then((ink) => {
    if (cancelled) return;
    const left = (due - performance.now()) / 1000;
    stop = ink && left > -INK.grace ? ink.condense(title, Math.max(0, left)) : entrance(title, Math.max(0, left), rise, null);
  });
  return () => {
    cancelled = true;
    stop?.();
  };
}

/** The line's own entrance, from where the ink left it waiting: each masked
 *  line rising (or dropping) in turn, or the type fading. */
function entrance(title: HTMLElement, at: number, rise: TitleEntrance["rise"], calm: LineFade | null): () => void {
  title.setAttribute("data-reveal-ink", "none");
  const lines = Array.from(title.querySelectorAll<HTMLElement>("[data-reveal-line]"));
  let stopLines: () => void;
  let end: number;
  if (lines.length && rise) {
    /* Each line counted within its own set of masks: a title that lays two
       breaks of itself (the 404's, one shown) staggers each from its first. */
    const counted = new Map<Element | null, number>();
    const cues = lines.map((el) => {
      const set = el.parentElement?.parentElement ?? null;
      const k = counted.get(set) ?? 0;
      counted.set(set, k + 1);
      return { el, at: at + k * rise.stagger };
    });
    stopLines = raiseLines(cues, rise, calm);
    end = Math.max(...cues.map((cue) => cue.at)) + (calm ? calm.fadeSeconds : rise.seconds);
  } else {
    const seconds = calm ? calm.fadeSeconds : INK.fadeSeconds;
    const fades = Array.from(title.children, (el) => {
      const fade = el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: seconds * 1000, delay: at * 1000, easing: "linear", fill: "backwards" });
      fade.addEventListener("finish", () => fade.cancel(), { once: true });
      return fade;
    });
    stopLines = () => fades.forEach((fade) => fade.cancel());
    end = at + seconds;
  }
  const landed = window.setTimeout(() => title.setAttribute("data-reveal-ink", "landed"), end * 1000);
  return () => {
    window.clearTimeout(landed);
    if (title.getAttribute("data-reveal-ink") === "landed") return;
    stopLines();
    title.setAttribute("data-reveal-ink", "");
  };
}
