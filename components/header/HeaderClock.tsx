import ClockFace from "@/components/ui/ClockFace";
import RevealLine from "@/components/ui/RevealLine";

import { HEADER_CLOCK } from "./content";

/**
 * ─── HeaderClock ───
 *
 * The time in Sri Lanka, ticking (ui/ClockFace), and its zone beside it.
 *
 * Server component: markup and data- hooks only.
 */
export default function HeaderClock() {
  return (
    <p data-header-clock>
      <span className="sr-only">{HEADER_CLOCK.label} </span>
      <RevealLine>
        <ClockFace timeZone={HEADER_CLOCK.timeZone} within="[data-header-clock]" />{" "}
      </RevealLine>
      <RevealLine>{HEADER_CLOCK.zone}</RevealLine>
    </p>
  );
}
