import { ABOUT_LISTED, STUDIO_CLOCK } from "@/components/site/content";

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
  { label: "Works", href: "/#works" },
  { label: "Services", href: "/#services" },
  { label: "Process", href: "/#process" },
];

/** What the studio is, a line to a mask, broken where the frame breaks it. */
export const HEADER_ROLE: readonly string[] = ["Creative Developer", "Designer"];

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
