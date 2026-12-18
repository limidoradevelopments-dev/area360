"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { flushSync } from "react-dom";

import { raiseLines, type LineCue } from "@/components/ui/raiseLines";
import RevealLine from "@/components/ui/RevealLine";
import { useLenis } from "@/components/ui/SmoothScroll";
import { useStageReveal } from "@/components/ui/StageReveal";
import { usePrefersReducedMotion } from "@/components/ui/usePrefersReducedMotion";

import HeaderClock from "./HeaderClock";
import HeaderContact from "./HeaderContact";
import HeaderMark from "./HeaderMark";
import HeaderNav from "./HeaderNav";
import HeaderRole from "./HeaderRole";
import { HEADER_MENU } from "./content";
import { HEADER_ENTRANCE, HEADER_REDUCED, MENU } from "./motion";

/**
 * ─── SiteHeader ───
 *
 * The site's head over the hero's frame (header.css): on a desktop the
 * mark, the nav, the role and the clock on one cap line; on a phone the
 * mark, the contact and a menu button, the other three behind it in the
 * menu. ONE SET OF PARTS: the menu is a box only on a phone; on a desktop
 * its parts stand on the header's grid. The source runs mark, the phone's
 * actions, then the menu's parts, so a phone tabs from the button into the
 * menu and a desktop reads mark, nav, role, clock.
 *
 * THE ENTRANCE waits for the curtain (StageReveal) and plays near the end
 * of the hero's opening shot (motion.ts): every line drops into its mask,
 * on the compositor; a page with no hero names its own moment
 * (`entranceAt`). The menu's lines drop in again each time it opens.
 */
export interface SiteHeaderProps {
  className?: string;
  /**
   * Seconds after the stage is revealed that the first line drops: the
   * hero's opening shot's cue by default (motion.ts HEADER_ENTRANCE.at); a
   * page without the hero sets its own.
   */
  entranceAt?: number;
  /**
   * Off by default: the motion plays for everyone. When on and the visitor
   * prefers reduced motion, the lines lose their drop and only fade in.
   */
  respectReducedMotion?: boolean;
}

const lineOf = { ...HEADER_ENTRANCE.line, easing: HEADER_ENTRANCE.ease };

export default function SiteHeader({ className, entranceAt = HEADER_ENTRANCE.at, respectReducedMotion = false }: SiteHeaderProps) {
  const scope = useRef<HTMLElement>(null);
  const { revealed } = useStageReveal();
  const lenis = useLenis();
  const menuId = useId();
  const [open, setOpen] = useState(false);

  /* Read once, when the entrance plays: a preference that flips later must
     not replay it. */
  const prefersReduced = usePrefersReducedMotion();
  const calm = respectReducedMotion && prefersReduced;
  const calmAtEntrance = useRef(calm);
  useEffect(() => {
    calmAtEntrance.current = calm;
  }, [calm]);

  /* What stops the menu's lines: its share of the entrance, then each
     opening's. */
  const stopMenuLines = useRef<() => void>(() => {});

  useEffect(() => {
    const root = scope.current;
    if (!revealed || !root) return;
    const m = HEADER_ENTRANCE;
    const fade = calmAtEntrance.current ? HEADER_REDUCED : null;
    const cues: LineCue[] = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal-line]"), (el, k) => ({
      el,
      at: entranceAt + k * m.stagger,
    }));
    const inMenu = (cue: LineCue) => cue.el.closest("[data-header-menu]") !== null;
    const stopBar = raiseLines(cues.filter((cue) => !inMenu(cue)), lineOf, fade);
    stopMenuLines.current = raiseLines(cues.filter(inMenu), lineOf, fade);
    return () => {
      stopBar();
      stopMenuLines.current();
    };
  }, [revealed, entranceAt]);

  /* SHUT: the night goes, then the menu is out of the tree. */
  const closing = useRef<Animation | null>(null);
  const shut = () => {
    const panel = scope.current?.querySelector<HTMLElement>("[data-header-menu]");
    if (!panel || closing.current) return;
    closing.current = panel.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: MENU.close.seconds * 1000,
      easing: MENU.close.ease,
      fill: "forwards",
    });
    closing.current.finished
      .catch(() => undefined)
      .then(() => {
        setOpen(false);
        closing.current?.cancel();
        closing.current = null;
      });
  };

  /* OPENED: before the first paint of the open state, the night comes in
     from nothing and the menu's lines drop in again from their pre-state.
     Escape shuts it, and so does a screen that grows past a phone's. */
  useLayoutEffect(() => {
    const panel = scope.current?.querySelector<HTMLElement>("[data-header-menu]");
    if (!open || !panel) return;
    const fade = calmAtEntrance.current ? HEADER_REDUCED : null;
    panel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MENU.open.seconds * 1000, easing: MENU.open.ease });
    stopMenuLines.current();
    const lines = Array.from(panel.querySelectorAll<HTMLElement>("[data-reveal-line]"));
    for (const el of lines) el.style.transform = "";
    stopMenuLines.current = raiseLines(
      lines.map((el, k) => ({ el, at: MENU.lineAt + k * MENU.stagger })),
      lineOf,
      fade,
    );

    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") shut();
    };
    const wide = window.matchMedia("(min-width: 768px)");
    const grow = () => {
      if (wide.matches) setOpen(false);
    };
    document.addEventListener("keydown", key);
    wide.addEventListener("change", grow);
    return () => {
      document.removeEventListener("keydown", key);
      wide.removeEventListener("change", grow);
    };
  }, [open]);

  /* A link in the open menu: the menu goes at once and the page scrolls on
     once the root is free to (Lenis stands still while it is clipped). */
  const follow = (event: MouseEvent<HTMLDivElement>) => {
    const link = (event.target as HTMLElement).closest<HTMLAnchorElement>("a[href^='#']");
    if (!open || !link) return;
    event.preventDefault();
    flushSync(() => setOpen(false));
    const hash = link.getAttribute("href") ?? "#top";
    requestAnimationFrame(() => {
      if (lenis) lenis.scrollTo(hash === "#top" ? 0 : hash, { force: true });
      else document.querySelector(hash)?.scrollIntoView();
    });
  };

  return (
    <header ref={scope} data-site-header data-reveal-drop data-menu-open={open ? "" : undefined} className={className}>
      <HeaderMark />
      <div data-header-actions>
        <HeaderContact />
        <button
          type="button"
          data-header-menu-button
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => (open ? shut() : setOpen(true))}
        >
          <RevealLine>{open ? HEADER_MENU.close : HEADER_MENU.open}</RevealLine>
        </button>
      </div>
      <div id={menuId} data-header-menu onClickCapture={follow}>
        <HeaderNav />
        <HeaderRole />
        <HeaderClock />
      </div>
    </header>
  );
}
