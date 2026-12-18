"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

import { hoversFinely, STRATA, type FrameBreakSize } from "./frameBreakCore";

/**
 * ─── FrameBreak ───
 *
 * Put inside a main call to act (a link or a button: its last child), with
 * the word it shows. While the hand is on it the FRAME BREAKS round it —
 * the word and whatever is behind it, the hero's scene, a picture, the
 * night — cut through the word's middle as the curtain cuts its words: a
 * small word once, through its centre; a large word (`size`) in three
 * strata, its cap height in even thirds, the middle one on its centre
 * (frame-break.css). IN A BURST, a third of a second: three pulses of 1/16
 * s, each throwing it to another place and weaker than the last, other
 * pieces of the frame breaking round it in a ring further out each pulse,
 * then home in one move; an aftershock now and then while the hand stays,
 * or once a hover, `repeat` off (the services' names) — (ui/motion.ts
 * FRAME_BREAK, frame-break.css; who draws what: ui/frameBreakCore.ts).
 *
 *   THE WORD     its copies, each clipped to a stratum, moved a little by a
 *                transform, and round a large word a soft double: every
 *                browser.
 *   BEHIND IT    the surface behind, where it draws its own break (the
 *                hero's scene, in every browser); else, in Chromium, three
 *                bands of SVG backdrop filters, an offset and a blur across
 *                each, and the pieces round them; else (Safari, Firefox over a picture) the frame holds.
 *
 * This is the markup only: what runs it (ui/frameBreakDrive.ts) is its own
 * chunk, asked for once the page is idle and only where a pointer hovers
 * finely — a touch's press is not a hover, and a phone never fetches it.
 * Between beats and with no hand nothing is laid out, filtered or run.
 *
 * Signature motion: it plays for everyone unless `respectReducedMotion` is
 * on and the visitor asks for less, when nothing breaks.
 */
export interface FrameBreakProps {
  /** The word as the link shows it, with anything drawn round it that
   *  should break with it (its copies are cut from it). */
  word: ReactNode;
  /** "small" (the default: a call to act in the support voice) is cut
   *  once, through its centre; "large" (a marquee's name) in three strata
   *  (FRAME_BREAK.shear, .letters). */
  size?: FrameBreakSize;
  /** Aftershocks while the hand stays (the default, the contact's way);
   *  false breaks it ONCE A HOVER (the services' names). */
  repeat?: boolean;
  /** A selector for an ancestor whose hover breaks it, where the press
   *  area is larger than the word (a row of a list); none, the link. */
  trigger?: string;
  respectReducedMotion?: boolean;
}

/* Asked for once the page is idle, at the latest this long after. */
const IDLE_TIMEOUT_MS = 2000;

export default function FrameBreak({ word, size = "small", repeat = true, trigger, respectReducedMotion = false }: FrameBreakProps) {
  const cuts = size === "large" ? 3 : 1;
  /* useId's own characters are not a url() fragment's. */
  const id = `fb${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const filtersRef = useRef<SVGSVGElement>(null);
  const layerRef = useRef<HTMLSpanElement>(null);
  const wordRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const filters = filtersRef.current;
    const layer = layerRef.current;
    const copies = wordRef.current;
    const link = layer?.parentElement;
    if (!filters || !layer || !copies || !link || !hoversFinely()) return;
    if (respectReducedMotion && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const hover = (trigger ? link.closest<HTMLElement>(trigger) : null) ?? link;
    let stop: (() => void) | null = null;
    let cancelled = false;
    const load = () => {
      import("./frameBreakDrive")
        .then(({ driveFrameBreak }) => {
          if (!cancelled) stop = driveFrameBreak({ link, layer, copies, filters, id, trigger: hover, size, repeat });
        })
        .catch(() => {
          /* No break: the word stands whole, as a link. */
        });
    };
    /* Safari has no idle callback: a timer stands in. */
    const idles = typeof window.requestIdleCallback === "function";
    const idle = idles ? window.requestIdleCallback(load, { timeout: IDLE_TIMEOUT_MS }) : window.setTimeout(load, IDLE_TIMEOUT_MS);
    return () => {
      cancelled = true;
      if (idles) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      stop?.();
    };
  }, [id, size, repeat, trigger, respectReducedMotion]);

  return (
    <>
      <svg ref={filtersRef} data-frame-break-filters aria-hidden="true" focusable="false">
        {STRATA.map((name, i) => (
          <filter key={name} id={`${id}-${i}`} x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
            <feOffset dx="0" dy="0" />
            <feGaussianBlur stdDeviation="0 0" />
          </filter>
        ))}
        <filter id={`${id}-echo`} x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
          <feOffset dx="0" dy="0" />
          <feGaussianBlur stdDeviation="0" />
        </filter>
      </svg>
      <span ref={layerRef} data-frame-break data-frame-break-cuts={cuts} aria-hidden="true">
        {STRATA.map((name) => (
          <span key={name} data-frame-break-stratum={name} />
        ))}
        <span data-frame-break-echo />
      </span>
      <span ref={wordRef} data-frame-break-word data-frame-break-cuts={cuts} aria-hidden="true">
        {STRATA.map((name) => (
          <span key={name} data-frame-break-cut={name}>
            <span>{word}</span>
          </span>
        ))}
        {/* A LARGE WORD'S ALONE: round 12 px of type it was not seen, and its
            blur, made on the first hover, held the page a quarter second
            (measured 2026-12-04, a cold visit). */}
        {size === "large" && <span data-frame-break-mist>{word}</span>}
      </span>
    </>
  );
}
