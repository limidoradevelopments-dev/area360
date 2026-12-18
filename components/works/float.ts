/**
 * ─── The float and the rise, followed ───
 *
 * THE CARDS MOVE IN THE SAME AIR AS THE STONE (2026-12-01, the user: the
 * parallax "needs to align with our environmental based system"; AGENTS.md,
 * Motion Rhythm). works.css lays THE FLOAT (each card's link `depth` × its
 * distance from the screen's middle off its place) and THE RISE (it comes up
 * from the screen's foot nearer the eye and leaning, and lies down as it
 * climbs) as scroll-driven animations: true, but LOCKED to
 * the scroll, so a card starts and stops with the page, rigidly, as a printed
 * sheet would.
 * The hero's camera does not: it FOLLOWS the scroll at a crane's weight
 * (hero/stage/motion.ts DESCENT, ui/rhythm.ts FOLLOW.scroll), ~0.14 s behind.
 * So here, on a desktop, ONE SCROLL IS FOLLOWED for all the cards, at the
 * same rate, and each is laid where the stylesheet would lay it at that
 * scroll: while the page moves a card lags a little; when the page stops it
 * drifts on, lies down and settles. A card flicked onto the screen arrives,
 * it is not found already there. At rest every card is exactly where the
 * stylesheet has it (the same formulas), so the hand-over from CSS to here is
 * seamless and nothing moves for it.
 *
 * NOT ON A PHONE: there both are the stylesheet's, and the finger's scroll is
 * the compositor's. Not under reduced motion (neither is there at all).
 *
 * THE COST: per frame while the scroll moves and the cards settle, one read
 * of the scroll, a few numbers, and one `translate` and one `transform`
 * written a card that moves (a layer already: the compositor moves it). No layout read in the loop: the cards are measured once, and again on
 * a resize. Parked otherwise, and while the section is more than a screen
 * away. Measured (production, 1920 × 1080, the AMD integrated GPU, the rise
 * and none alternated in one page): 120 fps a scroll either way, p95 8.4–16.6
 * ms against 8.5–16.9.
 */

import { approach, clamp01 } from "@/components/ui/easing";
import { FOLLOW } from "@/components/ui/rhythm";
import { isSeen } from "@/components/ui/sight";

import { FLOAT } from "./motion";

interface Floating {
  readonly card: HTMLElement;
  readonly link: HTMLElement;
  depth: number;
  /** The scroll at which the card's top, unmoved, is at the screen's foot,
   *  and how far the page goes from there until its foot is at the screen's
   *  top (its view timeline's cover), px. */
  from: number;
  cover: number;
  /** Where the rise begins in that, px (works.css --work-rise-from). */
  risesAt: number;
  /** What was last written, so a card that stands still is not written. */
  moved: string;
  leant: string;
}

/** Follows the cards' float and rise from here on; returns what stops it (the
 *  stylesheet takes over again, from where the cards are). */
export function followFloat(root: HTMLElement): () => void {
  const cards: Floating[] = Array.from(root.querySelectorAll<HTMLElement>("[data-work]"), (card) => ({
    card,
    link: card.querySelector<HTMLElement>("[data-work-link]")!,
    depth: 0,
    from: 0,
    cover: 1,
    risesAt: 0,
    moved: "",
    leant: "",
  })).filter((c) => c.link);

  /* The rise, the stylesheet's (works.css, THE RISE), in px and degrees. */
  let screen = 1;
  let way = 1;
  let room = 0;
  let near = 0;
  let lean = 0;
  let eye = 1;

  let raf = 0;
  let last = 0;
  let close = false;
  /* The scroll the cards are at: the page's, followed. */
  let at = window.scrollY;

  /* The rise's numbers, each card's depth (its slot's) and where it stands in
     the page: read once, and again on a resize. The card itself never moves
     (its link does), so its box is its place. */
  const measure = () => {
    const scrollY = window.scrollY;
    screen = window.innerHeight;
    const style = getComputedStyle(root);
    const read = (name: string) => parseFloat(style.getPropertyValue(name)) || 0;
    way = (read("--work-rise-way") * screen) / 100 || 1;
    room = (read("--work-rise-room") * screen) / 100;
    near = (read("--work-rise-near") * screen) / 100;
    lean = read("--work-rise-lean");
    eye = Math.max(read("--work-rise-eye") * screen, read("--work-rise-across") * window.innerWidth) / 100 || 1;
    for (const c of cards) {
      const box = c.card.getBoundingClientRect();
      c.depth = parseFloat(getComputedStyle(c.card).getPropertyValue("--work-depth")) || 0;
      c.from = box.top + scrollY - screen;
      c.cover = screen + box.height;
      c.risesAt = ((c.depth * c.cover) / 2 + room) / (1 + c.depth);
    }
  };

  /* Every card where the stylesheet has it at the followed scroll. */
  const write = () => {
    for (const c of cards) {
      const gone = at - c.from;
      const moved = `0 ${(c.depth * (c.cover / 2 - Math.max(0, Math.min(c.cover, gone)))).toFixed(2)}px`;
      if (moved !== c.moved) {
        c.moved = moved;
        c.link.style.translate = moved;
      }
      const left = 1 - clamp01((gone - c.risesAt) / way);
      const still = left * left;
      const leant =
        still < FLOAT.flat ? "none" : `perspective(${eye}px) translate3d(0, ${(room * still).toFixed(2)}px, ${(near * still).toFixed(2)}px) rotateX(${(lean * still).toFixed(3)}deg)`;
      if (leant !== c.leant) {
        c.leant = leant;
        c.link.style.transform = leant;
      }
    }
  };

  /* At the page's own scroll: the hand-over, and the return from far away
     (unseen). */
  const snap = () => {
    at = window.scrollY;
    write();
  };

  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min(FLOAT.maxFrame, (now - last) / 1000);
    last = now;
    const to = window.scrollY;
    /* Never more than this behind: the page carried off to a section is a
       jump, not a way the cards went. */
    const most = FLOAT.mostBehind * screen;
    at = approach(Math.max(to - most, Math.min(to + most, at)), to, FOLLOW.scroll, dt);
    if (Math.abs(to - at) < FLOAT.rest) at = to;
    write();
    if (at !== to) raf = requestAnimationFrame(frame);
  };

  const wake = () => {
    if (!close || raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };

  const resized = () => {
    measure();
    snap();
  };

  /* The hand-over: measured, every link written where the stylesheet has
     it, then the stylesheet's motion let go — all in this one task, so no
     frame shows either both or neither. */
  measure();
  snap();
  root.setAttribute("data-works-float", "follow");

  const watch = new IntersectionObserver(
    (entries) => {
      const was = close;
      close = isSeen(entries);
      if (close && !was) snap();
    },
    { rootMargin: FLOAT.wakeMargin },
  );
  watch.observe(root);
  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("resize", resized, { passive: true });
  const sized = new ResizeObserver(resized);
  sized.observe(root);

  return () => {
    watch.disconnect();
    sized.disconnect();
    window.removeEventListener("scroll", wake);
    window.removeEventListener("resize", resized);
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    root.removeAttribute("data-works-float");
    for (const c of cards) {
      c.link.style.translate = "";
      c.link.style.transform = "";
    }
  };
}
