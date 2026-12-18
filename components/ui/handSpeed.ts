/**
 * ─── handSpeed ───
 *
 * How fast the hand (a mouse, a pen) is moving across the page, CSS px a
 * second, smoothed over a few of its moves: ONE LAW FOR EVERY TOUCH
 * (AGENTS.md, Motion Rhythm). The lake's rings and the fog's wake answer the
 * hand by its speed (hero/water/motion.ts HAND_RIPPLES: full at 900 px/s);
 * so does a frame breaking under it (ui/motion.ts FRAME_BREAK.arrival): a
 * hand that arrives quickly breaks it whole, one that drifts onto it less.
 *
 * ONE LISTENER FOR THE PAGE, held only while something reads it: each
 * reader takes it (`watchHandSpeed`) and gives it back with the undo it
 * returns; the last one gone, the listener goes.
 */

import { approach } from "./easing";

/** The smoothing, e-foldings a second (~50 ms: a flick's speed, not one
 *  move's), and how long a hand can rest before its speed is none, s. */
const RATE = 20;
const RESTS = 0.1;

let users = 0;
let x = 0;
let y = 0;
let t = 0;
let speed = 0;

const move = (event: PointerEvent) => {
  if (event.pointerType === "touch") return;
  const now = event.timeStamp / 1000;
  const dt = now - t;
  if (t && dt > 0 && dt < RESTS) {
    const along = Math.hypot(event.clientX - x, event.clientY - y) / dt;
    speed = approach(speed, along, RATE, dt);
  } else {
    speed = 0;
  }
  x = event.clientX;
  y = event.clientY;
  t = now;
};

/** Starts reading the hand (once for the page); returns the undo. */
export function watchHandSpeed(): () => void {
  if (users++ === 0) window.addEventListener("pointermove", move, { passive: true });
  let given = false;
  return () => {
    if (given) return;
    given = true;
    if (--users === 0) {
      window.removeEventListener("pointermove", move);
      t = 0;
      speed = 0;
    }
  };
}

/** The hand's speed now, CSS px a second: none once it has rested. */
export function handSpeed(): number {
  return performance.now() / 1000 - t > RESTS ? 0 : speed;
}
