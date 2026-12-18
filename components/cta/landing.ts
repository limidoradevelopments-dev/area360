/**
 * ─── The landing: the portrait's arrival, played on the clock ───
 *
 * The closing call comes up out of the process's flower (THE PASSAGE:
 * portrait/motion.ts PORTRAIT_PASSAGE). The scroll TRIGGERS it and the
 * clock PLAYS it: once the passage (passage.ts) is past its cue the
 * playhead runs to 1 over the arrival's seconds whatever the hand does, and
 * scrolled back into the flower's light it runs back to 0, quicker. Its
 * speed gathers and turns on a follower, never in one frame.
 *
 * ONE PLAYHEAD FOR THE PAGE, READ BY TWO CHUNKS: the portrait's engine
 * (its zoom, its light, its motion blur) and the call's entrance (the words
 * coming up with its light, the headline's ink as it lands). Each asks for
 * it with its frame and lets it go; the first makes it, the last frees it.
 *
 * ADVANCED WHEN READ, to the reader's own clock: the engine reads it in its
 * frame and sees exactly where it stands then. A loop of its own runs only
 * while it moves and someone listens (the entrance); unread and unheard, it
 * waits where it was — nothing runs that no one sees.
 */

import { approach } from "@/components/ui/easing";

import { trackPassage } from "./passage";
import { PORTRAIT_PASSAGE } from "./portrait/motion";

export interface Landing {
  /** The playhead, 0 (in the flower's dark) to 1 (landed), at `now`
   *  (performance.now(), ms). */
  at(now?: number): number;
  /** Its speed, a share of its arriving pace (1: arriving, negative: going
   *  back), as `at` last left it. */
  pace(): number;
  /** `heard` on every frame it moves; returns its undo. */
  listen(heard: (at: number) => void): () => void;
  /** Development: held at `at` (null lets it run). */
  hold(at: number | null): void;
  /** Lets this reader's hold on it go. */
  dispose(): void;
}

interface Shared {
  landing: Omit<Landing, "dispose">;
  readers: number;
  free(): void;
}

/* One a frame, for as long as anyone reads it. */
const playing = new WeakMap<HTMLElement, Shared>();

/** The landing over `frame` (the call's [data-cta-frame]). */
export function trackLanding(frame: HTMLElement): Landing {
  let shared = playing.get(frame);
  if (!shared) {
    shared = make(frame);
    playing.set(frame, shared);
  }
  shared.readers += 1;
  const own = shared;
  let gone = false;
  return {
    ...own.landing,
    dispose() {
      if (gone) return;
      gone = true;
      own.readers -= 1;
      if (own.readers > 0) return;
      own.free();
      playing.delete(frame);
    },
  };
}

function make(frame: HTMLElement): Shared {
  const { cue, seconds, back, gather } = PORTRAIT_PASSAGE;
  const passing = trackPassage(frame);
  /* Where the scroll sends it: 1 past the cue, 0 back in the flower. */
  let goal = 0;
  let value = 0;
  /* Its speed, a share of a second's arriving pace (1 / seconds). */
  let speed = 0;
  let last = 0;
  let held: number | null = null;
  const heard = new Set<(at: number) => void>();
  let raf = 0;

  const aim = () => {
    const p = passing.at(window.scrollY);
    if (p >= cue.on) goal = 1;
    else if (p < cue.off) goal = 0;
  };

  function advance(now: number): number {
    if (held !== null) return held;
    const seconds_ = last ? Math.min(0.1, Math.max(0, (now - last) / 1000)) : 0;
    last = now;
    if (seconds_ === 0) return value;
    const want = goal > value ? 1 : goal < value ? -seconds / back : 0;
    speed = approach(speed, want, gather, seconds_);
    value += (speed / seconds) * seconds_;
    if (value >= 1) {
      value = 1;
      if (speed > 0) speed = 0;
    } else if (value <= 0) {
      value = 0;
      if (speed < 0) speed = 0;
    }
    /* Arrived and still: settled, never creeping. */
    if (value === goal && Math.abs(speed) < 1e-3) speed = 0;
    return value;
  }

  const moving = () => held === null && (value !== goal || speed !== 0);

  function tick(now: number): void {
    raf = 0;
    const at = advance(now);
    for (const fn of heard) fn(at);
    if (moving() && heard.size) raf = requestAnimationFrame(tick);
    else last = 0;
  }

  const wake = () => {
    if (!raf && heard.size && moving()) raf = requestAnimationFrame(tick);
  };
  const onScroll = () => {
    aim();
    wake();
  };
  aim();
  window.addEventListener("scroll", onScroll, { passive: true });

  return {
    readers: 0,
    landing: {
      at: (now = performance.now()) => advance(now),
      pace: () => speed,
      listen(fn) {
        heard.add(fn);
        fn(held ?? value);
        wake();
        return () => {
          heard.delete(fn);
          if (!heard.size && raf) {
            cancelAnimationFrame(raf);
            raf = 0;
          }
        };
      },
      hold(at) {
        held = at;
        if (at === null) {
          last = 0;
          aim();
          wake();
        } else for (const fn of heard) fn(at);
      },
    },
    free() {
      cancelAnimationFrame(raf);
      raf = 0;
      heard.clear();
      window.removeEventListener("scroll", onScroll);
      passing.dispose();
    },
  };
}
