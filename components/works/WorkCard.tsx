import SiteLink from "@/components/ui/SiteLink";

import { slotSizes, type Work } from "./content";
import { workHref } from "./href";
import { placeholderStyle } from "./placeholder";
import WorkSoonNote from "./WorkSoonNote";
import WorkSoonPress from "./WorkSoonPress";

/**
 * ─── WorkCard ───
 *
 * One work: its picture in its frame (in black and white, whatever its own
 * colours), and under it its name with its number at the right ("P001"),
 * and its scope, a service a line, under it on its left edge; the whole of it a
 * link to the work's page.
 *
 * ITS PLACE IS ITS SLOT (content.ts slotOf, works.css THE PLACES): which
 * columns it takes, its picture's shape, how far it begins from the card
 * before it, and its depth; on a phone every place is one, the four columns.
 *
 * IT FLOATS AT ITS DEPTH AND COMES UP TO THE PAGE (works.css, THE FLOAT and
 * THE RISE): the card is the timeline and stands still in the grid; the link
 * inside it — picture and words together — is moved by the scroll on the
 * compositor, faster or slower than the page as a nearer or further thing
 * is, and from the screen's foot leaning toward the eye until it lies flat.
 *
 * THE FRAME IS WHAT THE HAND MOVES (ui/current): the current's canvas is
 * laid in the link, over the picture, while the hand is there. Without a
 * picture the frame is the frame's empty card, and the current draws out a
 * faint grain in its ground.
 *
 * THE SITE'S LINK, A PAGE TURNED WITHOUT A RELOAD (ui/SiteLink, 2026-12-18,
 * the user: the works' pages "just like a one web app"): the night drawn
 * over the home page, the work's page put in under it and its own entrance
 * played as the night lifts. Still a plain <a href> in the static HTML (a
 * crawler, a new tab, no scripting follow it as a link); its page's payload
 * asked for as the hand comes onto the card.
 *
 * A WORK STILL TO COME HAS NO PAGE YET (content.ts `soon`, 2026-12-18): the
 * same card, but not a link — one press over it (WorkSoonPress) stamps
 * "COMING SOON" over its picture (WorkSoonNote) and goes nowhere.
 *
 * NO HOVER STYLE (the user, 2026-11-06): the current is the card's answer to
 * the hand.
 *
 * Server component: markup and data- hooks only (its link the site's
 * client one).
 */
export interface WorkCardProps {
  work: Work;
  /** Its place in the composition, 1 to WORKS_SLOTS (content.ts slotOf). */
  slot: number;
  /** Its number, "P001" for the first (content.ts workNumber). */
  number: string;
}

export default function WorkCard({ work, slot, number }: WorkCardProps) {
  const { cover, soon } = work;
  /* A work still to come is named by its press (WorkSoonPress). */
  const titleId = soon ? `work-${work.slug}-title` : undefined;
  const soonId = `work-${work.slug}-soon`;
  const body = (
    <>
      <div data-work-media>
        {cover ? (
          /* A static export has no image server: every width was made at
             the build (npm run work-images), and the browser takes the
             least that covers this place at the screen's density
             (content.ts slotSizes: Dry Joint's card at 1920, 611 px, its
             640 file). The box is reserved by the frame; until the
             picture is drawn it holds the picture's own soft copy
             (works.css). */
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            data-work-image
            src={cover.src}
            srcSet={cover.srcSet}
            sizes={cover.srcSet ? slotSizes(slot, cover) : undefined}
            alt={cover.alt}
            width={cover.width}
            height={cover.height}
            loading="lazy"
            decoding="async"
            style={placeholderStyle(cover)}
          />
        ) : null}
        {soon ? <WorkSoonNote id={soonId} /> : null}
      </div>
      <div data-work-caption>
        <h3 data-work-title id={titleId}>
          {work.title}
        </h3>
        {/* An index for the eye: a reader hears the name and the scope. */}
        <span data-work-number aria-hidden="true">
          {number}
        </span>
        <ul data-work-scope>
          {work.scope.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>
    </>
  );
  return (
    <article data-work data-work-slot={slot}>
      {soon ? (
        /* No page yet: the card is the same box, floating and rising as the
           others (float.ts and works.css read data-work-link), its press
           over it (WorkSoonPress). Not a link, so no heading or list is
           folded into a button's name. */
        <div data-work-link data-work-soon>
          {body}
          <WorkSoonPress labelledBy={`${titleId} ${soonId}`} />
        </div>
      ) : (
        <SiteLink href={workHref(work)} data-work-link>
          {body}
        </SiteLink>
      )}
    </article>
  );
}
