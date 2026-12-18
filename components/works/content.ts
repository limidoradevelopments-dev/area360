/**
 * ─── Works · content ───
 *
 * The works (the user's 1920 frame, 2026-11-06): a title over the cards,
 * each a work's picture, its name and its scope, linking to the work's own
 * page (app/works/[slug]: one template for every work).
 *
 * NO PICTURES YET (the user: "you don't have to add images, just build the
 * layout"): a work without a `cover` shows the frame's empty card. Give it
 * one and the card draws it, floating at its depth and under the current.
 *
 * TO ADD A WORK: add it to WORKS, in the order the page should show it.
 * Its place in the composition is its place in the list (WORKS_SLOTS: five
 * places, repeating — each its columns, its picture's shape and its depth;
 * on a phone every place is the same: works.css, THE PLACES), and its page is
 * made at the build from its `slug`.
 *
 * ITS PICTURES: put each in assets/sources/works/<slug>/, named for what it
 * shows (the work first: "dry-joint-website-home-page.png" — the name a
 * search reads), run `npm run work-images`, and name it here by that name
 * (`workImage`). Never a file in public/media/works by hand: the script
 * makes every width of it there (scripts/work-images.mjs).
 */

import PICTURES from "./pictures.json";

/** A picture of a work, as the browser will lay it out before it loads:
 *  its own pixel size (the box is reserved, nothing jumps), every width it
 *  was made at, a soft copy for its box while it comes, and its words for
 *  a reader who cannot see it. */
export interface WorkImage {
  /** Its widest file, from /public. */
  readonly src: string;
  /** Every width it was made at, as a srcset ("… 640w, … 960w"): the
   *  browser takes the least that fills its box at the screen's density. */
  readonly srcSet?: string;
  readonly width: number;
  readonly height: number;
  readonly alt: string;
  /** A ~32 px copy of it, blurred, as a data URI: its box's ground until
   *  the picture is drawn. */
  readonly placeholder?: string;
}

/** What `npm run work-images` made of a picture (pictures.json). */
interface MadePicture {
  readonly width: number;
  readonly height: number;
  readonly widths: readonly number[];
  readonly version: string;
  readonly placeholder: string;
}

/**
 * A work's picture by its source's name, "<slug>/<name>"
 * (assets/sources/works/<slug>/<name>.png), as the script made it: every
 * width, each URL carrying its version (served immutable: public/_headers).
 * A name the script has not made fails the build, never a broken picture.
 */
export function workImage(name: string, alt: string): WorkImage {
  const made = (PICTURES as Readonly<Record<string, MadePicture>>)[name];
  if (!made) throw new Error(`works: no picture "${name}". Put its source in assets/sources/works/ and run npm run work-images.`);
  const url = (width: number) => `/media/works/${name}-${width}.webp?v=${made.version}`;
  return {
    src: url(made.widths[made.widths.length - 1]),
    srcSet: made.widths.map((width) => `${url(width)} ${width}w`).join(", "),
    width: made.width,
    height: made.height,
    alt,
    placeholder: made.placeholder,
  };
}

export interface Work {
  /** Its page's address, /works/<slug>: lower case, words joined by "-",
   *  and never the same as another work's. */
  readonly slug: string;
  /** Its name, over its card and as its page's title. */
  readonly title: string;
  /** What was done, A LINE EACH (2026-12-15, the user), under its name:
   *  the card lists them one under another on its left edge (WorkCard; works.css,
   *  the caption). */
  readonly scope: readonly string[];
  /** The card's picture. None: the frame's empty card. */
  readonly cover?: WorkImage;
  /**
   * NO PAGE YET (2026-12-18, the user: a quick version deployed first, the
   * pages written later). Its card stands in the composition like any other
   * but leads nowhere: pressed, "Coming soon" is stamped over its picture
   * (WorkSoon). No page is made for it, and no work's "Next Project" points
   * to it. Take it away, with an `about` and its `media`, to give the work
   * its page.
   */
  readonly soon?: boolean;

