"use client";

import { useEffect, useRef } from "react";

import { SOON } from "./motion";

/**
 * ─── WorkSoonPress ───
 *
 * The press of a work still to come (content.ts `soon`): one button over
 * the whole card, picture and words, as the link is over another's — a
 * press anywhere on it stamps "COMING SOON" over its picture
 * (WorkSoonNote) and turns to no page. Named by the work's name and those
 * words (`labelledBy`), so a reader hears what a press would show; a
 * keyboard reaches it as it reaches the other cards.
 *
 * OVER THE CURRENT'S CANVAS (ui/current lays it in the card, last, with no
 * z-index): the press and the note stand over it (works.css), so the stamp
 * is never drawn over by the water's copy of the picture, and the hand's
 * movement still reaches the section that reads it.
 *
 * THE NOTE'S MOTION IS PLAYED HERE (motion.ts SOON), Web Animations on the
 * veil's opacity and the stamp's clip, each from where it stands (an
 * implicit first keyframe, the last committed and let go), so a press at
 * any moment carries on from what is seen: in, held, out, and back.
 */
export interface WorkSoonPressProps {
  /** The ids of the work's name and the note's words. */
  labelledBy: string;
}

export default function WorkSoonPress({ labelledBy }: WorkSoonPressProps) {
  const press = useRef<HTMLButtonElement>(null);
  const play = useRef<((calm: boolean) => void) | null>(null);

  useEffect(() => {
    const note = press.current?.parentElement?.querySelector<HTMLElement>("[data-work-soon-note]");
    if (!note) return;
    const controls = playSoonNote(note);
    play.current = controls.press;
    return () => {
      play.current = null;
      controls.stop();
    };
  }, []);

  /* Calm only where the section respects a reduced-motion preference
     (WorksSection's `respectReducedMotion`, data-works-calm). */
  const onPress = () => play.current?.(press.current?.closest("[data-works-calm]") != null);

  return <button ref={press} type="button" data-work-soon-press aria-labelledby={labelledBy} onClick={onPress} />;
}

/** The note's in, hold and out; `press` plays or holds it again, `stop`
 *  puts it back unseen. */
function playSoonNote(note: HTMLElement): { press: (calm: boolean) => void; stop: () => void } {
  const veil = note.querySelector<HTMLElement>("[data-work-soon-veil]");
  const stamp = note.querySelector<HTMLElement>("[data-work-soon-stamp]");
  let phase: "idle" | "in" | "shown" | "out" = "idle";
  let running: Animation[] = [];
  let hold = 0;

  /* What is moving, written where it stands and let go. */
  const settle = () => {
    for (const animation of running) {
      try {
        animation.commitStyles();
      } catch {
        /* Not rendered (a page turned away mid-way): nothing to keep. */
      }
      animation.cancel();
    }
    running = [];
  };

  /* Back to the stylesheet's waiting state. */
  const clear = () => {
    window.clearTimeout(hold);
    for (const animation of running) animation.cancel();
    running = [];
    phase = "idle";
    note.setAttribute("data-work-soon-note", "");
    for (const el of [veil, stamp]) el?.style.removeProperty("opacity");
    stamp?.style.removeProperty("clip-path");
  };

  /* One keyframe, its first implicit: from wherever the property stands. */
  const animate = (el: HTMLElement | null, to: PropertyIndexedKeyframes, seconds: number, easing: string) =>
    el ? el.animate(to, { duration: seconds * 1000, easing, fill: "forwards" }) : null;

  function leave(calm: boolean): void {
    settle();
    phase = "out";
    const seconds = calm ? SOON.calmSeconds : SOON.outSeconds;
    const easing = calm ? "linear" : SOON.outEasing;
    const out = [animate(veil, { opacity: 0 }, seconds, easing), animate(stamp, calm ? { opacity: 0 } : { clipPath: "inset(0 0 0 100%)" }, seconds, easing)];
    running = out.filter((a): a is Animation => a !== null);
    const last = running[running.length - 1];
    last?.addEventListener(
      "finish",
      () => {
        if (phase === "out") clear();
      },
      { once: true },
    );
  }

  function press(calm: boolean): void {
    window.clearTimeout(hold);
    const entering = phase === "idle" || phase === "out";
    if (entering) {
      settle();
      if (phase === "idle") {
        /* From the waiting state: the stamp undrawn at its left (or, calm,
           whole and unlit), the veil clear. */
        if (calm && stamp) {
          stamp.style.clipPath = "none";
          stamp.style.opacity = "0";
        }
      }
      note.setAttribute("data-work-soon-note", "shown");
      phase = "in";
      const seconds = calm ? SOON.calmSeconds : SOON.inSeconds;
      const easing = calm ? "linear" : SOON.inEasing;
      const into = [animate(veil, { opacity: 1 }, seconds, easing), animate(stamp, calm ? { opacity: 1 } : { clipPath: "inset(0 0 0 0)" }, seconds, easing)];
      running = into.filter((a): a is Animation => a !== null);
      const last = running[running.length - 1];
      last?.addEventListener(
        "finish",
        () => {
          if (phase !== "in") return;
          settle();
          phase = "shown";
        },
        { once: true },
      );
    }
    /* Held from now, after whatever of the entrance is left. */
    const ahead = entering ? (calm ? SOON.calmSeconds : SOON.inSeconds) : 0;
    hold = window.setTimeout(() => leave(calm), (ahead + SOON.holdSeconds) * 1000);
  }

  return { press, stop: clear };
}
