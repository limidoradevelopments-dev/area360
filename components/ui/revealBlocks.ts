/**
 * ─── revealBlocks ───
 *
 * The house's entrance for passages on the night, one block at a time as
 * each comes onto the screen: a page of words and rules (the about page's
 * statement, how the work is done, its questions) made of the shared
 * pre-states, played by the shared players:
 *
 *   [data-reveal-wipe]     its rules: a rule that divides the page draws out
 *                          from its centre on SETTLE ("centre"); one that
 *                          carries words wipes from its margin (ui/wipeIn)
 *   [data-reveal-lines]    its paragraphs, split into the lines the browser
 *                          drew and given their own text back once landed
 *                          (ui/splitLines)
 *   [data-reveal-line]     its single lines in their masks (ui/RevealLine)
 *   [data-reveal-card]     its pictures (ui/floatCards)
 *
 * IN READING ORDER BY GEOMETRY (AGENTS.md, Motion Rhythm §3): every line of
 * a block, wherever it stands in the markup, a reading pitch after the one
 * above it (or before it on its row); a block's rules as it begins. Each
 * line rises into its mask (LINE_ENTRANCE) — or drops, inside a
 * [data-reveal-drop].
 *
 * A BLOCK IS [data-reveal-block]; one inside another plays on its own (a
 * list's rows under its heading's block), and is no part of the outer one.
 *
 * A SEQUENCE KEEPS ITS PULSE: blocks that come onto the screen together
 * begin a `pitch` apart, top to bottom; one that comes later never begins
 * sooner than a pitch after the one before it.
 *
 * Web Animations throughout, each let go once landed: nothing runs once a
 * block is in, nothing for a block never seen.
 */

import { LINE_DROP, LINE_ENTRANCE } from "./motion";
import { floatCards } from "./floatCards";
import { raiseLines, type LineCue } from "./raiseLines";
import { SETTLE, STAGGER, WIPE } from "./rhythm";
import { wasSeen } from "./sight";
import { splitLines, type SplitLines } from "./splitLines";
import { wipeIn } from "./wipeIn";

export interface RevealBlocksOptions {
  /** How much of a block is on the screen before it begins. */
  readonly threshold?: number;
  /** Between blocks that come together, s. */
  readonly pitch?: number;
  /** Between a block's lines, s. */
  readonly lineStagger?: number;
  /** Reduced motion: no travel, a short fade. */
  readonly calm?: boolean;
}

/** A rule that divides the page: out from its centre over a beat and a
 *  quarter, settling (the services' rules, the curtain's axis). */
const DIVIDE = { seconds: 1.25, easing: SETTLE.css } as const;
/** A rule that carries words: from its margin, the house's wipe. */
const CARRY = { seconds: 0.8, easing: WIPE.css } as const;
const FADE = { fadeSeconds: 0.32 } as const;

/** Plays each block's entrance as it comes onto the screen; returns what
 *  stops everything (every paragraph given its own text back). */
export function revealBlocks(blocks: readonly HTMLElement[], options: RevealBlocksOptions = {}): () => void {
  const { threshold = 0.2, pitch = STAGGER.sequence, lineStagger = STAGGER.read, calm = false } = options;
  const fade = calm ? FADE : null;
  const stops: (() => void)[] = [];
  const splits: SplitLines[] = [];
  let stopped = false;
  let last = Number.NEGATIVE_INFINITY;

  const play = (block: HTMLElement, at: number) => {
    /* Its own parts, not a block's inside it. */
    const own = <T extends HTMLElement>(selector: string) =>
      Array.from(block.querySelectorAll<T>(selector)).filter((el) => el.closest("[data-reveal-block]") === block);
    const rules = own<HTMLElement>("[data-reveal-wipe]");
    for (const rule of rules) {
      stops.push(wipeIn([{ el: rule, at }], rule.getAttribute("data-reveal-wipe") === "centre" ? DIVIDE : CARRY, fade));
    }
    const cards = own<HTMLElement>("[data-reveal-card]");
    if (cards.length) stops.push(floatCards(cards.map((el, k) => ({ el, at: at + k * lineStagger })), fade));

    const lines = () => {
      if (stopped) return;
      const paragraphs = own<HTMLElement>("[data-reveal-lines]");
      const split = paragraphs.map((paragraph) => splitLines(paragraph));
      splits.push(...split);
      const singles = own<HTMLElement>("[data-reveal-line]").filter((el) => !el.closest("[data-reveal-lines]"));
      const all = [...singles, ...split.flatMap((s) => s.lines)];
      /* Reading order: by the line's top, then its left on the same row. */
      const boxes = new Map(all.map((el) => [el, el.getBoundingClientRect()] as const));
      all.sort((a, b) => {
        const pa = boxes.get(a)!;
        const pb = boxes.get(b)!;
        return Math.abs(pa.top - pb.top) > pa.height / 2 ? pa.top - pb.top : pa.left - pb.left;
      });
      const drops = all.filter((el) => el.closest("[data-reveal-drop]"));
      const rises = all.filter((el) => !el.closest("[data-reveal-drop]"));
      const cue = (el: HTMLElement): LineCue => ({ el, at: at + all.indexOf(el) * lineStagger });
      if (rises.length) stops.push(raiseLines(rises.map(cue), LINE_ENTRANCE, fade));
      if (drops.length) stops.push(raiseLines(drops.map(cue), LINE_DROP, fade));
      /* Each paragraph wraps with its box again once its lines are in. */
      for (const s of split) {
        Promise.all(s.lines.flatMap((el) => el.getAnimations().map((a) => a.finished))).then(
          () => {
            if (!stopped) s.revert();
          },
          () => {},
        );
      }
    };
    /* Split in the face the lines are drawn in; until then a paragraph waits
       unseen (utilities.css). */
    if (document.fonts.status === "loaded") lines();
    else document.fonts.ready.then(lines);
  };

  const observer = new IntersectionObserver(
    (entries) => {
      if (!wasSeen(entries)) return;
      const now = performance.now();
      const arriving = entries
        .filter((entry) => entry.isIntersecting)
        .map((entry) => entry.target as HTMLElement)
        .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
      for (const block of arriving) {
        observer.unobserve(block);
        const start = Math.max(now, last + pitch * 1000);
        last = start;
        play(block, (start - now) / 1000);
      }
    },
    { threshold },
  );
  for (const block of blocks) observer.observe(block);

  return () => {
    stopped = true;
    observer.disconnect();
    for (const stop of stops) stop();
    for (const s of splits) s.revert();
  };
}
