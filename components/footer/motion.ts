/**
 * ─── Footer · motion ───
 *
 * On the site's one rhythm (ui/rhythm.ts, AGENTS.md Motion Rhythm): an
 * arrival settles, an answer to the hand starts at once (the links' and the
 * arrow's are the stylesheet's).
 */

import { LINE_ENTRANCE } from "@/components/ui/motion";
import { STAGGER } from "@/components/ui/rhythm";

/**
 * ONE ENTRANCE, A BLOCK AT A TIME, as each comes onto the screen: its lines
 * rise into their masks, in reading order; blocks that come in together go
 * across and then down, by where they stand.
 */
export const FOOTER_ENTRANCE = {
  line: LINE_ENTRANCE,
  /** Between a block's own lines, small chrome as the header's eleven. */
  stagger: STAGGER.glance,
  /** Between blocks arriving together. */
  block: STAGGER.read,
} as const;

/** Reduced motion (`respectReducedMotion`): no travel, a short fade. */
export const FOOTER_REDUCED = { fadeSeconds: 0.2 } as const;
