import { worksCount } from "./content";

/**
 * ─── WorksCount ───
 *
 * How many works there are, at the head's right margin (2026-11-29, the
 * user's frame: "(06)" on the 12th column, on the title's top line — "this
 * is showing the works amount"): the count in two figures in brackets, in
 * the section title's voice, on its first line. It is the list's own
 * length, so a work added counts itself.
 *
 * READ AS WORDS: the figures are hidden from a reader, who hears "5 works".
 *
 * Server component: markup and data- hooks only.
 */
export interface WorksCountProps {
  count: number;
}

export default function WorksCount({ count }: WorksCountProps) {
  const { shown, said } = worksCount(count);
  return (
    <p data-works-count>
      <span aria-hidden="true">{shown}</span>
      <span className="sr-only">{said}</span>
    </p>
  );
}
