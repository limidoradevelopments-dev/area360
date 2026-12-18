import RevealLine from "@/components/ui/RevealLine";

import type { HeroLede as Lede } from "../content";

/**
 * ─── HeroLede ───
 *
 * The manifesto: a line to a mask. The frames break it differently (the
 * desktop after "for", the phone after "those"), so both breaks are laid
 * and the stylesheet shows one; a reader hears the sentence once.
 *
 * Server component: markup and data- hooks only.
 */
export default function HeroLede({ lede }: { lede: Lede }) {
  return (
    <p data-hero-lede>
      <span className="sr-only">{lede.sentence}</span>
      <span data-hero-lede-lines="wide" aria-hidden="true">
        {lede.wide.map((line) => (
          <RevealLine key={line}>{line}</RevealLine>
        ))}
      </span>
      <span data-hero-lede-lines="narrow" aria-hidden="true">
        {lede.narrow.map((line) => (
          <RevealLine key={line}>{line}</RevealLine>
        ))}
      </span>
    </p>
  );
}
