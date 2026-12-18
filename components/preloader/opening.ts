/**
 * ─── Preloader · the opening ───
 *
 * EVERY LOAD OF THE HOME PAGE OPENS AT ITS TOP, UNDER THE CURTAIN
 * (2026-11-30, the user: a refresh "needs to make a hot reload"). The
 * curtain waits on the hero's scene, and the scene measures itself only
 * while it is seen (StageCanvas parks it off the screen and once the
 * descent has taken its light): a page the browser opened part-way down —
 * its scroll restored on a reload, or carried to a #section by a link —
 * held the curtain for the whole visit.
 *
 * So, BEFORE THE BROWSER CAN SCROLL THE PAGE (PreloaderOpening: a script in
 * the document, run as it is parsed — Chrome restores a scroll and goes to
 * a fragment on the first layouts, long before React hydrates):
 *   - nothing is restored (`history.scrollRestoration` manual, kept on the
 *     history entry, so every later load of it too);
 *   - a #section in the address is taken out of it, so the browser never
 *     goes there, and is kept here for the curtain to LIFT ONTO (a shared
 *     /#works, or a work's "Back home" opened in a new tab; pressed, it is
 *     a page turn and the curtain never stands: ui/turning.ts) — unless the
 *     load is a reload: a reload starts over, at the top.
 * Then the curtain holds the page at its top while it stands (`holdTop`),
 * and as it lifts goes to the section (`openingTarget`), behind its ground.
 *
 * IN THE LAYOUT, FOR THE HOME PAGE ALONE (2026-12-17): the layout is drawn
 * once a document and stays through every page turn (ui/turning.ts), so the
 * script is in it, first in the body, and does nothing on another page. In
 * the home page itself, a page turned back to it would have drawn it again
 * on the client — never run there (React never runs a script it draws),
 * and warned of in development.
 */

/** Where the script leaves the section a link named, for the curtain. */
export const OPENING_KEY = "__kaviOpening";

/**
 * The script itself, run in the document as it is parsed. Written as a
 * function so it is type-checked, and sent as its own source: it may use
 * nothing from outside itself but its argument.
 */
export function settleOpening(key: string): void {
  if (!/^\/(index(\.html)?)?$/.test(window.location.pathname)) return;
  const history = window.history;
  history.scrollRestoration = "manual";
  const hash = window.location.hash;
  if (!hash) return;
  const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  if (entry?.type !== "reload") (window as unknown as Record<string, string>)[key] = hash;
  history.replaceState(history.state, "", window.location.pathname + window.location.search);
}

/** The section the curtain lifts onto: the one a link named, if the page
 *  has it (`#top` has none, and stays at the top). */
export function openingTarget(): HTMLElement | null {
  const hash = (window as unknown as Record<string, string | undefined>)[OPENING_KEY];
  if (!hash) return null;
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    return null;
  }
}

/**
 * The page held at its top while the curtain stands. The visitor cannot
 * scroll it (the root is clipped, preloader.css); whatever else moves it —
 * a browser that restores anyway, a text fragment, find in page — is put
 * back at once, so the scene is always seen and always loads. Returns what
 * lets it go.
 */
export function holdTop(): () => void {
  const pin = () => {
    if (window.scrollY !== 0) window.scrollTo({ top: 0, behavior: "instant" });
  };
  pin();
  window.addEventListener("scroll", pin, { passive: true });
  return () => window.removeEventListener("scroll", pin);
}
