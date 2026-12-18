import BookCall from "./BookCall";
import CtaSection, { type CtaSectionProps } from "./CtaSection";
import CtaTitle from "./CtaTitle";
import { CTA_HEADING_ID, CTA_TITLE } from "./content";

/**
 * ─── Cta ───
 *
 * The page's close as the page composes it: its words and its call made on
 * the server and handed to the client section that moves them (CtaSection),
 * with the footer, its children, over the same picture.
 *
 * Server component.
 */
export type CtaProps = Omit<CtaSectionProps, "call">;

export default function Cta(props: CtaProps) {
  return (
    <CtaSection
      {...props}
      call={
        <>
          <CtaTitle id={CTA_HEADING_ID} lines={CTA_TITLE} />
          <BookCall respectReducedMotion={props.respectReducedMotion} />
        </>
      }
    />
  );
}
