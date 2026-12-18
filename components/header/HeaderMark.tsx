import MarkGlyph from "@/components/ui/MarkGlyph";
import RevealLine from "@/components/ui/RevealLine";
import SiteLink from "@/components/ui/SiteLink";

import { HEADER_MARK } from "./content";

/**
 * ─── HeaderMark ───
 *
 * The user's mark (ui/MarkGlyph) in the whole white, coming down into its
 * own mask: a link home (ui/SiteLink: on the home page, back to its top).
 *
 * Markup and data- hooks only (in the header's client tree).
 */
export default function HeaderMark() {
  return (
    <SiteLink href={HEADER_MARK.href} aria-label={HEADER_MARK.label} data-header-mark>
      <RevealLine>
        <MarkGlyph />
      </RevealLine>
    </SiteLink>
  );
}
