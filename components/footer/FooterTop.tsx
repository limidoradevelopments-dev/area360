import RevealLine from "@/components/ui/RevealLine";

import { FOOTER_TOP } from "./content";

/**
 * ─── FooterTop ───
 *
 * The way back up, at the right margin: its words and the user's arrow (the
 * arrow alone on a phone, the words still there for a reader). The hand on
 * it sends the arrow up out of its box as the next comes in from under it
 * (footer.css): the house's state swap, two of them behind a mask one tall.
 *
 * Server component: markup and data- hooks only.
 */
function Arrow() {
  return (
    <svg viewBox="0 0 10 11" fill="none" aria-hidden="true" focusable="false">
      <path
        d="M5.46973 0.233398L9.6454 4.62893C9.93076 4.92932 9.91855 5.40417 9.61812 5.68949C9.31773 5.97478 8.84294 5.96255 8.55765 5.66216L7.3809 4.42317C6.76633 3.7761 5.67676 4.21106 5.67676 5.10347V9.87891C5.67676 10.2931 5.34097 10.6289 4.92676 10.6289C4.51254 10.6289 4.17676 10.2931 4.17676 9.87891V5.10147C4.17676 4.20907 3.0872 3.7741 2.47263 4.42116L1.29392 5.66217C1.00862 5.96255 0.533834 5.97479 0.233443 5.6895C-0.0669827 5.40417 -0.0791945 4.92932 0.206169 4.62893L4.38184 0.233398C4.67768 -0.0778485 5.17388 -0.0778485 5.46973 0.233398Z"
        fill="currentColor"
      />
    </svg>
  );
}

export default function FooterTop() {
  return (
    <a href={FOOTER_TOP.href} data-footer-top data-footer-block>
      <span data-footer-top-label>
        <RevealLine>{FOOTER_TOP.label}</RevealLine>
      </span>
      <RevealLine>
        <span data-footer-arrow>
          <span data-footer-arrow-run>
            <Arrow />
            <Arrow />
          </span>
        </span>
      </RevealLine>
    </a>
  );
}
