import type { ReactNode } from "react";

import { CONTACT } from "@/components/site/content";
import Brackets, { bracketed } from "@/components/ui/Brackets";
import FrameBreak from "@/components/ui/FrameBreak";
import RevealLine from "@/components/ui/RevealLine";

import { SERVICES_CONTACT } from "./content";

/**
 * ─── ServicePanel ───
 *
 * What a service is, under its name once opened, on the page's middle: its
 * seal, carved with its sigil (ServiceSeal), its paragraph under it in the
 * copy's voice, its line breaks held at every width (data-measure: its
 * measure in its own ems, the desktop's and the phone's), and the way to
 * get in touch at the right margin — the hero's contact, its break and all
 * (ui/FrameBreak, a small word cut once through its centre, again and again
 * while the hand stays); on a phone under the paragraph, in the middle too
 * (services.css).
 *
 * Its height is opened and shut by servicesMotion; shut, the stylesheet
 * hides it from the screen and from a reader. Its parts wait in their
 * pre-entrance states until it opens (the seal down and soft, the
 * paragraph unseen until split into its lines, the contact under its
 * mask).
 *
 * A component without state.
 */
export interface ServicePanelProps {
  id: string;
  /** The name's button, which labels it. */
  labelledBy: string;
  about: string;
  /** Its number in the list (content.ts serviceNumber). */
  number: string;
  /** The carved seal (ServiceSeal, made on the server). */
  seal: ReactNode;
  respectReducedMotion?: boolean;
}

export default function ServicePanel({ id, labelledBy, about, number, seal, respectReducedMotion = false }: ServicePanelProps) {
  return (
    <div id={id} role="region" aria-labelledby={labelledBy} data-services-panel>
      <div data-services-panel-inner>
        {seal}
        <p data-services-copy data-measure data-reveal-lines="">
          {about}
        </p>
        {/* Its number at the left margin, on the paragraph's last baseline
            (a desktop's: a phone has none). The name says which it is. */}
        <span data-services-number aria-hidden="true">
          {number}
        </span>
        <a href={CONTACT.href} data-services-contact>
          <RevealLine>
            <Brackets>{SERVICES_CONTACT.label}</Brackets>
            <span className="sr-only"> {CONTACT.note}</span>
          </RevealLine>
          <FrameBreak word={bracketed(SERVICES_CONTACT.label)} respectReducedMotion={respectReducedMotion} />
        </a>
      </div>
    </div>
  );
}
