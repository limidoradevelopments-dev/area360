"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { CURRENT_LOAD } from "@/components/ui/current/motion";
import type { PictureHooks } from "@/components/ui/current/pictures";
import { wakeCurrent } from "@/components/ui/current/wake";
import { revealBlocks } from "@/components/ui/revealBlocks";
import { usePrefersReducedMotion } from "@/components/ui/usePrefersReducedMotion";

import { ABOUT_ENTRANCE, ABOUT_REDUCED } from "./motion";

/**
 * ─── AboutHeroSection ───
 *
 * The about page's first screen (AboutHero lays its parts): the shell that
 * plays its arrival — the surface's light up out of the night, then every
 * line over it dropping into its mask in reading order and the portrait
 * floating up (motion.ts) — and wakes the hand's water over the portrait,
 * as over every picture on the site (ui/current), once the page is calm.
 * The moth alights on its own clock (moth/).
 *
 * Its arrival plays on every arrival: a load, or a page turned to without
 * one (ui/turning.ts), under the turn's veil lifting.
 */
export interface AboutHeroSectionProps {
  children: ReactNode;
  /** The h1's id: the section is labelled by it. */
  labelledBy: string;
  className?: string;
  /**
   * Off by default: the motion plays for everyone. When on and the visitor
   * prefers reduced motion, the lines and the portrait only fade in and the
   * hand does not move the portrait.
   */
  respectReducedMotion?: boolean;
}

/* The portrait under the water: its box, the figure that holds it, and the
   picture. */
const PICTURES: PictureHooks = { frame: "[data-about-glass]", stage: "[data-about-portrait]", image: "img[data-about-image]" };

export default function AboutHeroSection({ children, labelledBy, className, respectReducedMotion = false }: AboutHeroSectionProps) {
  const section = useRef<HTMLElement>(null);
  const prefersReduced = usePrefersReducedMotion();
  /* Read once, when the arrival plays. */
  const calm = useRef(respectReducedMotion && prefersReduced);

  useEffect(() => {
    const root = section.current;
    if (!root) return;
    const quiet = calm.current;

    /* THE SURFACE'S LIGHT, on the compositor, let go once up. */
    const surface = root.querySelector<HTMLElement>("[data-about-surface]");
    const light = surface?.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: (quiet ? ABOUT_REDUCED.surfaceSeconds : ABOUT_ENTRANCE.surface.seconds) * 1000,
      easing: quiet ? "linear" : ABOUT_ENTRANCE.surface.easing,
      fill: "both",
    });
    light?.addEventListener(
      "finish",
      () => {
        if (surface) surface.style.opacity = "1";
        light.cancel();
      },
      { once: true },
    );

    /* THE WORDS, top to bottom, from their cue. */
    const grid = root.querySelector<HTMLElement>("[data-about-hero-grid]");
    let stopWords = () => {};
    const cue = window.setTimeout(() => {
      if (grid) stopWords = revealBlocks([grid], { threshold: 0, lineStagger: ABOUT_ENTRANCE.lineStagger, calm: quiet });
    }, ABOUT_ENTRANCE.words * 1000);

    const stopCurrent = quiet ? () => {} : wakeCurrent(root, PICTURES, CURRENT_LOAD.page);
    return () => {
      light?.cancel();
      window.clearTimeout(cue);
      stopWords();
      stopCurrent();
    };
  }, []);

  return (
    <section ref={section} aria-labelledby={labelledBy} data-about-hero data-reveal-drop className={className}>
      {children}
    </section>
  );
}
