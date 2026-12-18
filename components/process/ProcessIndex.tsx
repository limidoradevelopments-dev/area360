import RevealLine from "@/components/ui/RevealLine";

import { stepNumber, stepPlace, type ProcessStep } from "./content";

/**
 * ─── ProcessIndex ───
 *
 * Where the visitor is in the process, at the right margin (the user's
 * frame: "01 02 03" one under another, the current one in the whole white,
 * the others at the half): the steps' numbers in the support voice, hung
 * from the stage's top line with the step's verb and the tag. The current
 * number is the motion's to mark (processMotion: data-process-at — never
 * data-current, the hand's current's own canvas hook); the server marks
 * the first.
 *
 * EACH NUMBER GOES TO ITS STEP (2026-12-11, the user: "make those
 * clickable … it needs to go through that"): a button, said to a reader as
 * the step it goes to ("Go to step 2 of 3: Shape"; the current one
 * aria-current), its digits a picture. The press is answered at once — the
 * step's words change — and the page travels to the step's place in the
 * pin, the flower opening or closing on the way (processMotion `go`). The
 * hand finds it as it finds a link: a hairline drawn under it
 * (ui/link-cue.css), a press area wider than the number.
 *
 * Its numbers drop into their masks as the stage arrives (data-reveal-drop).
 * Without scripting the column is not drawn (process.css): nothing would
 * answer a press.
 *
 * Server component: markup and data- hooks only.
 */
export default function ProcessIndex({ steps }: { steps: readonly ProcessStep[] }) {
  return (
    <ol data-process-index data-reveal-drop>
      {steps.map((step, k) => (
        <li key={step.slug} data-process-number data-process-at={k === 0 ? "" : undefined}>
          <button
            type="button"
            data-process-go={k}
            data-link-cue
            aria-label={`Go to ${stepPlace(k).toLowerCase()}: ${step.verb}`}
            aria-current={k === 0 ? "step" : undefined}
          >
            <RevealLine>{stepNumber(k)}</RevealLine>
          </button>
        </li>
      ))}
    </ol>
  );
}
