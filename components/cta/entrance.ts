/**
 * ─── CTA · entrance ───
 *
 * The call's entrance (motion.ts): the headline condenses out of ink
 * (ui/ink, the main titles' entrance: 2026-12-09, the user; its lines rise
 * where there is no ink), the pen draws the ring, its word comes up inside
 * it. Web Animations, each let go once landed. Its own chunk, asked for once
 * the page is idle (CtaSection).
 *
 * EVERY TIME THE CALL IS REACHED (2026-12-11, the user: "every time I reach
 * to the CTA, this CTA title appear animation needs to happen"): it plays as
 * the camera comes out of the process's flower into the portrait (THE
 * PASSAGE, on the portrait's landing: landing.ts), and back in the flower's
 * dark it is put back, unseen, to play again. Over that dark the words go
 * with the portrait's light: the call and the footer come up and go with
 * it, so nothing of the page beyond stands in the flower's dark.
 */

import { condenseTitle } from "@/components/ui/ink/title";
import { raiseLines, type LineCue } from "@/components/ui/raiseLines";
import { wasSeen } from "@/components/ui/sight";

import { trackLanding } from "./landing";
import { CTA_ENTRANCE, CTA_REDUCED } from "./motion";
import { lightAt } from "./portrait/motion";

/** Plays it each time the headline is on the screen and the camera has come
 *  through the flower to it; returns what stops it. */
export function watchCall(section: HTMLElement, calm: boolean): () => void {
  const title = section.querySelector<HTMLElement>("[data-cta-title]");
  if (!title) return () => {};
  const landing = trackLanding(section.closest<HTMLElement>("[data-cta-frame]") ?? section);
  /* The words over the portrait: the call and the footer, never the stage
     that draws it. */
  const words = Array.from(section.parentElement?.children ?? [section]).filter(
    (el): el is HTMLElement => el instanceof HTMLElement && !el.hasAttribute("data-cta-stage"),
  );
  let stop: (() => void) | null = null;
  let seen = false;
  let shown = -1;
  const check = (at: number) => {
    const light = lightAt(at);
    if (light !== shown) {
      shown = light;
      for (const el of words) el.style.opacity = light < 1 ? String(light) : "";
    }
    if (stop && at <= 0) {
      /* Back in the flower's dark, unseen: put back, to play again. */
      stop();
      stop = null;
      reset(section, title);
    } else if (!stop && seen && at >= CTA_ENTRANCE.through) stop = play(section, title, calm);
  };
  const observer = new IntersectionObserver(
    (entries) => {
      seen = wasSeen(entries) || seen;
      check(landing.at());
    },
    { threshold: CTA_ENTRANCE.threshold },
  );
  observer.observe(title);
  const unlisten = landing.listen(check);
  return () => {
    observer.disconnect();
    unlisten();
    landing.dispose();
    for (const el of words) el.style.opacity = "";
    stop?.();
  };
}

/** The call as the server laid it, waiting: the headline's type unseen, its
 *  lines and the word down in their masks, the ring undrawn. */
function reset(section: HTMLElement, title: HTMLElement): void {
  title.setAttribute("data-reveal-ink", "");
  for (const line of section.querySelectorAll<HTMLElement>("[data-reveal-line]")) line.style.transform = "";
  for (const pen of section.querySelectorAll<SVGPathElement>("[data-cta-ring-pen]")) pen.style.strokeDashoffset = "";
}

function play(section: HTMLElement, title: HTMLElement, calm: boolean): () => void {
  const m = CTA_ENTRANCE;
  const fade = calm ? CTA_REDUCED : null;
  const stopTitle = condenseTitle(title, { at: 0, rise: { ...m.line, stagger: m.stagger }, calm: fade });
  const cues: LineCue[] = [];
  const word = section.querySelector<HTMLElement>("[data-cta-book-word] [data-reveal-line]");
  if (word) cues.push({ el: word, at: m.wordAt });
  const stopWord = raiseLines(cues, m.line, fade);
  const stopLines = () => {
    stopTitle();
    stopWord();
  };

  /* THE PEN, one way through both parts: the second's begins where the
     first's ends, on one easing over the whole. */
  const pens = Array.from(section.querySelectorAll<SVGPathElement>("[data-cta-ring-pen]"));
  if (calm) {
    for (const pen of pens) pen.style.strokeDashoffset = "0";
    return stopLines;
  }
  const drawn = pens.map((pen) => {
    const [from, to] = pen.getAttribute("data-cta-ring-pen")!.split(" ").map(Number);
    const way = pen.animate(
      [
        { strokeDashoffset: 1, offset: 0 },
        { strokeDashoffset: 1, offset: from },
        { strokeDashoffset: 0, offset: to },
        { strokeDashoffset: 0, offset: 1 },
      ],
      { duration: m.ringSeconds * 1000, delay: m.ringAt * 1000, easing: m.ringEase, fill: "both" },
    );
    way.addEventListener(
      "finish",
      () => {
        pen.style.strokeDashoffset = "0";
        way.cancel();
      },
      { once: true },
    );
    return way;
  });
  return () => {
    stopLines();
    for (const way of drawn) way.cancel();
  };
}

