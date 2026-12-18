import { ABOUT_LISTED, PERSON, STUDIO_CLOCK } from "@/components/site/content";

/**
 * ─── Header · content ───
 *
 * The mark, the nav, the role, the clock and the phone's menu. Every link is
 * written as the address it names from anywhere on the site ("/about", a
 * section of the home page "/#works"); ui/SiteLink draws it as what it is
 * from the page it is on — a section of this page glided to (Lenis), another
 * page turned to without a reload (ui/turning.ts). The contact is the
 * site's (components/site).
 */

/** The mark: the home page — on it, back to its top (Lenis takes "#top" to
 *  0). */
export const HEADER_MARK = {
  href: "/",
  label: "Kavi Klavis, home",
} as const;

export interface HeaderLink {
  readonly label: string;
  readonly href: string;
}

export const HEADER_NAV_LABEL = "Primary";

/** About first, while the about page is listed (components/site
 *  ABOUT_LISTED: held back for the first version). */
export const HEADER_NAV: readonly HeaderLink[] = [
  ...(ABOUT_LISTED ? [{ label: "About", href: "/about" }] : []),
  { label: "Work", href: "/#works" },
  { label: "Services", href: "/#services" },
  { label: "Process", href: "/#process" },
];

/** A line of the role: a string, or a line a tablet says in two — its parts
 *  side by side on a desktop and in a phone's menu, one under the other
 *  from 768 to 1279 (HeaderRole, header.css). */
export type HeaderRoleLine = string | readonly string[];

/** Who and what, a line to a mask (2026-12-19, the user: the name over the
 *  role, on the role's column; capitals are the stylesheet's), the site's
 *  own words (components/site PERSON: "Creative Developer & Designer").
 *  THE ROLE SAYS ITSELF IN TWO ON A TABLET: from column 9 at 768 its whole
 *  line reaches ~200px, across the clock's zone under its time; broken
 *  before its "&" it stands clear of it, as the frame's own break did. */
export const HEADER_ROLE: readonly HeaderRoleLine[] = [PERSON.name, PERSON.role.split(/ (?=& )/)];

/** The studio's own clock: the time where the work is made. */
export const HEADER_CLOCK = {
  ...STUDIO_CLOCK,
  zone: "GMT +5.30 LK",
} as const;

/** The phone's menu button: what it says, open and shut. */
export const HEADER_MENU = {
  open: "Menu",
  close: "Close",
} as const;