  /* ── Its page (app/works/[slug], components/work-detail) ── */
  /** What it is, in a paragraph: under "About". */
  readonly about?: string;
  /** What was done, a line each: under "Services". */
  readonly services?: readonly string[];
  /** What came of it: under "Result". */
  readonly result?: string;
  /** Its page's pictures, in order, down the page. None: the cover alone,
   *  or the frame's empty picture. */
  readonly media?: readonly WorkMedia[];
}

/**
 * One of a work's page's pictures, and how it is laid:
 *
 *   "bleed"   a photograph, to the column's edges (the page's default);
 *   "matted"  a screen — a page of the work as it was seen — laid on a
 *             mat a shade off the black, a margin round it, as a print is
 *             mounted (the user's frame, 2026-11-11).
 */
export type WorkMediaLay = "bleed" | "matted";

export interface WorkMedia {
  readonly image: WorkImage;
  readonly lay?: WorkMediaLay;
}

/** A line of the title: a string, or a line a narrower screen says in two
 *  — its parts on one line from 1280 up, one under the other below
 *  (WorksTitle, works.css). */
export type WorksHeadingLine = string | readonly string[];

/** The section's title, on the page's axis, line by line (2026-12-19, the
 *  user: "A study of what we see / and what we feel."; earlier that day
 *  "Different ideas, / given form.", before it "A collection of things /
 *  once imagined." and the frame's "Settling is Easy / the work here isn't
 *  built for that"). THE FIRST LINE BREAKS IN TWO UNDER 1280: at the
 *  print's floor "A study of what we see" all but fills columns 7–11 at
 *  768 and would reach the count at the right margin on that line
 *  (WorksCount), so a tablet and a phone say the title in three lines —
 *  "A study of / what we see / and what we feel.", the two "what"s one
 *  under the other — and it keeps the page's axis. */
/** The title's id: the section is labelled by it. */
export const WORKS_HEADING_ID = "works-heading";

export const WORKS_HEADING: readonly WorksHeadingLine[] = [["A study of", "what we see"], "and what we feel."];

/** The tag at the left margin beside the title (ui/EyeTag, bare: no lead):
 *  the section's name cut out of one filled strip (2026-12-19, the user:
 *  "Selected work"; it was "Works", the 2026-11-28 frame's, and before that
 *  "Every work has a meaning & communicates with" over F E E L I N G S). */
export const WORKS_TAG = {
  word: "Selected work",
} as const;

/** A work's number on its card, its index in the composition's order: "P001"
 *  for the first (2026-12-15, the user's sketch: the project's indicator at
 *  the card's right, on its name's line). Three figures, as the services'
 *  "S. 001". */
export function workNumber(index: number): string {
  return `P${String(index + 1).padStart(3, "0")}`;
}

/** The works' count at the head's right margin (WorksCount): two figures
 *  in brackets, as the frame sets it ("(06)"), and how a reader hears it. */
export function worksCount(count: number): { shown: string; said: string } {
  return { shown: `(${String(count).padStart(2, "0")})`, said: `${count} ${count === 1 ? "work" : "works"}` };
}

/** Kavi Klavis's cover, on its card and at the head of its page. */
const KAVI_KLAVIS_COVER = workImage("kavi-klavis/kavi-klavis-stone-in-a-misty-lake", "A stone in a misty lake with two tied chamomiles");

/** Detro Signal's cover, on its card and at the head of its page. */
const DETRO_SIGNAL_COVER = workImage("detro-signal/detro-signal-wordmark-crt-monitor", "The detro wordmark on the glass of an old CRT monitor, over Trace 01, inventory lookup: 201 ms database wait");

/** The works, in the composition's order. The frames' names; the others
 *  were "Kavi Klavis" again there, named here so each has its own page.
 *  Dry Joint (2026-12-15) took the second place, beside Kavi Klavis in the
 *  section's first row, and "Project 3" went: so the finished works lead
 *  and those to come follow, each still at its own number. Detro Signal
 *  (2026-12-18) took the third, where its name already stood. */
