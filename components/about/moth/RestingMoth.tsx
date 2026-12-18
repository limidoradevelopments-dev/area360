"use client";

import { useEffect, useRef } from "react";

import MarkGlyph from "@/components/ui/MarkGlyph";
import { usePrefersReducedMotion } from "@/components/ui/usePrefersReducedMotion";

/**
 * ─── RestingMoth ───
 *
 * The promise's moth, written in its words, at rest on the about page's
 * surface (engine.ts; motion.ts says what a resting moth does). The box is
 * the mark's size and place (about.css); the canvas lies over it and a
 * margin round it (its turn, its raised wings, its shadow). A word in the
 * copy's voice, unseen, says which face and size its letters are drawn in.
 *
 * ITS ENGINE IS A CHUNK OF ITS OWN, asked for as the page mounts: it is on
 * the first screen. No WebGL2, a lost context, a chunk that never came: the
 * mark's own drawing stands in its place (data-about-moth="still"); no
 * scripting, the same (about.css).
 *
 * Decorative: its words are the home page's promise, read there; here it is
 * a picture, hidden from a reader.
 */
export interface RestingMothProps {
  className?: string;
  /**
   * Off by default: the moth alights and moves for everyone. When on and the
   * visitor prefers reduced motion, it is simply there, its light fading up.
   */
  respectReducedMotion?: boolean;
}

export default function RestingMoth({ className, respectReducedMotion = false }: RestingMothProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const type = useRef<HTMLSpanElement>(null);
  const prefersReduced = usePrefersReducedMotion();
  /* Read when it starts: a preference that flips later does not restart it. */
  const calm = useRef(respectReducedMotion && prefersReduced);

  useEffect(() => {
    const box = root.current;
    const area = canvas.current;
    const word = type.current;
    if (!box || !area || !word) return;
    let stop: (() => void) | null = null;
    let cancelled = false;
    import("./engine")
      .then(({ startMoth }) => {
        if (!cancelled) stop = startMoth({ root: box, canvas: area, type: word }, { calm: calm.current });
      })
      .catch(() => {
        if (!cancelled) box.setAttribute("data-about-moth", "still");
      });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, []);

  return (
    <div ref={root} data-about-moth="" aria-hidden="true" className={className}>
      <canvas ref={canvas} data-about-moth-canvas />
      <span ref={type} data-about-moth-type>
        moth
      </span>
      <span data-about-moth-still>
        <MarkGlyph />
      </span>
    </div>
  );
}
