import { BOOKING } from "@/components/site/content";
import FrameBreak from "@/components/ui/FrameBreak";
import RevealLine from "@/components/ui/RevealLine";

import HandRing from "./HandRing";

/**
 * ─── BookCall ───
 *
 * The page's main call to act: "Book a call", ringed by hand (the user's
 * frame). The ring says it is pressed, as the brackets do elsewhere (ui/
 * Brackets); its whole ellipse is the press area.
 *
 * THE HAND ON IT brings the portrait behind into focus (portrait/
 * PortraitStage) and breaks its frame as the contact's breaks (ui/
 * FrameBreak, a small word cut once through its centre, again and again
 * while the hand stays): the word AND ITS RING, which are one drawing — the
 * ring's two halves thrown apart with the word's — and the portrait behind
 * them, drawn by its own scene.
 *
 * Server component: markup and data- hooks only.
 */
export default function BookCall({ respectReducedMotion = false }: { respectReducedMotion?: boolean }) {
  return (
    <a href={BOOKING.href} data-cta-book>
      <span data-cta-book-word>
        <HandRing pen />
        <RevealLine>
          {BOOKING.label}
          <span className="sr-only"> {BOOKING.note}</span>
        </RevealLine>
        <FrameBreak
          word={
            <>
              <HandRing />
              {BOOKING.label}
            </>
          }
          trigger="[data-cta-book]"
          respectReducedMotion={respectReducedMotion}
        />
      </span>
    </a>
  );
}
