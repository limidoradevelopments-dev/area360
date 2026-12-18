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

/** The section's tag, its heading (ui/EyeTag, bare): the frame's. */
export const SERVICES_TAG = { word: "What I offer" } as const;

/** The call to act under each paragraph: the hero's contact, in its words
 *  (the frame's "GET IN TOUCH"; capitals are the stylesheet's). */
export const SERVICES_CONTACT = {
  label: "Get in touch",
} as const;

export const SERVICES: readonly Service[] = [
  {
    slug: "web-design",
    name: "Web Design",
    about:
      "I design websites that balance visual expression with purpose. Through thoughtful typography, composition and interaction, I create digital experiences that are not just seen, but felt.",
    sigil: "/services/01-web-design.svg",
  },
  {
    slug: "web-development",
    name: "Web Development",
    about:
      "I bring ambitious designs to life through thoughtful engineering. Building responsive, high-performing websites with refined interactions, attention to detail and a strong technical foundation.",
    sigil: "/services/02-web-development.svg",
  },
  {
    slug: "ui-ux-design",
    name: "UI/UX Design",
    about:
      "I turn complex problems into simple, intuitive digital experiences. By understanding people, their needs and behaviours, I design interfaces that feel natural and make every interaction meaningful.",
    sigil: "/services/03-ui-ux-design.svg",
  },
  {
    slug: "brand-identity",
    name: "Brand Identity",
    about:
      "I create visual identities that reflect what a brand stands for. From typography to visual systems, every element is designed with intention to build recognition, distinction and lasting character.",
    sigil: "/services/04-brand-identity.svg",
  },
  {
    slug: "creative-direction",
    name: "Creative Direction",
    about:
      "I translate ambitious ideas into a clear creative vision. Connecting strategy, visual language and artistic expression to create experiences with a distinctive and cohesive identity.",
    sigil: "/services/05-creative-direction.svg",
  },
];

/** A service's number, by its place in the list, as the frame writes it
 *  ("S. 001"): beside its paragraph on a desktop (ServicePanel). */
export function serviceNumber(index: number): string {
  return `S. ${String(index + 1).padStart(3, "0")}`;
}

/** The service open when the page arrives: the frame's, the first. */
export const SERVICES_OPEN_AT_START = 0;
