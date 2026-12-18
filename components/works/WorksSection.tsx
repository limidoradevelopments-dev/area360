"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { CURRENT_LOAD } from "@/components/ui/current/motion";
import type { PictureHooks } from "@/components/ui/current/pictures";
import { wakeCurrent } from "@/components/ui/current/wake";
import EyeTag from "@/components/ui/EyeTag";
import { condenseTitle } from "@/components/ui/ink/title";
import { EYE_TAG_REDUCED } from "@/components/ui/motion";
import { wasSeen } from "@/components/ui/sight";
import { useStageReveal } from "@/components/ui/StageReveal";
import { usePrefersReducedMotion } from "@/components/ui/usePrefersReducedMotion";

import { FLOAT, TITLE } from "./motion";

/**
 * ─── WorksSection ───
 *
 * The works, the nav's #works (the user's frames, 2026-11-28): the
 * section's title on the page's axis — a statement in two lines, in the
 * title's face — and "WORKS" cut out of a strip at the left margin beside
 * it (ui/EyeTag, bare), and how many works there are at the right margin
 * (WorksCount: "(05)"), over the works' cards: five places, repeating, a
 * zig-zag down the page (works.css, THE PLACES), each its picture and
 * under it its name and its scope, linking to its own page
 * (app/works/[slug]).
 *
 * IT COMES UP OVER THE PROMISE (2026-11-27, the user: "this work section
 * comes top on it", as the moth explodes): drawn up a screen over the
 * promise's held stage while the moth's thrown letters are still flying —
 * those thrown toward the eye fly on in front of it (promise/assembly.ts).
 *
 * THE CARDS FLOAT AND RISE IN CSS (works.css, THE FLOAT, THE RISE): each at
 * its own depth over the page, and each coming up from the screen's foot
 * nearer the eye and leaning, to lie down on the page as it climbs:
 * scroll-driven animations on the compositor. ON A DESKTOP THEY ARE
 * FOLLOWED (float.ts, 2026-12-01): each card trails the scroll at the hero
 * camera's weight and settles when the page stops — its code asked for as
 * the section nears, the stylesheet moving the cards until it comes.
 *
 * THE HEAD'S ENTRANCE, ONCE it is seen and the curtain has lifted: the tag
 * draws its strip in (ui/EyeTag, held by `ready`) and the title CONDENSES
 * OUT OF INK beside it (2026-12-09, the user: the main titles' entrance;
 * ui/ink, motion.ts TITLE). The cards are simply there (2026-11-11).
 *
 * THE CURRENT (ui/current, 2026-12-04): the hand over a picture moves the
 * water it lies under, and the picture is drawn out along its way and comes
 * back. ITS OWN CHUNK, asked for only where a hand can hover (a mouse, a
 * pen: never touch, whose movement is the scroll), and made ready on the way
 * down to here, never in the middle of the moth's flight (ui/current/wake.ts).
 *
 * ITS WORDS AND CARDS ARE MADE ON THE SERVER (Works.tsx) and handed in: the
 * works and their pictures stay out of the page's script, which carries only
 * what moves.
 */
export interface WorksSectionProps {
  /** The title, the section's h2 (WorksTitle), its id `headingId`. */
  title: ReactNode;
  headingId: string;
  /** The tag's word, at the left margin (ui/EyeTag). */
  tag: string;
  /** How many works there are, at the right margin (WorksCount). */
  count: ReactNode;
  /** The cards, in the composition's order (WorkCard). */
  cards: ReactNode;
  className?: string;
  /**
   * Off by default: the motion plays for everyone. When on and the visitor
   * prefers reduced motion, the cards stand where the grid lays them (no
   * float, no rise), nothing moves under the hand, and the tag and the title
   * only fade in (no ink).
   */
  respectReducedMotion?: boolean;
}

/* The current's canvas is laid in the link, which floats with the card. */
const PICTURES: PictureHooks = { frame: "[data-work-media]", stage: "[data-work-link]", image: "img[data-work-image]" };

export default function WorksSection({ title, headingId, tag, count, cards, className, respectReducedMotion = false }: WorksSectionProps) {
  const section = useRef<HTMLElement>(null);
  const { revealed } = useStageReveal();

  const prefersReduced = usePrefersReducedMotion();
  const calm = respectReducedMotion && prefersReduced;

  /* The float, followed: on a desktop, once the section nears. A window
     narrowed to a phone's width gives the cards back to the stylesheet's
     column. */
  useEffect(() => {
    const root = section.current;
    if (!revealed || !root || calm) return;
    const media = window.matchMedia(FLOAT.media);
    let stop: (() => void) | null = null;
    let cancelled = false;
    let seen = false;
    const apply = () => {
      if (cancelled || !seen) return;
      if (!media.matches) {
        stop?.();
        stop = null;
        return;
      }
      if (stop) return;
      import("./float")
        .then(({ followFloat }) => {
          if (!cancelled && media.matches && !stop) stop = followFloat(root);
        })
        .catch(() => {});
    };
    const near = new IntersectionObserver(
      (entries) => {
        if (!wasSeen(entries)) return;
        near.disconnect();
        seen = true;
        apply();
      },
      { rootMargin: FLOAT.loadMargin },
    );
    near.observe(root);
    media.addEventListener("change", apply);
    return () => {
      cancelled = true;
      near.disconnect();
      media.removeEventListener("change", apply);
      stop?.();
    };
  }, [revealed, calm]);

  /* The title, once most of it is seen: out of ink, or faded in where there
     is none (or under reduced motion). */
  useEffect(() => {
    const title = section.current?.querySelector<HTMLElement>("[data-works-title]");
    if (!revealed || !title) return;
    let stop: (() => void) | null = null;
    const watch = new IntersectionObserver(
      (entries) => {
        if (!wasSeen(entries)) return;
        watch.disconnect();
        stop = condenseTitle(title, { at: TITLE.at, rise: null, calm: calm ? EYE_TAG_REDUCED : null });
      },
      { threshold: TITLE.threshold },
    );
    watch.observe(title);
    return () => {
      watch.disconnect();
      stop?.();
    };
  }, [revealed, calm]);

  /* The current: where a hand can hover, ready before the section is up. */
  useEffect(() => {
    const root = section.current;
    if (!revealed || !root || calm) return;
    return wakeCurrent(root, PICTURES, CURRENT_LOAD.works);
  }, [revealed, calm]);

  return (
    <section
      ref={section}
      id="works"
      aria-labelledby={headingId}
      data-works
      data-works-calm={calm ? "" : undefined}
      className={className}
    >
      <header data-works-head>
        {/* The tag first: left of the title at every size, so first for a
            reader too (AGENTS.md §9: the source is the reading order). */}
        <EyeTag word={tag} ready={revealed} respectReducedMotion={respectReducedMotion} />
        {title}
        {count}
      </header>
      {cards}
    </section>
  );
}
