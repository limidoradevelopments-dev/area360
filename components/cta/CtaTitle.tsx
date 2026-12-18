import RevealLine from "@/components/ui/RevealLine";

import type { CtaTitleLine } from "./content";

/**
 * ─── CtaTitle ───
 *
 * The page's last words, in the billboard's voice: Nyght Serif Light, a
 * line to a mask, in the middle of the page, and its one script word in
 * Carattere on the same baseline (cta.css). It condenses out of ink
 * (entrance.ts, ui/ink): its type waits unseen where it stands.
 *
 * Server component: markup and data- hooks only.
 */
export interface CtaTitleProps {
  id: string;
  lines: readonly CtaTitleLine[];
}

export default function CtaTitle({ id, lines }: CtaTitleProps) {
  return (
    <h2 id={id} data-cta-title data-reveal-ink="">
      {lines.map((line, k) => (
        <RevealLine key={line.text}>
          {line.text}
          {line.script ? (
            <>
              {" "}
              <span data-cta-script>{line.script}</span>
            </>
          ) : null}
          {/* A space between the lines for a reader of the text. */}
          {k < lines.length - 1 ? " " : null}
        </RevealLine>
      ))}
    </h2>
  );
}
