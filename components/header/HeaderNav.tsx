import RevealLine from "@/components/ui/RevealLine";
import SiteLink from "@/components/ui/SiteLink";

import { HEADER_NAV, HEADER_NAV_LABEL } from "./content";

/**
 * ─── HeaderNav ───
 *
 * The site's sections, a word a line. Each word comes into its own mask
 * INSIDE its link: the mask clips the word, never the link, so the link's
 * widened press area stays whole. Each link is the site's (ui/SiteLink): a
 * section of this page, or another page turned to without a reload.
 *
 * Markup and data- hooks only (in the header's client tree).
 */
export default function HeaderNav() {
  return (
    <nav aria-label={HEADER_NAV_LABEL} data-header-nav>
      <ul>
        {HEADER_NAV.map((link) => (
          <li key={link.href}>
            <SiteLink href={link.href} data-header-link data-link-cue>
              <RevealLine>{link.label}</RevealLine>
            </SiteLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
