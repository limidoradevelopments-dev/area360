import RevealLine from "@/components/ui/RevealLine";

/**
 * ─── ProcessTitle ───
 *
 * The section's heading, at the left margin under its tag: the section
 * title's voice (Nyght Serif Light, 34 on 40), a statement in two lines as
 * each frame breaks it (content.ts PROCESS_HEADING) — both breaks laid, the
 * stylesheet showing one, a reader hearing the sentence once. Every line
 * authored, none wrapped.
 *
 * IT CONDENSES OUT OF INK (ui/ink, played by ProcessSection: a main title's
 * entrance, as the works'): its type waits unseen where it stands; where
 * there is no ink its lines rise into their masks.
 *
 * Server component: markup and data- hooks only.
 */
export interface ProcessTitleProps {
  id: string;
  heading: { readonly sentence: string; readonly wide: readonly string[]; readonly narrow: readonly string[] };
}

export default function ProcessTitle({ id, heading }: ProcessTitleProps) {
  return (
    <h2 id={id} data-process-title data-reveal-ink="">
      <span className="sr-only">{heading.sentence}</span>
      <span data-process-title-lines="wide" aria-hidden="true">
        {heading.wide.map((line) => (
          <RevealLine key={line}>{line}</RevealLine>
        ))}
      </span>
      <span data-process-title-lines="narrow" aria-hidden="true">
        {heading.narrow.map((line) => (
          <RevealLine key={line}>{line}</RevealLine>
        ))}
      </span>
    </h2>
  );
}
