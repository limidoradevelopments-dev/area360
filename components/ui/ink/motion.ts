/**
 * ─── The ink · motion ───
 *
 * THE INK (2026-12-09, the user, with their WebGL study of a word eroding
 * into ink and a frame of "FLOW" half whole, half torn into white
 * filaments: "this one is only we are gonna use for the main titles … only
 * get the idea and the effect … match it into our system and the
 * environmental rhythm"). A main title — the hero's h1, the works' title,
 * the closing call's, the 404's — no longer drops into its mask: it
 * CONDENSES OUT OF INK IN STILL WATER.
 *
 * EVERY PLACE ON ITS OWN CLOCK, NOT A FRONT (the same day, the second build;
 * the user: "first that dissolving thing is appearing and the text is
 * appearing next … the text assembling while dissolving"). The first build
 * eased a FRONT along each line, ink ahead of it and type behind: the ink
 * stood whole over the line in its first tenth of a second (seen at 0.15 s
 * of 1.6), and each letter then went from torn to whole in the ~0.15 s the
 * front's soft edge took to pass it — a wipe over a layer, and nothing
 * between. Now each place of the title condenses over a note of its own,
 * gathering and landing on the house's arrival curve, the places begun in
 * reading order (`lead` across a line, a sequence's pitch line to line) and
 * a little unevenly, as the cloud has it (`jitter`): first clear water, then
 * a few grey threads carried in by the current, thickening and brightening
 * as they are drawn into the strokes, the last of them lowered in long. A
 * letter is seen forming for most of a second, its neighbours a little
 * behind it, so the line reads as it forms.
 *
 * ON THE RHYTHM (AGENTS.md, Motion Rhythm): an arrival the page makes on
 * its own, so each place SETTLEs over the word tier's top note; the lead
 * across a line a hand note, the unevenness the shortest; a title of two
 * lines whole in ~2.2 s, the place tier's first note (it was ~1.8, and read
 * whole by 0.6: "a little bit slow, but don't make it too much slow").
 */

import { SETTLE, STAGGER, TEMPO } from "../rhythm";

export const INK = {
  /** A PLACE CONDENSES OVER THE WORD TIER'S TOP NOTE (1.6 s): half-way at a
   *  quarter of it (SETTLE), whole to the eye past half of it, the last
   *  threads lowered in over the rest. Shorter, the gathering was not seen
   *  gathering. */
  seconds: TEMPO.word[3],
  /** From a line's first letter to its last, its places begin this far
   *  apart (s): a hand note, so the line forms as it is read, each letter
   *  only a little ahead of the next — never a wipe. */
  lead: TEMPO.hand[3],
  /** Where the cloud is thicker a place begins up to this much later (s):
   *  the shortest hand note, so the reading order is kept and no edge of
   *  the condensing is straight. */
  jitter: TEMPO.hand[0],
  /** Each line a sequence's pitch after the one above it began (things
   *  that each arrive whole): one gesture reading down the title. */
  stagger: STAGGER.sequence,
  /** Each place's own way from carried off to whole: an arrival, gathering
   *  and landing long (ui/rhythm.ts SETTLE), worked out in the shader. */
  curve: SETTLE,

  /** THE HAND-OFF: over the last of the landing (a hand note) the page's
   *  own type comes up under the ink and the ink gives way to it, pixel by
   *  pixel in step (engine.ts), so the title is never twice as bright and
   *  never dips: the type the visitor reads, selects and hears is the
   *  page's, the ink only the way it came. By then the latest place is
   *  within a hundredth of whole. */
  handOff: TEMPO.hand[2],

  /** THE INK IS MADE BEFORE A TITLE NEEDS IT (title.ts prepareInk): once
   *  the page is idle, at the latest this long after it is asked for, s. On
   *  the home page it is asked for as the hero's scene is measured and
   *  held, under the curtain, when the GPU draws nothing of its own. */
  idle: 0.3,
  /** A title whose ink is not ready this long after its cue (s) takes the
   *  line's own entrance instead: words are never held back for an
   *  effect. */
  grace: 0.4,
  /** Without the ink (no WebGL2, a lost context, a title with no masks): a
   *  short fade, s. */
  fadeSeconds: 0.4,
} as const;

/** How long a title of `lines` lines condenses, s: its last line begun,
 *  across it, its cloud's latest place, and that place's own note. */
export function inkSeconds(lines: number): number {
  return Math.max(0, lines - 1) * INK.stagger + INK.lead + INK.jitter + INK.seconds;
}
