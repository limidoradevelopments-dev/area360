"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { revealBlocks } from "@/components/ui/revealBlocks";
import { usePrefersReducedMotion } from "@/components/ui/usePrefersReducedMotion";

import { ABOUT_ENTRANCE } from "./motion";

/**
 * ─── AboutFlow ───
 *
 * The about page under its first screen — the statement, how the work is
 * done, the questions — and their entrance: each block as it comes onto
 * the screen (ui/revealBlocks: its rules drawn out from their centres, its
 * lines rising into their masks in reading order), blocks that come
 * together a sequence's pitch apart. The parts are server components
 * handed in.
 */
export interface AboutFlowProps {
  children: ReactNode;
  /**
   * Off by default: the motion plays for everyone. When on and the visitor
   * prefers reduced motion, every block only fades in.
   */
  respectReducedMotion?: boolean;
}

export default function AboutFlow({ children, respectReducedMotion = false }: AboutFlowProps) {
  const root = useRef<HTMLDivElement>(null);
  const prefersReduced = usePrefersReducedMotion();
  const calm = useRef(respectReducedMotion && prefersReduced);

  useEffect(() => {
    const flow = root.current;
    if (!flow) return;
    return revealBlocks(Array.from(flow.querySelectorAll<HTMLElement>("[data-reveal-block]")), {
      threshold: ABOUT_ENTRANCE.threshold,
      pitch: ABOUT_ENTRANCE.pitch,
      lineStagger: ABOUT_ENTRANCE.lineStagger,
      calm: calm.current,
    });
  }, []);

  return (
    <div ref={root} data-about-flow>
      {children}
    </div>
  );
}
