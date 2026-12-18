/**
 * ─── The current · when it is asked for ───
 *
 * READY BEFORE THE HAND IS (2026-12-04, the user: "when I scroll down to the
 * work section, the shader is not working. It takes a little bit time to move
 * the mouse pointer, then it start working"). Its chunk, its context and its
 * program are made BEFORE the section is reached (motion.ts CURRENT_LOAD says
 * when, and why not just any time), so the first move over a picture is
 * already over water. Only where a hand can hover. On the first load's side of
 * the line: the rest of this folder is a chunk of its own.
 */

import { hoversFinely } from "../frameBreakCore";
import { whenIdle } from "../whenIdle";

import { CURRENT_LOAD } from "./motion";
import type { PictureHooks } from "./pictures";

/** What it may not hold up: the first screen's entrance, for `after` s; and,
 *  for a section further down the page, what plays while the section's top
 *  stands between the two `busy` places under the screen's top, in screens. */
export interface CurrentWake {
  readonly after: number;
  readonly busy?: readonly [near: number, far: number];
}

/** The section's pictures, as soon as it may; returns what stops it,
 *  whenever. */
export function wakeCurrent(root: HTMLElement, hooks: PictureHooks, { after, busy }: CurrentWake): () => void {
  if (!hoversFinely()) return () => {};
  const opened = performance.now();
  let chunk: Promise<typeof import("./pictures")> | null = null;
  let stop: (() => void) | null = null;
  let stopIdle: (() => void) | null = null;
  let cancelled = false;

  /* A CALM PAGE IS ONE WHOSE FRAMES ARE SEEN TO COME: counted, not timed. A
     page held still by its own work sends no scroll events either, and a
     timer took that for a visitor at rest: the context was made in the middle
     of the stall and made it longer. */
  let raf = 0;
  let last = 0;
  let calmFrom = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (!last || now - last > CURRENT_LOAD.stall * 1000) calmFrom = now;
    last = now;
    if (now - calmFrom < CURRENT_LOAD.calm * 1000) return;
    if (onFirstScreen() && now - opened < after * 1000) return;
    rest();
    consider();
  };
  const rest = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  };
  /* OVER THE FIRST SCREEN nothing may move either: not the page, nor the hand
     where it holds the first screen's camera (a section further down: it is
     not on its pictures yet). PAST IT they may: a visitor who scrolls straight
     down to the pictures never stops. */
  const onScroll = () => {
    if (onFirstScreen()) {
      stopIdle?.();
      stopIdle = null;
      calmFrom = performance.now();
    }
    if (!raf && !stopIdle) raf = requestAnimationFrame(frame);
  };
  const onHand = () => {
    if (busy && onFirstScreen()) onScroll();
  };
  const unlisten = () => {
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("pointermove", onHand);
    rest();
    stopIdle?.();
  };

  function consider(): void {
    if (!chunk) {
      chunk = import("./pictures");
      /* Never came: the pictures are simply the pictures. */
      chunk.catch(unlisten);
    }
    if (busy) {
      /* Not now: the scroll's next move asks again. */
      const at = root.getBoundingClientRect().top / window.innerHeight;
      if (at > busy[0] && at < busy[1]) return;
    }
    stopIdle = whenIdle(() => {
      unlisten();
      chunk?.then(
        ({ startCurrent }) => {
          if (!cancelled) stop = startCurrent(root, hooks);
        },
        () => {},
      );
    }, CURRENT_LOAD.idle * 1000);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("pointermove", onHand, { passive: true });
  onScroll();
  return () => {
    cancelled = true;
    unlisten();
    stop?.();
  };
}

/** Whether the page's first screen is still on the screen. */
function onFirstScreen(): boolean {
  return window.scrollY < window.innerHeight;
}
