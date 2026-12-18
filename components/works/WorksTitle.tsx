import { Fragment } from "react";

import type { WorksHeadingLine } from "./content";

/**
 * ─── WorksTitle ───
 *
 * The section's heading, on the page's axis (column 7, as the hero's
 * words and the promise's copy stand; 2 on a phone): the section title's
 * voice — the title's face, Nyght Serif Light (2026-11-28, the user) — a
 * statement in two lines as the frame breaks it. IT CONDENSES OUT OF INK
 * (2026-12-09, the user: the main titles' entrance; ui/ink, played by
 * WorksSection): its type waits unseen where it stands (data-reveal-ink).
 *
 * A LINE IN PARTS (content.ts WorksHeadingLine): said on one line from 1280
 * up, one part under another below (works.css), so a tablet and a phone
 * hear the same words broken in three. Every line authored, none wrapped.
 * The lines are spaced for a reader: one sentence, said whole, once.
 *
 * Server component: markup and data- hooks only.
 */
export interface WorksTitleProps {
  id: string;
  lines: readonly WorksHeadingLine[];
}

export default function WorksTitle({ id, lines }: WorksTitleProps) {
  return (
    <h2 id={id} data-works-title data-reveal-ink="">
      {lines.map((line, k) => (
        <Fragment key={k}>
          {k > 0 ? " " : null}
          <span data-works-title-line>
            {typeof line === "string"
              ? line
              : line.map((part, j) => (
                  <Fragment key={j}>
                    {j > 0 ? " " : null}
                    <span data-works-title-part>{part}</span>
                  </Fragment>
                ))}
          </span>
        </Fragment>
      ))}
    </h2>
  );
}
