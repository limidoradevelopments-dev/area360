import WorkCard from "./WorkCard";
import WorksCount from "./WorksCount";
import WorksSection, { type WorksSectionProps } from "./WorksSection";
import WorksTitle from "./WorksTitle";
import { slotOf, workNumber, WORKS, WORKS_HEADING, WORKS_HEADING_ID, WORKS_TAG } from "./content";

/**
 * ─── Works ───
 *
 * The section as the page composes it (as the services' and the closing
 * call's): its title, its count and its cards made on the server — each
 * work's picture with every width it was made at and its soft copy (npm run
 * work-images) — handed to the client section that plays the head's
 * entrance, the cards' follow and the current over them.
 *
 * ON THE SERVER, NOT IN THE PAGE'S SCRIPT (2026-12-15): rendered by the
 * client section, every work — its page's words, its pictures — rode in the
 * home page's first load, which the scene's compile waits behind (AGENTS.md,
 * Loading); now only their markup does.
 *
 * Server component.
 */
export type WorksProps = Omit<WorksSectionProps, "title" | "headingId" | "tag" | "count" | "cards">;

export default function Works(props: WorksProps) {
  return (
    <WorksSection
      {...props}
      title={<WorksTitle id={WORKS_HEADING_ID} lines={WORKS_HEADING} />}
      headingId={WORKS_HEADING_ID}
      tag={WORKS_TAG.word}
      count={<WorksCount count={WORKS.length} />}
      cards={WORKS.map((work, index) => (
        <WorkCard key={work.slug} work={work} slot={slotOf(index)} number={workNumber(index)} />
      ))}
    />
  );
}
