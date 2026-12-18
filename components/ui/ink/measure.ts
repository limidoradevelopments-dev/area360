/**
 * ─── The ink · a title read off the page ───
 *
 * The ink condenses into THE PAGE'S OWN TYPE and hands over to it, so the
 * type it starts from must stand exactly where the page draws it: each
 * letter where the page set it (its kerning, its tracking), on the line's
 * own baseline, in its own face, size and colour. Nothing is typeset again:
 * every position is read off the page.
 *   LETTERS   a tracked run (the title's −2%) is drawn a letter at a time,
 *             each where its own range stands (tracking turns the
 *             ligatures off on the page too); an untracked one (the script
 *             word, whose letters join) whole, from its first letter, so
 *             the canvas shapes it as the page does.
 *   BASELINE  read, not worked out from the face's metrics: an empty inline
 *             block laid for a moment at each run's start stands on its
 *             baseline (its own baseline is its foot), and is taken out in
 *             the same task.
 *   LINES     the runs grouped by baseline, top to bottom: the works'
 *             title says its second line in two under 1280, and that is
 *             three lines here with nothing written for it.
 * What is not seen is not drawn: a reader's words (`.sr-only`) and a break
 * the stylesheet does not show (the 404's other headline).
 */

import { INK_LOOK } from "./optics";

/** A run of type: one text node, in one face, on one line. Lengths in CSS
 *  px, the viewport's. */
interface Run {
  readonly font: string;
  readonly color: string;
  readonly baseline: number;
  /** The letters to draw and where each begins; an untracked run is one
   *  entry, its whole text. */
  readonly glyphs: readonly { readonly text: string; readonly left: number }[];
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

export interface InkLine {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

export interface TitleRead {
  readonly runs: readonly Run[];
  /** Top to bottom. */
  readonly lines: readonly InkLine[];
  /** The title's em, CSS px. */
  readonly em: number;
  /** The canvas's box, in the viewport and in the title (its padding box:
   *  where an absolute child is laid), CSS px, on the screen's pixels. */
  readonly box: { readonly left: number; readonly top: number; readonly width: number; readonly height: number };
  readonly inTitle: { readonly left: number; readonly top: number };
  /** Device px a CSS px, as drawn. */
  readonly ratio: number;
  /** The fonts the runs are drawn in (to be loaded before drawing). */
  readonly fonts: readonly string[];
}

/** Reads `title` as the page draws it now; null if it holds nothing seen. */
export function readTitle(title: HTMLElement): TitleRead | null {
  const nodes: Text[] = [];
  const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node as Text;
    const parent = text.parentElement;
    if (!parent || !text.data.trim()) continue;
    if (parent.closest(".sr-only, [data-ink]")) continue;
    if (parent.getClientRects().length === 0) continue;
    nodes.push(text);
  }
  if (nodes.length === 0) return null;

  /* Every letter's place, read before anything is laid (one layout). */
  const range = document.createRange();
  const read = nodes.map((node) => {
    const style = getComputedStyle(node.parentElement!);
    const tracked = (Number.parseFloat(style.letterSpacing) || 0) !== 0;
    const letters: { text: string; left: number; right: number; top: number; bottom: number }[] = [];
    for (let i = 0; i < node.data.length; i++) {
      const text = node.data[i];
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const rect = range.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;
      letters.push({ text, left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom });
    }
    return { node, style, tracked, letters };
  });

  /* The baselines: an empty inline block at each run's start, read, then
     taken out, all in this task. */
  const probes = read.map(({ node }) => {
    const probe = document.createElement("span");
    probe.style.cssText = "display:inline-block;width:0;height:0;margin:0;padding:0;border:0;vertical-align:baseline";
    node.parentNode!.insertBefore(probe, node);
    return probe;
  });
  const baselines = probes.map((probe) => probe.getBoundingClientRect().bottom);
  for (const probe of probes) probe.remove();

