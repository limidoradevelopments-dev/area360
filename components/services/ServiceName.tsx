import FrameBreak from "@/components/ui/FrameBreak";
import RevealLine from "@/components/ui/RevealLine";

/**
 * ─── ServiceName ───
 *
 * A service's name, billed across the page in the marquee's voice (the
 * user's frame, 2026-11-29), and the press that opens what it is: an h3
 * holding a button the whole row wide (its air above and below the name
 * is the press area), the name in the middle of it.
 *
 * THE HAND ON THE ROW BREAKS THE NAME'S FRAME ONCE (ui/FrameBreak, `repeat`
 * off: the contact's break, a single burst a hover — the user: "only doing
 * the frame breaking thing at its first hover"; a large word, so in three
 * strata).
 *
 * A component without state: ServicesSection says whether it is open.
 */
export interface ServiceNameProps {
  name: string;
  /** Its button's id: the panel is labelled by it. */
  id: string;
  /** The panel it opens. */
  controls: string;
  open: boolean;
  onPress: () => void;
  respectReducedMotion?: boolean;
}

export default function ServiceName({ name, id, controls, open, onPress, respectReducedMotion = false }: ServiceNameProps) {
  return (
    <h3 data-services-name>
      <button type="button" id={id} data-services-toggle aria-expanded={open} aria-controls={controls} onClick={onPress}>
        <span data-services-word>
          <RevealLine>{name}</RevealLine>
          <FrameBreak word={name} size="large" repeat={false} trigger="[data-services-toggle]" respectReducedMotion={respectReducedMotion} />
        </span>
      </button>
    </h3>
  );
}
