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
 * The heading, the section's h2: one sentence, broken as each frame breaks
 * it — after "vision" on a desktop and a tablet, after "your" on a phone.
 * Both breaks are laid, the stylesheet shows one, a reader hears the
 * sentence once (as the hero's manifesto and the 404's title).
 */
export const PROCESS_HEADING = {
  sentence: "From understanding your vision to bringing it to life.",
  wide: ["From understanding your vision", "to bringing it to life."],
  narrow: ["From understanding your", "vision to bringing it to life."],
} as const;

/** The great word behind the flower: the frame's, a whisper of light. Never
 *  read (the tag says it). */
export const PROCESS_WATERMARK = "Process";

export const PROCESS_STEPS: readonly ProcessStep[] = [
  {
    slug: "understand",
    verb: "Understand",
    name: "Discovery",
    about:
      "I start by understanding your brand, ambitions and the people you want to reach. This helps me establish a clear direction before giving your ideas a visual form.",
  },
  {
    slug: "shape",
    verb: "Shape",
    name: "Design",
    about:
      "I explore different creative directions and refine the details through typography, composition and interaction, shaping an experience that feels true to your brand.",
  },
  {
    slug: "realize",
    verb: "Realize",
    name: "Execution",
    about:
      "I bring the design to life with attention to every detail, from development to final refinement, making sure the result works as beautifully as it feels.",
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
