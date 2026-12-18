import { CONTACT } from "@/components/site/content";
import Brackets, { bracketed } from "@/components/ui/Brackets";
import FrameBreak from "@/components/ui/FrameBreak";
import RevealLine from "@/components/ui/RevealLine";

/**
 * ─── HeroContact ───
 *
 * The contact on a desktop, on the headline's first baseline at column 11;
 * a phone sets it in the header instead (header/HeaderContact).
 *
 * The page's main call to act, in brackets (ui/Brackets; no hairline under
 * it): the hand on it breaks the frame round it, the scene and the word,
 * once through the word's centre (ui/FrameBreak: a small word).
 *
 * Server component: markup and data- hooks only.
 */
export default function HeroContact() {
  return (
    <a href={CONTACT.href} data-hero-contact>
      <RevealLine>
        <Brackets>{CONTACT.label}</Brackets>
        <span className="sr-only"> {CONTACT.note}</span>
      </RevealLine>
      <FrameBreak word={bracketed(CONTACT.label)} />
    </a>
  );
}
