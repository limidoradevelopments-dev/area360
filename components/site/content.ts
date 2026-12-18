/**
 * ─── Site · who and where ───
 *
 * The site's identity, written once: its address and name, the person
 * behind it, their work and profiles, the contact, and the words search
 * engines and share cards show. The page's metadata (app/layout.tsx,
 * app/page.tsx), its structured data (SiteJsonLd), the robots file, the
 * sitemap and the contact links read it, so what a visitor reads and what
 * a search engine is told never drift apart.
 */

/** The one address the site answers at (Cloudflare Pages; the www and
 *  pages.dev hosts send to it or stay out of the index: public/_headers). */
export const SITE_URL = "https://kaviklavis.com";

export interface Profile {
  readonly label: string;
  readonly href: string;
}

/** The person behind the site. */
export const PERSON = {
  name: "Kavin Thilakarathna",
  role: "Creative Developer & Designer",
  email: "kaveenthilakarathna582@gmail.com",
  country: { name: "Sri Lanka", code: "LK" },
  /** What the work is (the structured data's knowsAbout). */
  skills: ["UI/UX Design", "Web Design", "Web Development", "Brand Identity", "WebGL"],
  /** Elsewhere (the structured data's sameAs). */
  profiles: [
    { label: "LinkedIn", href: "https://www.linkedin.com/in/kavin-thilakarathna/" },
    { label: "X", href: "https://x.com/kaviklavis" },
  ] as readonly Profile[],
  /** On X, for the share card's creator. */
  handle: "@kaveen00",
  /** WhatsApp, the number with its country code and digits only (as wa.me
   *  takes it), or null: not given yet, and the footer's word is then no
   *  link. */
  whatsapp: null as string | null,
} as const;

/** The one way to reach the studio: a mail, from the hero's row on a
 *  desktop and the header on a phone. Its word "Start a project" since
 *  2026-12-19 (the user; it was "Contact"; capitals are the stylesheets'). */
export const CONTACT = {
  label: "Start a project",
  href: `mailto:${PERSON.email}`,
  /** Said after the label to a screen reader: where the link goes. */
  note: "by email",
} as const;

/** The closing call's way in (components/cta). A mail that says what it is
 *  for until there is a booking page: then its address here, and its
 *  note. */
export const BOOKING = {
  label: "Book a call",
  href: `mailto:${PERSON.email}?subject=${encodeURIComponent("Book a call")}`,
  note: "by email",
} as const;

/** The studio's own clock, wherever it ticks (the header, the footer): the
 *  time where the work is made. */
export const STUDIO_CLOCK = {
  timeZone: "Asia/Colombo",
  /* Said before the time to a screen reader; not shown. */
  label: "Local time in Sri Lanka",
} as const;

/** THE ABOUT PAGE, HELD BACK (2026-12-18, the user: the site's first
 *  version goes out without it, "just for now"). While false, nothing
 *  links to it — not the header's nav, not the footer's — the sitemap
 *  leaves it out and the page asks not to be indexed (app/about). Its route
 *  and its code stay, so out/about.html is still made. To bring it back:
 *  true, and nothing else. */
export const ABOUT_LISTED = false;

/** The year the site stands under, at the hero's foot and the page's. */
export const COPYRIGHT_YEAR = 2026;

/**
 * The site, as search engines and share cards show it.
 *
 * NAME: "Kavi Klavis", the site's own (its domain); Google takes a site's
 * name first from the home page's WebSite structured data, with these
 * alternates if it will not use the first.
 *
 * TITLE: the person's name first — the search a portfolio must win — then
 * what they do; the site's name last, where Google drops it when the
 * result already shows it. Under ~60 characters before the name.
 *
 * DESCRIPTION: the most important first (Google cuts a snippet to the
 * device's width): who, what, where, every discipline in plain words, no
 * keyword list.
 *
 * SHARE: a share card is read by people, not ranked: the hero's own words.
 */
export const SITE = {
  name: "Kavi Klavis",
  alternateNames: ["kavi", "kaviklavis.com"],
  language: "en",
  locale: "en_US",
  title: `${PERSON.name} — ${PERSON.role} | Kavi Klavis`,
  description: `${PERSON.name} is a creative developer and designer in Sri Lanka: UI/UX, web design and development, brand identity and WebGL. Available worldwide.`,
  share: {
    title: `${PERSON.name} — ${PERSON.role}`,
    description:
      "Designing the visceral, not just the visible. Digital experiences that leave a feeling long after the screen goes dark.",
  },
  /** The page's black (tokens.css --color-night): the browser's bars, the
   *  app icon's ground. */
  night: "#0A0A0A",
} as const;
