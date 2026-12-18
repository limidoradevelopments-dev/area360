import type { Work } from "./content";

/**
 * A work's page. A MODULE OF ITS OWN, importing nothing but a type (as
 * placeholder.ts): the work's page links from a client section, and a value
 * from content.ts would carry every work and the pictures' manifest into
 * that page's script.
 */
export function workHref(work: Pick<Work, "slug">): string {
  return `/works/${work.slug}`;
}