export const WORKS: readonly Work[] = [
  {
    slug: "kavi-klavis", title: "Kavi Klavis", scope: ["Art Direction", "Brand Identity", "Web Design & Development"],
    /* From its 2822-wide PNG (assets/sources/works/kavi-klavis/): its card
       at 1920 (drawn ~900 px wide, covering a 5:7 box) now takes its 960
       file (21 KB), a phone's 640 or 960, where every screen took one 2000
       wide — decoding 2000 × 1413 as the works came up over the moth held
       frames (AGENTS.md, THE WORKS). */
    cover: KAVI_KLAVIS_COVER,
    /* The frame's words (2026-11-11), its repeated sentence as drawn. */
    about:
      "From the first concept to the final interaction, I bring together design and technology to transform a brand’s quietest strengths into its most unforgettable qualities. From the first concept to the final interaction, I bring together design and technology to",
    services: ["Web Design", "Web Development"],
    result: "From the first concept to the final interaction,",
    /* Screens of this site as it stands, taken at 1920 × 1080 (headless
       Chrome, 2026-11-11), between its photographs. */
    media: [
      { image: KAVI_KLAVIS_COVER },
      {
        lay: "matted",
        image: workImage("kavi-klavis/kavi-klavis-website-promise-section", "The site’s promise: its words gathered into the shape of a moth"),
      },
      {
        image: workImage("kavi-klavis/kavi-klavis-misty-lake-shores", "The misty lake between its two dark shores, the stone in the still water"),
      },
      {
        lay: "matted",
        image: workImage("kavi-klavis/kavi-klavis-website-home-page", "The site’s first screen: the lake, the stone and the headline over them"),
      },
    ],
  },
  {
    /* DRY JOINT (2026-12-15, the user's eight pictures): an independent
       material studio's identity and site — stone and translucent resin,
       and a wordmark whose J and O are joined as two stones are, with no
       mortar. ITS WORDS ARE DRAWN FROM THE STUDIO'S OWN (the copy on its
       screens): the user's to change. */
    slug: "dry-joint", title: "Dry Joint", scope: ["Brand Identity", "Web Design & Development"],
    /* Its still life of two stones meeting in a stepped joint: the
       studio's own picture of its name. 1122 wide, enough for any card
       (the widest, the third's at 2560, draws ~1050). */
    cover: workImage("dry-joint/dry-joint-stone-joint-still-life", "Two pale stone blocks meeting in a stepped dry joint under a raking light"),
    about:
      "Dry Joint is an independent material studio building sculptural sets for shop windows, exhibitions and the camera. A dry joint holds without mortar, by the fit of its stones alone: the identity is drawn from that — a wordmark whose letters lock together, stone set against translucent resin — and the site is built to be read twice, as a window is: once from across the street, again up close.",
    services: ["Art Direction", "Brand Identity", "Web Design"],
    result: "A wordmark, a material palette and a site for desktop and phone, carried by one idea: the joint.",
    /* As the work is told: the identity, the site on a desktop page by
       page, then on a phone, then its 404. Every one a finished board on
       its own ground, so each bleeds to the column (a mat round a board
       would frame a frame). Not the cover: 1122 wide, it would be drawn up
       to twice its pixels in the pictures' column on a 2x screen. */
    media: [
      {
        image: workImage("dry-joint/dry-joint-wordmark-stone-and-resin", "The Dry Joint wordmark over a split stone and a sheet of yellow resin, with its cap height and baseline guides"),
      },
      {
        image: workImage("dry-joint/dry-joint-website-home-page", "The Dry Joint website’s home page: the wordmark across its foot and a study of stone and resin between its two words"),
      },
      {
        image: workImage("dry-joint/dry-joint-website-studio-page", "The Dry Joint website’s studio page: the wordmark over a hand setting resin into stone, and the studio’s introduction"),
      },
      {
        image: workImage("dry-joint/dry-joint-website-commissions-page", "The Dry Joint website’s commissions page: a stone bench joined by a ribbon of yellow resin in a gallery window"),
      },
      {
        image: workImage("dry-joint/dry-joint-mobile-website-screens", "Three screens of the Dry Joint website on a phone: the home page, the studio and the menu"),
      },
      {
        image: workImage("dry-joint/dry-joint-mobile-website-phone-mockup", "The Dry Joint website on a phone leaning against a grey wall"),
      },
      {
        image: workImage("dry-joint/dry-joint-404-page-screen-mockup", "The Dry Joint 404 page on a screen hung on a sunlit wall"),
      },
    ],
  },
  {
    /* DETRO SIGNAL (2026-12-18, the user's eight pictures, two of them the
       same board): a site that reads one slow request — a customer asking
       whether an item is in stock — from the gateway to the database and
       back, and draws its 248 ms as a form: a ribbon, narrow while the
       request is in flight, winding into a loop where it waits. ITS WORDS
       ARE DRAWN FROM ITS OWN SCREENS (the trace's numbers, its question,
       its steps): the user's to change. "Data Visualisation" in its scope is
       mine: the trace drawn six ways is the heart of the work. */
    slug: "detro-signal", title: "Detro Signal", scope: ["Art Direction", "Data Visualisation", "Web Design & Development"],
    /* Its wordmark on an old monitor's glass: the identity in the dark the
       page stands in. A 3:4 print, its third place's own shape, so the card
       crops nothing; 2172 wide, enough for the widest card. */
    cover: DETRO_SIGNAL_COVER,
    /* A figure and its unit never part at a line's end (a no-break space:
       at 1024 "201" ended one line and "ms" began the next). */
    about:
      "Detro Signal asks one question of a slow request: where does the time actually go? It follows a single inventory lookup from the gateway to the database and back, 248\u00A0ms end to end, and draws that time as a form rather than a chart — a ribbon that runs narrow while the request is in flight and winds into a loop where it waits. The loop is the answer: 201\u00A0ms, 81% of the request, spent waiting on the database.",
    services: ["Art Direction", "Data Visualisation", "Web Design"],
    result: "A wordmark, one trace drawn six ways and a site to read it by, carried by one idea: time has a shape.",
    /* As the work is told: the identity on its screen, the site's question,
       the ribbon's six moments, then the same 248 ms drawn three more ways
       (a vessel, a tube, a sheet of studies), and last the site in a room.
       The boards are finished on their own concrete ground and the two
       photographs are photographs, so each bleeds to the column. The cover
       leads, as Kavi Klavis's does: at 2172 it holds the column at 2x
       (~2190 px at 1920). */
    media: [
      { image: DETRO_SIGNAL_COVER },
      {
        image: workImage("detro-signal/detro-signal-website-home-page", "The Detro Signal website’s home page: “When a request slows down, where does the time actually go?” over a ribbon that winds into a loop at the inventory"),
      },
      {
        image: workImage("detro-signal/detro-signal-trace-animation-frames", "Six moments of the Detro Signal trace in motion, from the inventory lookup beginning to the stock count returning to the gateway"),
      },
      {
        image: workImage("detro-signal/detro-signal-request-trace-3d-diagram", "The inventory lookup drawn as a wireframe vessel, widening from the gateway and the catalog to the 201 ms database wait"),
      },
      {
        image: workImage("detro-signal/detro-signal-database-wait-timeline", "The inventory lookup as a tube along a 0 to 248 ms scale: the 201 ms database wait, 81% of the request"),
      },
      {
        image: workImage("detro-signal/detro-signal-latency-chart-studies", "Three Detro Signal chart studies: the path from the gateway to the inventory, a gauge at 201 of 248 ms and the query’s bar"),
      },
      {
        image: workImage("detro-signal/detro-signal-website-laptop-mockup", "The Detro Signal website on a laptop resting on a green velvet sofa"),
      },
    ],
  },
  {
    /* RAW SIGNALS and DEVIDY (2026-12-18, the user's covers, 1122 × 1402):
       on the page now, their own pages later (`soon`). Each cover 4:5,
       a little wider than its place's shape (the fourth's 5:7, the fifth's
       3:4), so the card takes ~5% off either side: both are centred. */
    slug: "raw-signals", title: "Raw Signals", scope: ["Art Direction", "Brand Identity"], soon: true,
    cover: workImage("raw-signals/raw-signals-glowing-line-ribbon", "A ribbon of fine glowing lines turning through itself in the dark"),
  },
  {
    slug: "devidy", title: "Devidy", scope: ["UI/UX Design", "Web Design"], soon: true,
    cover: workImage("devidy/devidy-silver-coin-cut-in-quarters", "A silver coin engraved with waves, cut into four quarters, one set apart"),
  },
];

