"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";

import { bindVeil, markOpened, leftAt, openVeil, rememberScroll } from "./turning";
import { useLenis } from "./SmoothScroll";

/**
 * ─── PageTurn ───
 *
 * The layout's part of a page turned without a reload (ui/turning.ts):
 * the veil of night a press draws over the page that is leaving, and where
 * the page that comes is put once it is in:
 *
 *   A PRESS       at its top, or at the section the link named (/#works):
 *                 Next is told not to scroll (SiteLink), so the page's own
 *                 smooth scroll (Lenis) is moved with it and never glides
 *                 on from the last page's wheel.
 *   BACK, FORWARD where that page was left (the home page restores
 *                 nothing itself: preloader/opening.ts).
 *
 * Then the veil lifts. Both in the layout effect of the commit that brought
 * the page, before it is painted.
 */
export default function PageTurn() {
  const pathname = usePathname();
  const lenis = useLenis();
  const veil = useRef<HTMLDivElement>(null);
  const settled = useRef(pathname);
  const popped = useRef(false);

  /* The document's first page is on the screen: every page after it comes
     by the router. */
  useLayoutEffect(() => {
    markOpened();
    bindVeil(veil.current);
    return () => bindVeil(null);
  }, []);

  useEffect(() => {
    const onScroll = () => rememberScroll();
    const onPop = () => {
      popped.current = true;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("popstate", onPop);
    };
  }, []);

  useLayoutEffect(() => {
    if (pathname === settled.current) return;
    settled.current = pathname;
    /* The page's height is the new page's now: Lenis clamps to the old one
       until it is told. (Lenis arriving later re-runs this with the page
       already settled: nothing.) */
    const smooth = lenis;
    smooth?.resize();
    let top = 0;
    if (popped.current) top = leftAt(pathname);
    else if (window.location.hash) {
      const target = sectionOf(window.location.hash);
      if (target) top = target.getBoundingClientRect().top + window.scrollY - (Number.parseFloat(getComputedStyle(target).scrollMarginTop) || 0);
    }
    popped.current = false;
    window.scrollTo({ top, behavior: "instant" });
    smooth?.scrollTo(top, { immediate: true, force: true });
    openVeil();
  }, [pathname, lenis]);

  return <div ref={veil} data-page-veil="" aria-hidden="true" />;
}

function sectionOf(hash: string): HTMLElement | null {
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    return null;
  }
}
