/**
 * ─── CTA · content ───
 *
 * The closing call, over the portrait (the user's 1920 frame and their
 * phone frame, 2026-12-04). Its way in is the site's (components/site
 * BOOKING). Lines are authored, not wrapped: each is its own reveal mask.
 */

export interface CtaTitleLine {
  readonly text: string;
  /** A word after it in the script face (tokens.css: the billboard). */
  readonly script?: string;
}

/** The headline's id: the section is labelled by it. */
export const CTA_HEADING_ID = "contact-heading";

/** The headline, the section's h2: the page's last words. */
export const CTA_TITLE: readonly CtaTitleLine[] = [{ text: "Let’s Build Something" }, { text: "Worth", script: "Feeling" }];

/** The portrait its scene dissolves (npm run cta-images). */
export const CTA_PORTRAIT = {
  src: "/cta/portrait.webp",
  width: 1024,
  height: 1536,
} as const;