  const runs: Run[] = [];
  const fonts = new Set<string>();
  read.forEach(({ style, tracked, letters }, k) => {
    const seen = letters.filter((letter) => letter.text.trim());
    if (seen.length === 0) return;
    const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    fonts.add(font);
    /* An untracked run whole, from its first seen letter, its text as the
       page shapes it (the spaces it holds inside included). */
    const first = letters.indexOf(seen[0]);
    const last = letters.indexOf(seen[seen.length - 1]);
    const glyphs = tracked
      ? seen.map(({ text, left }) => ({ text, left }))
      : [{ text: letters.slice(first, last + 1).map((letter) => letter.text).join(""), left: seen[0].left }];
    runs.push({
      font,
      color: style.color,
      baseline: baselines[k],
      glyphs,
      left: Math.min(...seen.map((letter) => letter.left)),
      right: Math.max(...seen.map((letter) => letter.right)),
      top: Math.min(...seen.map((letter) => letter.top)),
      bottom: Math.max(...seen.map((letter) => letter.bottom)),
    });
  });
  if (runs.length === 0) return null;

  const em = Number.parseFloat(getComputedStyle(title).fontSize) || 16;

  /* Lines: runs on one baseline (within a fifth of an em). */
  const sorted = [...runs].sort((a, b) => a.baseline - b.baseline);
  const lines: { baseline: number; left: number; right: number; top: number; bottom: number }[] = [];
  for (const run of sorted) {
    const line = lines.find((l) => Math.abs(l.baseline - run.baseline) < em * 0.2);
    if (line) {
      line.left = Math.min(line.left, run.left);
      line.right = Math.max(line.right, run.right);
      line.top = Math.min(line.top, run.top);
      line.bottom = Math.max(line.bottom, run.bottom);
    } else lines.push({ ...run });
  }
  const shown = lines.slice(0, INK_LOOK.lines).map(({ left, right, top, bottom }) => ({ left, right, top, bottom }));

  /* The canvas: the lines and the room the threads reach into, its corner
     on the screen's pixels so its texels are the screen's. */
  let ratio = window.devicePixelRatio || 1;
  const pad = INK_LOOK.pad * em;
  const reach = {
    left: Math.min(...shown.map((l) => l.left)) - pad,
    right: Math.max(...shown.map((l) => l.right)) + pad,
    top: Math.min(...shown.map((l) => l.top)) - pad,
    bottom: Math.max(...shown.map((l) => l.bottom)) + pad,
  };
  const most = Math.sqrt(INK_LOOK.mostPixels / ((reach.right - reach.left) * (reach.bottom - reach.top)));
  ratio = Math.min(ratio, Math.max(1, most));
  const left = Math.floor(reach.left * ratio) / ratio;
  const top = Math.floor(reach.top * ratio) / ratio;
  const box = {
    left,
    top,
    width: Math.ceil((reach.right - left) * ratio) / ratio,
    height: Math.ceil((reach.bottom - top) * ratio) / ratio,
  };
  const at = title.getBoundingClientRect();
  return {
    runs,
    lines: shown,
    em,
    box,
    inTitle: { left: box.left - at.left - title.clientLeft, top: box.top - at.top - title.clientTop },
    ratio,
    fonts: [...fonts],
  };
}

/** The title's type drawn as the page draws it, on a canvas the box's size
 *  at its ratio. */
export function drawTitle(read: TitleRead): HTMLCanvasElement | null {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(read.box.width * read.ratio);
  canvas.height = Math.round(read.box.height * read.ratio);
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.setTransform(read.ratio, 0, 0, read.ratio, -read.box.left * read.ratio, -read.box.top * read.ratio);
  context.textBaseline = "alphabetic";
  context.textAlign = "left";
  if ("fontKerning" in context) context.fontKerning = "normal";
  if ("textRendering" in context) (context as CanvasRenderingContext2D & { textRendering: string }).textRendering = "optimizeLegibility";
  for (const run of read.runs) {
    context.font = run.font;
    context.fillStyle = run.color;
    for (const glyph of run.glyphs) context.fillText(glyph.text, glyph.left, run.baseline);
  }
  return canvas;
}
