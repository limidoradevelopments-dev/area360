import RevealLine from "@/components/ui/RevealLine";

import { stepPlace, type ProcessStep } from "./content";

/**
 * ─── ProcessSteps ───
 *
 * The three steps, as a list a reader hears whole and in order: each its
 * place ("Step 1 of 3", said, not drawn), its verb, its name and its
 * paragraph.
 *
 * ON THE SCREEN, ONE AT A TIME (process.css): every step lies over the
 * whole stage on its grid — its verb at the top on column 9, its name and
 * paragraph at the foot on column 9 (on a phone, the verb above the flower
 * at the margin, the words across the four columns under it) — and only the
 * current step's lines stand in their masks; the others wait out of them,
 * unseen but still read (processMotion moves them).
 *
 * THE PARAGRAPH, its measure held in its own ems (data-measure: the frame's
 * breaks at every desktop and tablet width; a phone's four columns hold its
 * own from 344 up, and wrap it under that), waits unseen until it is split
 * into the lines the browser drew (ui/splitLines), each in its own mask.
 *
 * Server component: markup and data- hooks only.
 */
export interface ProcessStepsProps {
  steps: readonly ProcessStep[];
}

export default function ProcessSteps({ steps }: ProcessStepsProps) {
  return (
    <ol data-process-steps>
      {steps.map((step, k) => (
        <li key={step.slug} id={`process-${step.slug}`} data-process-step={k}>
          <p data-process-verb>
            <RevealLine>
              <span className="sr-only">{stepPlace(k)}: </span>
              {step.verb}
            </RevealLine>
          </p>
          <div data-process-words>
            <h3 data-process-name>
              <RevealLine>{step.name}</RevealLine>
            </h3>
            <p data-process-copy data-measure="wide" data-reveal-lines="">
              {step.about}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
