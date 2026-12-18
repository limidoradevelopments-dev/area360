import { COPYRIGHT_YEAR } from "@/components/site/content";

/**
 * ─── Hero · content ───
 *
 * The words over the scene (the user's frames, 2026-11-26). Lines are
 * authored, not wrapped: each is its own reveal mask.
 */

export interface HeroTitleLine {
  readonly text: string;
  /** A word after it in the script face (tokens.css: the script). */
  readonly script?: string;
}

/** The headline, the section's h1. */
export const HERO_TITLE: readonly HeroTitleLine[] = [
  { text: "Designing the", script: "Visceral" },
  { text: "Not Just the Visible" },
];

export interface HeroLede {
  /** The sentence as a reader hears it. */
  readonly sentence: string;
  /** Its lines as the desktop frame breaks it, and as the phone frame does. */
  readonly wide: readonly string[];
  readonly narrow: readonly string[];
}

/** The manifesto, on the headline's first baseline (2026-12-19, the user's
 *  words and breaks), the same on a desktop and a phone: how brands are
 *  seen, how they are lived and kept, and "on the web." alone on the third
 *  line. */
export const HERO_LEDE: HeroLede = {
  sentence: "Shaping how brands are perceived, experienced and remembered on the web.",
  wide: ["Shaping how brands are perceived,", "experienced and remembered", "on the web."],
  narrow: ["Shaping how brands are perceived,", "experienced and remembered", "on the web."],
};

/** The copyright at the foot. */
export const HERO_YEAR = `© ${COPYRIGHT_YEAR}`;
