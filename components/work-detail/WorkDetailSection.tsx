"use client";

import { useEffect, useRef, useState } from "react";

import { CURRENT_LOAD } from "@/components/ui/current/motion";
import type { PictureHooks } from "@/components/ui/current/pictures";
import { wakeCurrent } from "@/components/ui/current/wake";
import { floatCards, type CardCue } from "@/components/ui/floatCards";
import { wasSeen } from "@/components/ui/sight";
import { arrivedByRoute } from "@/components/ui/turning";
import { usePrefersReducedMotion } from "@/components/ui/usePrefersReducedMotion";
import type { Work } from "@/components/works/content";

import WorkFoot from "./WorkFoot";
import WorkPanel from "./WorkPanel";
import WorkPictures from "./WorkPictures";
import { WORK_TOGGLE } from "./content";
import { playFoot, playPanel } from "./entrance";
import { startFold } from "./fold";
import { WORK_ENTRANCE, WORK_REDUCED } from "./motion";

/**
 * ─── WorkDetailSection ───
 *
 * A work's own page (the user's frames, 2026-11-11: their 1920 frame, its
 * grid overlay and their phone frames, open and folded). ONE TEMPLATE FOR
 * EVERY WORK (app/works/[slug]), made at the build from its entry in
 * components/works/content.ts.
 *
 * ON A WIDE SCREEN, A SPREAD: the work's words on the left five columns,
 * held at the top of the screen (WorkPanel), its foot held at the bottom
 * (WorkFoot), while its pictures scroll past on the right seven
 * (WorkPictures). ON A PHONE, ONE COLUMN: the panel stays at the top, its
 * details folding away as the pictures come up and opening again from its
 * toggle (fold.ts), and the foot ends the page.
 *
 * THE ENTRANCE, ONCE, as the page opens (entrance.ts): top to bottom, every
 * line drops into its mask, the dots draw in; each picture floats up as it
 * comes into view. Web Animations: no GSAP on the page (AGENTS.md,
 * Loading). ON EVERY ARRIVAL: a load, or a page turned to without one
 * (ui/turning.ts: a work's card on the home page, the foot's way on from
 * another work), when it waits for the night over the page to begin
 * lifting (motion.ts WORK_ENTRANCE.turned). It stands a soft leaving as
 * well: every effect's undo is whole, the page going under the turn's
 * night and the next one put in under it.
 *
 * THE CURRENT (2026-11-11, the user: the works' "mouse movement shader" over
 * these pictures too; 2026-12-04, "every image"): the hand moves the water
 * each picture lies under, as it does over the works' cards (ui/current, its
 * own chunk, shared with the home page's), asked for only where a hand can
 * hover (a mouse, a pen: never touch) once the page's entrance has landed.
 *
 * A PANEL TALLER THAN THE SCREEN (a laptop's short screen, a phone on its
 * side): it is measured, and held by its foot instead, above the page's
 * foot, so every word of it can be scrolled to (work-detail.css).
 */
export interface WorkDetailSectionProps {
  work: Work;
  /** The work after it, for the foot's way on. */
  next: Work;
  /**
   * Off by default: the motion plays for everyone. When on and the visitor
   * prefers reduced motion, lines, dots and pictures only fade in, and the
   * phone's details go and come without the pictures travelling.
   */
  respectReducedMotion?: boolean;
}

const TITLE_ID = "work-title";
const DETAILS_ID = "work-details";
/* The phone's band (AGENTS.md: the two breakpoints). */
const PHONE = "(max-width: 767.98px)";
/* The current's pictures here: each in its own box, filling it; the canvas
   laid in the figure, past the box's clip. */
const PICTURES: PictureHooks = { frame: "[data-wp-glass]", stage: "[data-wp-figure]", image: "img[data-wp-image]" };

