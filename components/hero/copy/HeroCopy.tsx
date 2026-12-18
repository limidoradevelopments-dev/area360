"use client";

import { useEffect, useRef } from "react";

import { condenseTitle, prepareInkWhenIdle } from "@/components/ui/ink/title";
import { raiseLines, type LineCue } from "@/components/ui/raiseLines";
import { useStageReveal } from "@/components/ui/StageReveal";
import { usePrefersReducedMotion } from "@/components/ui/usePrefersReducedMotion";

import { HERO_LEDE, HERO_TITLE } from "../content";
import HeroContact from "./HeroContact";
import HeroLede from "./HeroLede";
import HeroTitle from "./HeroTitle";
import HeroYear from "./HeroYear";
import { COPY_ENTRANCE, COPY_REDUCED } from "./motion";

/**
 * ─── HeroCopy ───
 *
 * The words over the scene, on the page's grid (copy.css): the headline,
 * the manifesto and the contact on ONE FIRST BASELINE, and the year at the
 * foot. A layer that never takes the pointer but at its link: the scene
 * reads the hand through it.
 *
 * Owns the words' entrance: it waits for the curtain (StageReveal), then
 * the headline CONDENSES OUT OF INK where it stands (ui/ink, 2026-12-09)
 * and the manifesto drops in after it; the contact and the year arrive
 * with the chrome (motion.ts), every line but the headline's dropping into
 * its own mask, on the compositor.
 *
 * THE INK IS MADE UNDER THE CURTAIN: asked for once the scene is measured
 * and held (`sceneSettled`), when the GPU draws nothing of the hero's and
 * the curtain stands for at least another second, so the headline's first
 * frame is ready before its cue.
 */
export interface HeroCopyProps {
  /** The headline's id: the section is labelled by it. */
  headingId: string;
  /** The scene is measured and held, or there is none: the ink may be
   *  made. */
  sceneSettled: boolean;
  /**
   * Off by default: the motion plays for everyone. When on and the visitor
   * prefers reduced motion, the lines lose their drop and only fade in.
   */
  respectReducedMotion?: boolean;
}

export default function HeroCopy({ headingId, sceneSettled, respectReducedMotion = false }: HeroCopyProps) {
  const scope = useRef<HTMLDivElement>(null);
  const { revealed } = useStageReveal();

  /* Read once, when the entrance plays: a preference that flips later must
     not replay it. */
  const prefersReduced = usePrefersReducedMotion();
  const calm = respectReducedMotion && prefersReduced;
  const calmAtEntrance = useRef(calm);
  useEffect(() => {
    calmAtEntrance.current = calm;
  }, [calm]);

  useEffect(() => {
    if (sceneSettled) return prepareInkWhenIdle();
  }, [sceneSettled]);

  useEffect(() => {
    const root = scope.current;
    if (!revealed || !root) return;
    const m = COPY_ENTRANCE;
    const calm = calmAtEntrance.current ? COPY_REDUCED : null;
    const part = (selector: string, at: number, stagger: number): LineCue[] =>
      Array.from(root.querySelectorAll<HTMLElement>(`${selector} [data-reveal-line]`), (el, k) => ({
        el,
        at: at + k * stagger,
      }));
    /* Both of the manifesto's breaks, each counted on its own: the one
       shown lands in turn, the other (undisplayed) lands where it stands. */
    const cues = [
      ...part('[data-hero-lede-lines="wide"]', m.lede.at, m.lede.stagger),
      ...part('[data-hero-lede-lines="narrow"]', m.lede.at, m.lede.stagger),
      ...part("[data-hero-contact]", m.contact.at, 0),
      ...part("[data-hero-year]", m.year.at, 0),
    ];
    const stopLines = raiseLines(cues, { ...m.line, easing: m.ease }, calm);
    const title = root.querySelector<HTMLElement>("[data-hero-title]");
    const stopTitle = title
      ? condenseTitle(title, { at: m.title.at, rise: { ...m.line, easing: m.ease, stagger: m.title.stagger }, calm })
      : null;
    return () => {
      stopLines();
      stopTitle?.();
    };
  }, [revealed]);

  return (
    <div ref={scope} data-hero-copy data-reveal-drop>
      <HeroTitle id={headingId} lines={HERO_TITLE} />
      <HeroLede lede={HERO_LEDE} />
      <HeroContact />
      <HeroYear />
    </div>
  );
}
