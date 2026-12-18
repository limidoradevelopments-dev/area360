import ClockFace from "@/components/ui/ClockFace";
import MarkGlyph from "@/components/ui/MarkGlyph";
import RevealLine from "@/components/ui/RevealLine";

import FooterShell from "./FooterShell";
import FooterLists, { FooterWord } from "./FooterLists";
import FooterTop from "./FooterTop";
import { FOOTER_CLOCK, FOOTER_COLOPHON, FOOTER_LISTS, FOOTER_RIGHTS, FOOTER_ROLE } from "./content";

/**
 * ─── SiteFooter ───
 *
 * The page's foot (the user's 1920 frame, its grid overlay and their phone
 * frame, 2026-12-04), laid over the closing portrait's chest: the mark at
 * the margin, what the studio is on the page's axis and its clock at the
 * right margin, all hung from one cap line, the header's bar again at the
 * page's other end; the three lists on columns 7, 9 and 11; and on the
 * foot's baseline, the hero's, the rights, the colophon and the way back
 * up. On a phone, four columns, the frame's own places (footer.css).
 *
 * It has no ground: the picture behind it is the closing call's
 * (components/cta), which is handed this as its children.
 *
 * Its element and its entrance are FooterShell's; everything in it is made
 * here.
 *
 * Server component.
 */
export interface SiteFooterProps {
  className?: string;
  /**
   * Off by default: the motion plays for everyone. When on and the visitor
   * prefers reduced motion, the lines lose their rise and only fade in.
   */
  respectReducedMotion?: boolean;
}

export default function SiteFooter({ className, respectReducedMotion }: SiteFooterProps) {
  return (
    <FooterShell className={className} respectReducedMotion={respectReducedMotion}>
      <div data-footer-mark data-footer-block aria-hidden="true">
        <RevealLine>
          <MarkGlyph />
        </RevealLine>
      </div>
      <p data-footer-role data-footer-block>
        {FOOTER_ROLE.map((line, k) => (
          <RevealLine key={line}>
            {line}
            {k < FOOTER_ROLE.length - 1 ? " " : null}
          </RevealLine>
        ))}
      </p>
      <p data-footer-clock data-footer-block>
        <span className="sr-only">{FOOTER_CLOCK.label} </span>
        <RevealLine>
          <ClockFace timeZone={FOOTER_CLOCK.timeZone} within="[data-footer-clock]" />{" "}
        </RevealLine>
        <RevealLine>{FOOTER_CLOCK.zone}</RevealLine>
      </p>
      <FooterLists lists={FOOTER_LISTS} />
      <div data-footer-rights data-footer-block>
        <p>
          <RevealLine>
            {FOOTER_RIGHTS.year}
            <span data-footer-wide> {FOOTER_RIGHTS.reserved}</span>
          </RevealLine>
        </p>
        <p data-footer-wide data-reveal-lines="">
          {FOOTER_RIGHTS.notice}
        </p>
      </div>
      <div data-footer-colophon data-footer-block>
        <FooterWord link={FOOTER_COLOPHON} />
      </div>
      <FooterTop />
    </FooterShell>
  );
}