export default function WorkDetailSection({ work, next, respectReducedMotion = false }: WorkDetailSectionProps) {
  const page = useRef<HTMLElement>(null);

  /* Read once, when an entrance plays: a preference that flips later must
     not replay it. */
  const prefersReduced = usePrefersReducedMotion();
  const calm = respectReducedMotion && prefersReduced;
  const calmAtEntrance = useRef(calm);
  useEffect(() => {
    calmAtEntrance.current = calm;
  }, [calm]);

  /* Arrived at by a page turn, the entrance waits for the night to begin
     lifting. Read as the page is first drawn — false on the server and as
     a load hydrates, before the layout marks the document opened
     (ui/turning.ts) — and never again. */
  const [lead] = useState(() => (typeof window !== "undefined" && arrivedByRoute() ? WORK_ENTRANCE.turned : 0));

  /* The panel's entrance, then, on a phone, its fold. The fold waits for
     the entrance: both move the details' lines. */
  useEffect(() => {
    const root = page.current;
    const panel = root?.querySelector<HTMLElement>("[data-wp-panel]");
    if (!root || !panel) return;
    let alive = true;
    let entered = false;
    let stopEntrance: (() => void) | null = null;
    let stopFold: (() => void) | null = null;
    let timer = 0;
    const phone = window.matchMedia(PHONE);

    const syncFold = () => {
      if (!alive || !entered) return;
      const details = root.querySelector<HTMLElement>("[data-wp-details]");
      const toggle = root.querySelector<HTMLButtonElement>("[data-wp-toggle]");
      if (phone.matches && details && toggle && !stopFold) {
        const movers = Array.from(root.querySelectorAll<HTMLElement>("[data-wp-media], [data-wp-foot]"));
        stopFold = startFold({ root, details, toggle, movers }, { calm: calmAtEntrance.current, labels: WORK_TOGGLE });
      } else if (!phone.matches && stopFold) {
        stopFold();
        stopFold = null;
      }
    };
    phone.addEventListener("change", syncFold);

    /* Its paragraphs are split into the lines the browser drew: in the
       face they are drawn in. */
    document.fonts.ready.then(() => {
      if (!alive) return;
      const entrance = playPanel(panel, lead, calmAtEntrance.current);
      stopEntrance = entrance.stop;
      timer = window.setTimeout(() => {
        entered = true;
        syncFold();
      }, entrance.seconds * 1000);
    });

    return () => {
      alive = false;
      phone.removeEventListener("change", syncFold);
      window.clearTimeout(timer);
      stopEntrance?.();
      stopFold?.();
    };
  }, [lead]);

  /* The foot, as it comes into view: with the panel's last lines on a wide
     screen (it is there from the start), at the page's end on a phone. */
  useEffect(() => {
    const foot = page.current?.querySelector<HTMLElement>("[data-wp-foot]");
    if (!foot) return;
    const opened = performance.now();
    let stop: (() => void) | null = null;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!wasSeen(entries)) return;
        observer.disconnect();
        const waited = (performance.now() - opened) / 1000;
        stop = playFoot(foot, Math.max(0, lead + WORK_ENTRANCE.footAt - waited), calmAtEntrance.current);
      },
      { threshold: 0.5 },
    );
    observer.observe(foot);
    return () => {
      observer.disconnect();
      stop?.();
    };
  }, [lead]);

  /* The pictures, each as it comes into view: those that come in
     together, top to bottom; the first screen's after the panel's first
     lines. */
  useEffect(() => {
    const root = page.current;
    if (!root) return;
    const opened = performance.now();
    const stops: (() => void)[] = [];
    const observer = new IntersectionObserver(
      (entries) => {
        const arriving = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (!arriving.length) return;
        const wait = Math.max(0, lead + WORK_ENTRANCE.firstCardAt - (performance.now() - opened) / 1000);
        const cues: CardCue[] = arriving.map((entry, k) => {
          observer.unobserve(entry.target);
          return { el: entry.target as HTMLElement, at: wait + k * WORK_ENTRANCE.cardStagger };
        });
        stops.push(floatCards(cues, calmAtEntrance.current ? WORK_REDUCED : null));
      },
      { threshold: WORK_ENTRANCE.cardThreshold },
    );
    for (const card of root.querySelectorAll("[data-wp-media] [data-reveal-card]")) observer.observe(card);
    return () => {
      observer.disconnect();
      for (const stop of stops) stop();
    };
  }, [lead]);

  /* The current: where a hand can hover, once the entrance has landed. */
  useEffect(() => {
    const media = page.current?.querySelector<HTMLElement>("[data-wp-media]");
    if (!media || calm) return;
    return wakeCurrent(media, PICTURES, CURRENT_LOAD.page);
  }, [calm]);

  /* The panel's and the foot's heights, for holding a panel taller than the
     screen by its foot (work-detail.css). Written to the page as custom
     properties: read by its one sticky rule, nothing else. */
  useEffect(() => {
    const root = page.current;
    const panel = root?.querySelector<HTMLElement>("[data-wp-panel]");
    const foot = root?.querySelector<HTMLElement>("[data-wp-foot]");
    if (!root || !panel || !foot) return;
    const observer = new ResizeObserver(() => {
      root.style.setProperty("--size-wp-panel", `${panel.offsetHeight}px`);
      root.style.setProperty("--size-wp-foot", `${foot.offsetHeight}px`);
    });
    observer.observe(panel);
    observer.observe(foot);
    return () => observer.disconnect();
  }, []);

  return (
    <article ref={page} aria-labelledby={TITLE_ID} data-work-page>
      <WorkPanel work={work} titleId={TITLE_ID} detailsId={DETAILS_ID} />
      <WorkPictures work={work} />
      <WorkFoot next={next} />
    </article>
  );
}
