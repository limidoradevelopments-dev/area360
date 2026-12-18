import { COPYRIGHT_YEAR, PERSON } from "@/components/site/content";

/**
 * ─── About · content ───
 *
 * The about page (app/about), from the user's 1920 frame (2026-12-17):
 * a first screen on the moth's surface — the moth at rest on the left, a
 * self-portrait and a few words on the right — then one long statement,
 * how the work is done, and the questions people ask.
 *
 * Every word here is the user's but the questions' answers: THEIRS TO
 * WRITE (the user: "use some placeholders … I will update those later").
 * Capitals are the stylesheet's.
 */

/** The page, as search engines and share cards show it. */
export const ABOUT_META = {
  title: `About ${PERSON.name}`,
  description: `${PERSON.name} (Kavi) is a designer and creative developer from Sri Lanka, working on identities and websites — one detail that could only belong to a client, built around.`,
} as const;

/** The first screen's h1, a line to a mask, broken where the frame breaks
 *  it (a phone lets it wrap in its columns). */
export const ABOUT_INTRO: readonly string[] = ["I’m Kavi, a designer and creative", "developer from Sri Lanka."];

/** Beside the intro, under it: what the work is. */
export const ABOUT_NOTES: readonly string[] = [
  "I work on identities and websites. I tend to keep a layout open beside the thing I’m building.",
  "A good surprise in code can send me back to the sketch.",
];

/** On the far column, about the moth: where it is, as the page lays it —
 *  to the left on a desktop, above on a phone (each shown in its band, so
 *  a reader hears the one that is true). */
export const ABOUT_MOTH_NOTE = {
  wide: "The moth on the left started as a sentence. Follow it down the page and you’ll see the letters come apart.",
  narrow: "The moth above started as a sentence. Follow it down the page and you’ll see the letters come apart.",
} as const;

/** The self-portrait: the closing call's own picture (public/cta), its
 *  caption at the screen's foot. */
export const ABOUT_PORTRAIT = {
  src: "/cta/portrait.webp",
  width: 1024,
  height: 1536,
  alt: `${PERSON.name}, a self-portrait: eyes closed behind three cosmos flowers.`,
  caption: "Self-portrait with flowers",
} as const;

/** The surface the moth rests on (public/about/hero-bg.jpeg). */
export const ABOUT_SURFACE = {
  src: "/about/hero-bg.jpeg",
  width: 1392,
  height: 704,
} as const;

export const ABOUT_YEAR = `© ${COPYRIGHT_YEAR}`;
export const ABOUT_SCROLL = "Scroll down";

/** The statement: one paragraph, its first line from the page's axis. */
export const ABOUT_STATEMENT = {
  /** For a reader: the section's name (not shown). */
  label: "How this place was made",
  text: "I built this place around a flower growing out of stone. Once I had that image, the rest of the page began to make sense. The type could sit in the mist, well back from the stone. The ripples could take their time. I kept pulling light out of the scene until the petals were the first thing I could see. I work much the same way on a client’s site. I look for one detail that could only belong to them, then build around it. If I can still picture it after I close the tab, it’s worth keeping.",
} as const;

export const ABOUT_WORK = {
  label: "How I work",
  paragraphs: [
    "For Dry Joint, I wanted the wordmark to explain the name. I tucked the J into the O so the two letters would fit together like pieces of timber.",
    "I take the same care with timing. I’ll scroll a page slowly, then race through it the way someone would on a lunch break. If a word disappears before I’ve had time to read it, I go back to the build.",
  ],
} as const;

export interface AboutQuestion {
  readonly question: string;
  /** PLACEHOLDER until the user writes it. */
  readonly answer: string;
}

/* The placeholder every answer stands in with: a line of the printer's own
 * dummy text, long enough to show how an answer opens. */
const PLACEHOLDER =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.";

const asked = (question: string): AboutQuestion => ({ question, answer: PLACEHOLDER });

/** The questions, in the frame's two sets of six. */
export const ABOUT_FAQ = {
  label: "Frequently asked questions",
  groups: [
    [
      asked("What kind of projects do you take on?"),
      asked("Do you build the sites you design?"),
      asked("Can you design a visual identity?"),
      asked("Where do you start with a new design?"),
      asked("Why is the moth made of letters?"),
      asked("How do you decide what should move?"),
    ],
    [
      asked("Can I come to you with a rough idea?"),
      asked("Can you work with an existing brand?"),
      asked("What should I bring to our first call?"),
      asked("How will I see the work in progress?"),
      asked("What do I receive at handoff?"),
      asked("How do we set the budget and timing?"),
    ],
  ] as readonly (readonly AboutQuestion[])[],
} as const;
