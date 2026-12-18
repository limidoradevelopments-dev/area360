import { WORK_SOON } from "./content";

/**
 * ─── WorkSoonNote ───
 *
 * What a work still to come shows over its picture when it is pressed
 * (content.ts `soon`; 2026-12-18, the user: "a simple message top on the
 * image, coming soon"): "COMING SOON" stamped on THE SECTION'S OWN STAMP —
 * the strip the "WORKS" tag is cut from (ui/EyeTag's markup and eye-tag.css,
 * bare, the works' strip height), in the whole white over a picture — on a
 * veil of the night over the picture, so it reads as the card paused, not a
 * label pasted on it.
 *
 * It waits unseen (works.css, A WORK STILL TO COME) and is played by the
 * card's press (WorkSoonPress). Its words are said by the press itself, by
 * `id`: the stamp is for the eye.
 *
 * Server component: markup and data- hooks only.
 */
export interface WorkSoonNoteProps {
  /** The words' id, for the press's name. */
  id: string;
}

export default function WorkSoonNote({ id }: WorkSoonNoteProps) {
  return (
    <>
      <span data-work-soon-note="" aria-hidden="true">
        <span data-work-soon-veil />
        {/* Not "ready": its letters' cut is asked for only once it is shown
            (works.css), never while the hero loads. */}
        <span data-work-soon-stamp data-eye-tag data-eye-tag-bare>
          <span data-eye-tag-word>
            <span data-eye-tag-strip />
            {Array.from(WORK_SOON, (letter, k) => (
              <span key={k} data-eye-tag-letter data-eye-tag-space={letter === " " ? "" : undefined}>
                {letter}
              </span>
            ))}
          </span>
        </span>
      </span>
      {/* Hidden, and still read as the press's name (aria-labelledby takes
          a hidden element's words). */}
      <span id={id} hidden>
        {WORK_SOON}
      </span>
    </>
  );
}
