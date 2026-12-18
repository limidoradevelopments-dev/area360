/**
 * ─── FAQ · content ───
 *
 * What a list of questions is made of. The questions themselves are the
 * page's (the about page's: components/about/content.ts).
 */

export interface FaqItem {
  readonly question: string;
  readonly answer: string;
}

/** A question's number as the list draws it: "Q1", "Q12" (hidden from a
 *  reader, who hears the list's own numbering). */
export function faqNumber(index: number): string {
  return `Q${index + 1}`;
}
