/**
 * ─── Process · content ───
 *
 * The process, the nav's #process, after the services (2026-12-11, the
 * user's 1920 frame, its grid overlay and their 390 phone frame): "THE
 * PROCESS" on its strip, a statement in two lines, and three steps, each a
 * verb at the top of the screen, a name and a paragraph at its foot, while
 * a flower opens in the middle as the visitor scrolls through them.
 *
 * THE COPY IS THE USER'S, EXACTLY: the frame's first step, and the second
 * and third as they sent them ("STEP 002 — SHAPE · 02 / 03 · Design · …").
 * The frame draws each step's verb alone ("UNDERSTAND") and its place as a
 * column of numbers at the right margin ("01 02 03"): what the user wrote
 * as "Step 002 —" and "02 / 03" is said to a reader instead (ProcessSteps).
 *
 * TO ADD A STEP: add it to PROCESS_STEPS; its number, the column at the
 * margin and the scroll it is held for follow from its place.
 */

export interface ProcessStep {
  /** Its id in the page, lower case. */
  readonly slug: string;
  /** What it does, one verb: the label at the top of the screen (capitals
   *  are the stylesheet's). */
  readonly verb: string;
  /** Its name: the chapter over its paragraph. */
  readonly name: string;
  /** What it is, one paragraph. */
  readonly about: string;
}

/** The section's tag (ui/EyeTag, bare): the frame's. */
export const PROCESS_TAG = { word: "The process" } as const;

/**
 * The heading, the section's h2: one sentence in two lines (2026-12-19, the
 * user's: "Every idea begins somewhere beneath the surface…", its trailing
 * dots set as one ellipsis; earlier that day "How an idea / takes shape.",
 * and before it "From understanding your vision / to bringing it to
 * life."). Broken after "somewhere", where the line falls to what lies
 * under it, alike on every screen (its first line is shorter than the
 * old title's, which held at the margin from 768 to a 320 phone). Both
 * sets are still laid, the stylesheet showing one, a reader hearing the
 * sentence once (as the hero's manifesto and the 404's title), so a phone
 * may break it its own way again.
 */
export const PROCESS_HEADING = {
  sentence: "Every idea begins somewhere beneath the surface…",
  wide: ["Every idea begins somewhere", "beneath the surface…"],
  narrow: ["Every idea begins somewhere", "beneath the surface…"],
} as const;

/** The great word behind the flower: the frame's, a whisper of light. Never
 *  read (the tag says it). */
export const PROCESS_WATERMARK = "Process";

/**
 * The steps (2026-12-19, the user's words: Discover, Design, Develop; they
 * were Understand / Discovery, Shape / Design, Realize / Execution). Each
 * keeps its slug, its id in the page (process-<slug>).
 */
export const PROCESS_STEPS: readonly ProcessStep[] = [
  {
    slug: "understand",
    verb: "Discover",
    name: "Discover",
    about:
      "We start with a conversation about what you’re building, who it’s for and what matters most. Together, we find the idea that will guide the work.",
  },
  {
    slug: "shape",
    verb: "Design",
    name: "Design",
    about:
      "I explore how that idea could look and feel through typography, imagery and working prototypes. You see the direction early, while there’s still room to shape it together.",
  },
  {
    slug: "realize",
    verb: "Develop",
    name: "Develop",
    about:
      "I build the experience in the browser, refine the interactions and test it across devices. We make the final adjustments together before the site goes live.",
  },
];

/** A step's number as the column at the margin writes it: "01". */
export function stepNumber(index: number): string {
  return String(index + 1).padStart(2, "0");
}

/** A step's place said to a reader, as the user wrote it: "Step 1 of 3". */
export function stepPlace(index: number): string {
  return `Step ${index + 1} of ${PROCESS_STEPS.length}`;
}
