import type { Work, WorkMedia, WorkMediaLay } from "@/components/works/content";
import { placeholderStyle } from "@/components/works/placeholder";

import { WORK_EMPTY } from "./content";

/**
 * How wide the column draws a picture, for the browser to choose a file by
 * (the img's `sizes`). MIRRORS work-detail.css: the pictures on columns
 * 6–12 (~56% of the window from 768 to 2560), a matted screen inside its
 * mat (7% of the column each side); on a phone the whole width less the
 * margins. A lazy one says `auto` first (Chrome then takes its laid
 * width); the first, asked for at once, cannot.
 */
const PICTURE_SIZES: Readonly<Record<WorkMediaLay, string>> = {
  bleed: "(max-width: 767.98px) calc(100vw - 32px), 57vw",
  matted: "(max-width: 767.98px) calc(86vw - 28px), 49vw",
};

/**
 * ─── WorkPictures ───
 *
 * The work's pictures down the page, a step apart (the user's frame,
 * 2026-11-11): on a wide screen the right seven columns, scrolling past
 * the held panel; on a phone the whole width, under it. Each is laid as
 * its entry says (works/content.ts WorkMedia): a photograph to the
 * column's edges, or a screen on a mat. In their own colours (2026-12-15,
 * the user: only the home page's cards are black and white). Each floats
 * up as it comes into view. Each is behind
 * its own GLASS (data-wp-glass, the picture's box): where a hand can
 * hover, the hand moves the water it lies under, as it does a card's
 * (ui/current, woken by WorkDetailSection).
 *
 * Without pictures: the cover alone; without a cover, the works' empty
 * grey, said to be still to come.
 *
 * Server component: markup and data- hooks only.
 */
export interface WorkPicturesProps {
  work: Work;
}

export default function WorkPictures({ work }: WorkPicturesProps) {
  const media: readonly WorkMedia[] = work.media?.length ? work.media : work.cover ? [{ image: work.cover }] : [];
  return (
    <div data-wp-media>
      {media.length ? (
        media.map(({ image, lay = "bleed" }, k) => (
          <figure key={`${image.src}-${k}`} data-wp-figure={lay} data-reveal-card>
            {/* Every width made at the build (npm run work-images): the
                browser takes the least that fills the column at the
                screen's density. The box is reserved by the picture's own
                size and holds its soft copy until it is drawn
                (work-detail.css). The first is the page's first screen:
                asked for at once, first of all. */}
            <span data-wp-glass>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image.src}
                srcSet={image.srcSet}
                sizes={image.srcSet ? (k === 0 ? "" : "auto, ") + PICTURE_SIZES[lay] : undefined}
                alt={image.alt}
                width={image.width}
                height={image.height}
                loading={k === 0 ? "eager" : "lazy"}
                fetchPriority={k === 0 ? "high" : undefined}
                decoding="async"
                style={placeholderStyle(image)}
                data-wp-image
              />
            </span>
          </figure>
        ))
      ) : (
        <figure data-wp-figure="empty" role="img" aria-label={WORK_EMPTY} data-reveal-card />
      )}
    </div>
  );
}