/** What a work still to come says when it is pressed (WorkSoonNote), stamped
 *  in capitals over its picture. */
export const WORK_SOON = "Coming soon";

/** The works that have a page of their own (app/works/[slug]): every one
 *  but those still to come (`soon`). */
export const WORKS_WITH_PAGES: readonly Work[] = WORKS.filter((work) => !work.soon);

/**
 * THE COMPOSITION (2026-11-28, the user's 1920 frame, its grid overlay and
 * their phone frame): five places, repeating, each a card's columns, its
 * picture's shape and its depth. On a wide screen a zig-zag down the page,
 * each card beginning beside the one before it ends; on a phone one card
 * repeated, the four columns wide, whatever its place. The places are the
 * stylesheet's (works.css, THE PLACES); this is how many there are, so a
 * sixth work starts the pattern again.
 */
export const WORKS_SLOTS = 5;

/** A work's place, 1 to WORKS_SLOTS, by its place in the list. */
export function slotOf(index: number): number {
  return (index % WORKS_SLOTS) + 1;
}

/**
 * Each place's box (MIRRORS works.css THE PLACES): its share of the window's
 * width — columns 1–3 and 10–12 ~23.7% at 1920 (22.3% at 768), 9–12 and 1–4
 * ~31.8%, the third's five pitches ~40.7%, each taken a little over — and
 * its picture's shape, `--size-works-portrait` 5:7 or `--size-works-print`
 * 3:4. On a phone every place is the four columns (the window less its
 * margins) and a print.
 */
