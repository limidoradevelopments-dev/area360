import { FaqList } from "@/components/faq";
import Ledger from "@/components/ui/Ledger";

import { ABOUT_FAQ, ABOUT_STATEMENT, ABOUT_WORK } from "./content";

/**
 * ─── The about page's sections under its first screen ───
 *
 * The statement, how the work is done, the questions (about.css lays them;
 * AboutFlow plays their entrance). Server components: markup and data-
 * hooks only.
 */

/** One paragraph, its first line from the axis. */
export function AboutStatement() {
  return (
    <section aria-label={ABOUT_STATEMENT.label} data-about-statement data-reveal-block>
      <p data-about-statement-copy data-reveal-lines="">
        {ABOUT_STATEMENT.text}
      </p>
    </section>
  );
}

/** "How I work": a ledger, its paragraphs on the axis. */
export function AboutWork() {
  return (
    <Ledger id="about-work" label={ABOUT_WORK.label} hook="work">
      <div data-about-work-copy>
        {ABOUT_WORK.paragraphs.map((paragraph) => (
          <p key={paragraph} data-reveal-lines="">
            {paragraph}
          </p>
        ))}
      </div>
    </Ledger>
  );
}

/** The questions people ask: a ledger whose rule tops the first. */
export function AboutFaq() {
  return (
    <Ledger id="about-faq" label={ABOUT_FAQ.label} hook="faq">
      <FaqList groups={ABOUT_FAQ.groups} idPrefix="about-faq" />
    </Ledger>
  );
}
