/**
 * ─── Footer · entrance ───
 *
 * Each block's lines rise into their masks as it comes onto the screen
 * (motion.ts). Web Animations, each let go once landed. Its own chunk, asked
 * for once the page is idle (SiteFooter).
 */

import { raiseLines, type LineCue } from "@/components/ui/raiseLines";
import { splitLines, type SplitLines } from "@/components/ui/splitLines";

import { FOOTER_ENTRANCE, FOOTER_REDUCED } from "./motion";

/** Watches every block; returns what stops it, every passage given back. */
export function watchFooter(root: HTMLElement, calm: boolean): () => void {
  const m = FOOTER_ENTRANCE;
  const fade = calm ? FOOTER_REDUCED : null;
  const stops = new Set<() => void>();
  let stopped = false;

  const play = (block: HTMLElement, at: number) => {
    /* A passage that wraps (the rights' notice) is split into the lines it
       stands on, and given back once they have landed. */
    const passage = block.querySelector<HTMLElement>('[data-reveal-lines=""]');
    let split: SplitLines | null = passage ? splitLines(passage) : null;
    const giveBack = () => {
      split?.revert();
      split = null;
    };
    const cues: LineCue[] = Array.from(block.querySelectorAll<HTMLElement>("[data-reveal-line]"), (el, k) => ({ el, at: at + k * m.stagger }));
    const stop = raiseLines(cues, m.line, fade);
    stops.add(() => {
      stop();
      giveBack();
    });
    if (!split) return;
    Promise.all(split.lines.flatMap((el) => el.getAnimations().map((animation) => animation.finished))).then(
      () => {
        if (!stopped) giveBack();
      },
      () => {},
    );
  };

  const observer = new IntersectionObserver((entries) => {
    const arriving = entries
      .filter((entry) => entry.isIntersecting)
      .map((entry) => ({ el: entry.target as HTMLElement, box: entry.boundingClientRect }))
      .sort((a, b) => a.box.top - b.box.top || a.box.left - b.box.left);
    arriving.forEach(({ el }, k) => {
      observer.unobserve(el);
      play(el, k * m.block);
    });
  });
  /* Split in the face its lines are drawn in. */
  document.fonts.ready.then(() => {
    if (stopped) return;
    for (const block of root.querySelectorAll<HTMLElement>("[data-footer-block]")) observer.observe(block);
  });

  return () => {
    stopped = true;
    observer.disconnect();
    for (const stop of stops) stop();
    stops.clear();
  };
}
