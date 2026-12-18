import RevealLine from "@/components/ui/RevealLine";

import type { HeroTitleLine } from "../content";

/**
 * ─── HeroTitle ───
 *
 * The headline: Nyght Serif Light, a line to a mask, and its one script
 * word in Carattere on the same baseline (copy.css). It condenses out of
 * ink (ui/ink): its type waits unseen where it stands (data-reveal-ink).
 *
 * Server component: markup and data- hooks only.
 */
export interface HeroTitleProps {
  id: string;
  lines: readonly HeroTitleLine[];
}

export default function HeroTitle({ id, lines }: HeroTitleProps) {
  return (
    <h1 id={id} data-hero-title data-reveal-ink="">
      {lines.map((line, k) => (
        <RevealLine key={line.text}>
          {line.text}
          {line.script ? (
            <>
              {" "}
              <span data-hero-script>{line.script}</span>
            </>
          ) : null}
          {/* A space between the lines for a reader of the text. */}
          {k < lines.length - 1 ? " " : null}
        </RevealLine>
      ))}
    </h1>
  );
}
