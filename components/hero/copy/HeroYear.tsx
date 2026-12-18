import RevealLine from "@/components/ui/RevealLine";

import { HERO_YEAR } from "../content";

/**
 * ─── HeroYear ───
 *
 * The copyright at the frame's foot, on the foot's baseline with the dock.
 *
 * Server component: markup and data- hooks only.
 */
export default function HeroYear() {
  return (
    <p data-hero-year>
      <RevealLine>{HERO_YEAR}</RevealLine>
    </p>
  );
}
