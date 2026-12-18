/**
 * ─── Services · content ───
 *
 * What I offer, the nav's #services (the user's 1920 frame and their phone
 * frame, 2026-11-29): a list of the services, each its name billed large,
 * and under it, opened, what it is — a paragraph, a seal carved with its
 * sigil, and the way to get in touch.
 *
 * THE COPY IS THE USER'S, EXACTLY (2026-11-29: "use this … content
 * breaking line exactly as it is"): each service one paragraph, as given.
 * The frame's own words were a wireframe's.
 *
 * TO ADD A SERVICE: add it to SERVICES, in the order the list should show
 * it, with its sigil in public/services (a 160 × 160 drawing in strokes:
 * the seal carves its lines, ServiceSeal). Its place is its place in the
 * list.
 */

export interface Service {
  /** Its id in the page: its row's and its panel's, lower case, words
   *  joined by "-". */
  readonly slug: string;
  /** Its name, billed in the list. */
  readonly name: string;
  /** What it is, one paragraph. */
  readonly about: string;
  /** Its sigil, from /public: a drawing in strokes, carved into the seal. */
  readonly sigil: string;
}

/** The section's tag, its heading (ui/EyeTag, bare): 2026-12-19, the
 *  user's; it was the frame's "What I offer". */
export const SERVICES_TAG = { word: "Services" } as const;

/** The call to act under each paragraph: the hero's contact, in its words
 *  (2026-12-19, the user's "DISCUSS A PROJECT"; it was the frame's "GET IN
 *  TOUCH"; capitals are the stylesheet's). */
export const SERVICES_CONTACT = {
  label: "Discuss a project",
} as const;

/**
 * FOUR SINCE 2026-12-19 (the user): Creative Direction became Art Direction,
 * Web Development became Creative Development, UI/UX Design left the list;
 * in this order, Art Direction last (the user, the same day: "web design,
 * creative development, brand identity then art direction"). Each keeps its
 * slug (its row's and panel's ids in the page) and its sigil, so a renamed
 * service carries its own drawing; a sigil's file name is its first place
 * in the list, not its place now.
 */
export const SERVICES: readonly Service[] = [
  {
    slug: "web-design",
    name: "Web Design",
    about:
      "Someone arriving at your website has very little context for what you do. I think about what they should see first, where their curiosity might take them and what deserves a moment of their attention.",
    sigil: "/services/01-web-design.svg",
  },
  {
    slug: "web-development",
    name: "Creative Development",
    about:
      "A little resistance when you drag something. The way an image settles after you scroll. These are decisions I make in code, alongside the work of keeping a website fast and responsive.",
    sigil: "/services/02-web-development.svg",
  },
  {
    slug: "brand-identity",
    name: "Brand Identity",
    about:
      "You should be able to cover up your logo and still recognise your brand. The type, the colours, the way everything sits together. That’s the kind of familiarity I design for.",
    sigil: "/services/04-brand-identity.svg",
  },
  {
    slug: "creative-direction",
    name: "Art Direction",
    about:
      "Sometimes a single photograph tells you more about a brand than an entire moodboard. Finding that one image, colour or idea that everything else can grow from is where I begin.",
    sigil: "/services/05-creative-direction.svg",
  },
];

/**
 * HELD BACK, NOT SHOWN (2026-12-19, the user: UI/UX Design taken out of the
 * list, "for potential future implementation"). Its words and its sigil
 * (public/services/03-ui-ux-design.svg) are kept as they were; to bring it
 * back, put it into SERVICES where it should stand. Nothing reads this: a
 * sigil is carved only for a service in the list (Services.tsx).
 */
export const SERVICES_HELD: readonly Service[] = [
  {
    slug: "ui-ux-design",
    name: "UI/UX Design",
    about:
      "I turn complex problems into simple, intuitive digital experiences. By understanding people, their needs and behaviours, I design interfaces that feel natural and make every interaction meaningful.",
    sigil: "/services/03-ui-ux-design.svg",
  },
];

/** A service's number, by its place in the list, as the frame writes it
 *  ("S. 001"): beside its paragraph on a desktop (ServicePanel). */
export function serviceNumber(index: number): string {
  return `S. ${String(index + 1).padStart(3, "0")}`;
}

/** The service open when the page arrives: the frame's, the first. */
export const SERVICES_OPEN_AT_START = 0;
