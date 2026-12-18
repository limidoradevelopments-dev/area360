/**
 * ─── FAQ · motion ───
 *
 * An answer opened by the hand is an ANSWER (ui/rhythm.ts: it starts at
 * once) over the hand tier's longest note; shut, it goes faster on the wipe,
 * its words fading first (ui/unfold). The question's colour and the dot's
 * amber answer the hand on the link cue's pace (faq.css,
 * --duration-link-cue).
 */
export const FAQ_PANEL = {
  openSeconds: 0.63,
  closeSeconds: 0.5,
  fadeSeconds: 0.25,
} as const;
