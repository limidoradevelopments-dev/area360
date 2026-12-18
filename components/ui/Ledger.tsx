import type { ReactNode } from "react";

import { cx } from "./cx";
import RevealLine from "./RevealLine";

/**
 * ─── Ledger ───
 *
 * A labelled block of a page on the night (the about page's "How I work"
 * and its questions, the user's frame 2026-12-17): a hairline across the
 * margins; under it the label — the support voice in capitals — at the
 * margin, and what it labels on the page's axis (column 7), THE TWO ON ONE
 * FIRST BASELINE (the grid aligns them: ledger.css). On a phone the label
 * stands over its body.
 *
 * How far the body's first line stands under the rule is the instance's
 * (`--ledger-drop` on its className's rule): a passage hangs a step under
 * it; a list whose first row the rule tops hangs from it at once.
 *
 * Its entrance is the house's (ui/revealBlocks: it is a [data-reveal-block]):
 * the rule draws out from its centre, the label and the body's lines rise.
 *
 * Server component: markup and data- hooks only.
 */
export interface LedgerProps {
  /** The label's id: the section is labelled by it. */
  id: string;
  label: string;
  children: ReactNode;
  className?: string;
  /** Its own hook, for a page's stylesheet to set the drop and the body. */
  hook?: string;
}

export default function Ledger({ id, label, children, className, hook }: LedgerProps) {
  return (
    <section
      aria-labelledby={id}
      data-ledger={hook ?? ""}
      data-reveal-block
      className={cx(className)}
    >
      <span data-ledger-rule data-reveal-wipe="centre" aria-hidden="true" />
      <h2 id={id} data-ledger-label>
        <RevealLine>{label}</RevealLine>
      </h2>
      <div data-ledger-body>{children}</div>
    </section>
  );
}
