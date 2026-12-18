/**
 * ─── turning ───
 *
 * THE SITE TURNS ITS PAGES WITHOUT A RELOAD (2026-12-17, the user: a press
 * that goes to another page "reloads the tab … make it like a one web
 * application … but this needs to be a full static SEO friendly
 * structure"). Every page is still its own static document (a static
 * export: out/about.html is the whole page, read by any crawler); a press
 * from one to another is a client-side transition — Next fetches the next
 * page's own prerendered payload (out/about.txt) and swaps the page under
 * the layout, which stays (Lenis, the fonts, this veil).
 *
 * THE TURN, on THE BREATH (ui/rhythm.ts): the night is drawn over the page
 * that is leaving (LEAVE, a hand note: an exit accelerates away), the next
 * page is put in under it at its top (or at the section the link named),
 * and the night lifts off it (TIDE: the light comes back) as its own
 * entrance plays from its pre-states. A press, never a scroll, starts it:
 * the browser's back and forward come back at once, where the page was
 * left.
 *
 * This module is the turn's state, shared by the layout's PageTurn (the
 * veil, the scroll) and every SiteLink (the press); client only.
 */

import { LEAVE, TIDE } from "./rhythm";

export const PAGE_TURN = {
  /** The night drawn over the page that is leaving: an exit, a hand note. */
  close: { seconds: 0.32, ease: LEAVE.css },
  /** The night lifting off the page that has come, a word note on the tide
   *  — after one frame, so the page's pre-states are painted under it. */
  open: { seconds: 0.8, ease: TIDE.css, after: 0.04 },
} as const;

/* ── Has a page of this document been on the screen already? ──
 * Set by PageTurn once the document's first page is committed. A page
 * rendered after that came by the router, not by a load: the home page's
 * curtain stands for a load only (preloader/Preloader). Read while the page
 * renders (a state's first value), before its effects. */
let opened = false;

export function markOpened(): void {
  opened = true;
}

export function arrivedByRoute(): boolean {
  return opened;
}

/* ── The veil ── PageTurn's element, a screen of the night over the page. */
let veil: HTMLElement | null = null;
let moving: Animation | null = null;
let turning = false;

export function bindVeil(element: HTMLElement | null): void {
  moving?.cancel();
  moving = null;
  veil = element;
  turning = false;
}

/** Whether a turn is under way (a second press waits for the page). */
export function isTurning(): boolean {
  return turning;
}

/** The night over the page; resolves once it is whole. At once where there
 *  is no veil. */
export function closeVeil(): Promise<void> {
  turning = true;
  const el = veil;
  if (!el) return Promise.resolve();
  moving?.cancel();
  el.setAttribute("data-page-veil", "closed");
  const from = Number.parseFloat(getComputedStyle(el).opacity) || 0;
  const animation = el.animate([{ opacity: from }, { opacity: 1 }], {
    duration: PAGE_TURN.close.seconds * 1000 * (1 - from),
    easing: PAGE_TURN.close.ease,
    fill: "forwards",
  });
  moving = animation;
  return animation.finished.then(
    () => undefined,
    () => undefined,
  );
}

/** The night off the page that has come; out of the tree once it is gone. */
export function openVeil(): void {
  turning = false;
  const el = veil;
  if (!el || el.getAttribute("data-page-veil") !== "closed") return;
  moving?.cancel();
  const animation = el.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: PAGE_TURN.open.seconds * 1000,
    delay: PAGE_TURN.open.after * 1000,
    easing: PAGE_TURN.open.ease,
    fill: "both",
  });
  moving = animation;
  animation.finished.then(
    () => {
      if (moving !== animation) return;
      el.setAttribute("data-page-veil", "");
      animation.cancel();
      moving = null;
    },
    () => undefined,
  );
}

/* ── Where each page was left ── read back when the browser's back or
 * forward returns to it (the home page asks the browser to restore
 * nothing: preloader/opening.ts, and every later history entry inherits
 * that). Kept by path: the last place a page was seen. */
const left = new Map<string, number>();

export function rememberScroll(): void {
  left.set(window.location.pathname, window.scrollY);
}

export function leftAt(path: string): number {
  return left.get(path) ?? 0;
}