const SLOT_BOXES: Readonly<Record<number, { readonly vw: number; readonly aspect: number }>> = {
  1: { vw: 24, aspect: 5 / 7 },
  2: { vw: 32, aspect: 3 / 4 },
  3: { vw: 41, aspect: 3 / 4 },
  4: { vw: 24, aspect: 5 / 7 },
  5: { vw: 32, aspect: 3 / 4 },
};
const PHONE_ASPECT = 3 / 4;

/**
 * How wide a place DRAWS a picture, for the browser to choose its file by
 * before anything is laid out (the img's `sizes`). NOT THE BOX'S WIDTH: the
 * picture covers its box (object-fit), so one wider than the box's shape is
 * drawn as tall as the box and wider than it — Kavi Klavis's 1.41 cover in
 * the first place's 5:7 is drawn ~2× the card's width, and by the card's
 * width a 2x screen took a file half the pixels it shows. For the same
 * reason no `auto`: that is the box's laid width.
 */
export function slotSizes(slot: number, image: Pick<WorkImage, "width" | "height">): string {
  const over = (aspect: number) => Math.max(1, image.width / image.height / aspect);
  const box = SLOT_BOXES[slot];
  const phone = over(PHONE_ASPECT);
  const phoneWidth = phone > 1 ? `calc((100vw - 32px) * ${phone.toFixed(3)})` : "calc(100vw - 32px)";
  return `(max-width: 767.98px) ${phoneWidth}, ${Math.ceil(box.vw * over(box.aspect))}vw`;
}

/** A work by its page's address: only a work that has a page. */
export function workBySlug(slug: string): Work | undefined {
  return WORKS_WITH_PAGES.find((work) => work.slug === slug);
}

/** A work's page (href.ts). */
export { workHref } from "./href";

/** The work after this one in the page's order that has a page; the first
 *  after the last. A work still to come is passed over: its "Next Project"
 *  would lead to a 404. */
export function nextWork(work: Work): Work {
  const at = WORKS_WITH_PAGES.indexOf(work);
  return WORKS_WITH_PAGES[(at + 1) % WORKS_WITH_PAGES.length];
}
