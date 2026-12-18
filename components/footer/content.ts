import { ABOUT_LISTED, CONTACT, COPYRIGHT_YEAR, PERSON, STUDIO_CLOCK } from "@/components/site/content";

/**
 * ─── Footer · content ───
 *
 * The page's foot, over the closing portrait (the user's 1920 frame and
 * their phone frame, 2026-12-04): the mark, what the studio is, its clock;
 * where to go, on this page and off it; the rights, the colophon, the way
 * back up. The person, their profiles and the contact are the site's
 * (components/site). Capitals are the stylesheet's.
 */

export interface FooterLink {
  readonly label: string;
  /** Where it goes; null where there is nowhere yet: the word stands, and
   *  is no link. */
  readonly href: string | null;
  /** Another site: opened beside this one. */
  readonly away?: boolean;
}

export interface FooterList {
  /** Its id in the page and its hook in the stylesheet. */
  readonly slug: "navigation" | "social" | "direct";
  readonly title: string;
  readonly links: readonly FooterLink[];
}

const profile = (label: string) => PERSON.profiles.find((p) => p.label === label)?.href ?? null;

/** What the studio is, a line to a mask, broken where the frame breaks it. */
export const FOOTER_ROLE: readonly string[] = ["Creative developer & designer.", "Based in Sri Lanka – working", "worldwide"];

export const FOOTER_CLOCK = {
  ...STUDIO_CLOCK,
  zone: "UTC+05:30 · LK",
} as const;

export const FOOTER_LISTS: readonly FooterList[] = [
  {
    slug: "navigation",
    title: "Navigation",
    links: [
      { label: "Home", href: "/" },
      /* While the about page is listed (components/site ABOUT_LISTED). */
      ...(ABOUT_LISTED ? [{ label: "About", href: "/about" }] : []),
      { label: "Services", href: "/#services" },
      /* 2026-12-18, the user: the process in the list too, in page order. */
      { label: "Process", href: "/#process" },
      { label: "Contact", href: "/#contact" },
    ],
  },
  {
    slug: "social",
    title: "Social",
    links: [
      { label: "LinkedIn", href: profile("LinkedIn"), away: true },
      { label: "X / Twitter", href: profile("X"), away: true },
    ],
  },
  {
    slug: "direct",
    title: "Direct",
    links: [
      { label: "Email", href: CONTACT.href },
      { label: "WhatsApp", href: PERSON.whatsapp ? `https://wa.me/${PERSON.whatsapp}` : null, away: true },
    ],
  },
];

/** The rights: the year alone on a phone, the rest after it on a desktop. */
export const FOOTER_RIGHTS = {
  year: `© ${COPYRIGHT_YEAR}.`,
  reserved: "All rights reserved",
  notice: "Any reproduction, distribution, or use of the materials without permission is prohibited.",
} as const;

/** How the site is made: its page is still to come. */
export const FOOTER_COLOPHON: FooterLink = { label: "Colophon", href: null };

/** Back to the first screen (Lenis takes "#top" to 0). */
export const FOOTER_TOP = { label: "Back to top", href: "#top" } as const;

/** Said of a link that opens beside this page; not shown. */
export const FOOTER_AWAY_NOTE = "(opens in a new tab)";
