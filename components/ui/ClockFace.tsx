"use client";

import { useEffect, useRef } from "react";

import { isSeen } from "./sight";

/**
 * ─── ClockFace ───
 *
 * The time in one place, ticking: a `<time>` and nothing round it (the
 * header's clock, the footer's).
 *
 * WRITTEN STRAIGHT TO THE DOM, ON THE SECOND: the static export holds a
 * placeholder as wide as any time (the figures are tabular where it is
 * set), the first tick writes the real one before it is seen, and React,
 * which never re-renders this, keeps no copy to fight it. Nothing announces
 * the ticks (a live region would read the time every second). PARKED while
 * the clock is off the screen or the tab is hidden; back, it is put right
 * at once.
 */
export interface ClockFaceProps {
  /** An IANA time zone. */
  timeZone: string;
  /** The box whose being on the screen keeps it ticking: the face itself
   *  may stand clipped in a reveal mask until its entrance. */
  within: string;
}

/* What the face holds before the first tick. */
const PLACEHOLDER = "00:00:00";

/* TICKS ON THE SECOND, NOT EVERY 1000 ms: each tick is set for the next
   whole second, a few ms late so it never lands just before it and shows
   the same second twice. */
const LATE_MS = 15;

/* How far off the screen it starts ticking again, so a scroll onto it has
   written the time before the clock is seen. */
const WAKE_MARGIN = "25% 0px";

export default function ClockFace({ timeZone, within }: ClockFaceProps) {
  const face = useRef<HTMLTimeElement>(null);

  useEffect(() => {
    const el = face.current;
    if (!el) return;
    /* en-GB on a 24-hour cycle: "16:12:28". `hourCycle`, not `hour12:
       false`: some engines print midnight as "24:00:00" under the latter. */
    const time = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    let timer = 0;
    let near = true;
    const tick = () => {
      const now = Date.now();
      el.textContent = time.format(now);
      timer = window.setTimeout(tick, 1000 - (now % 1000) + LATE_MS);
    };
    const sync = () => {
      const seen = near && document.visibilityState === "visible";
      if (seen && !timer) tick();
      else if (!seen && timer) {
        window.clearTimeout(timer);
        timer = 0;
      }
    };
    const sight = new IntersectionObserver(
      (entries) => {
        near = isSeen(entries);
        sync();
      },
      { rootMargin: WAKE_MARGIN },
    );
    sight.observe(el.closest(within) ?? el);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearTimeout(timer);
      sight.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [timeZone, within]);

  return (
    <time ref={face} data-clock-face>
      {PLACEHOLDER}
    </time>
  );
}
