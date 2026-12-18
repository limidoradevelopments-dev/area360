import RevealLine from "@/components/ui/RevealLine";
import SiteLink from "@/components/ui/SiteLink";

import { FOOTER_AWAY_NOTE, type FooterLink, type FooterList } from "./content";

/**
 * ─── FooterLists ───
 *
 * Where to go from the page's foot: each list a title at the half white
 * over its links (footer.css; a phone draws the links alone, the titles
 * still there for a reader). A link answers the hand with the site's
 * hairline (ui/link-cue.css); a word with nowhere to go yet is no link. A
 * place on the site is the site's link (ui/SiteLink: a section of this
 * page glided to, another page turned to without a reload).
 *
 * Server components: markup and data- hooks only.
 */
export function FooterWord({ link }: { link: FooterLink }) {
  const { label, href, away } = link;
  /* An anchor without an address is HTML's own placeholder for a link to
     come: read as a word, skipped by the keyboard. */
  if (!href) {
    return (
      <a>
        <RevealLine>{label}</RevealLine>
      </a>
    );
  }
  if (away) {
    return (
      <a href={href} data-link-cue target="_blank" rel="me noopener">
        <RevealLine>
          {label}
          <span className="sr-only"> {FOOTER_AWAY_NOTE}</span>
        </RevealLine>
      </a>
    );
  }
  return (
    <SiteLink href={href} data-link-cue>
      <RevealLine>{label}</RevealLine>
    </SiteLink>
  );
}

export default function FooterLists({ lists }: { lists: readonly FooterList[] }) {
  return lists.map((list) => {
    const id = `footer-${list.slug}`;
    /* The page's own sections are its navigation; the rest are lists. */
    const Box = list.slug === "navigation" ? "nav" : "div";
    return (
      <Box key={list.slug} data-footer-list={list.slug} data-footer-block {...(Box === "nav" ? { "aria-labelledby": id } : {})}>
        <h3 id={id} data-footer-list-title>
          <RevealLine>{list.title}</RevealLine>
        </h3>
        <ul aria-labelledby={id}>
          {list.links.map((link) => (
            <li key={link.label}>
              <FooterWord link={link} />
            </li>
          ))}
        </ul>
      </Box>
    );
  });
}
