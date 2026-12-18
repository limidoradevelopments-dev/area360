/**
 * ─── The bloom · which whole frame the scroll asks for ───
 *
 * THE SCROLL PICKS THE FRAME, THE CLOCK PLAYS IT THERE (2026-12-18, the
 * user, of the soft blend still seen inside the petals while scrolling
 * slowly: "categorize these two mini frame, and when I scroll, it plays
 * until this soft blend disappear. It shows a complete frame … even someone
 * is scrolling too slow, he needs to scroll until see a next mini frame").
 *
 * WHY: the footage has twelve frames. Between two of them the scene can
 * only make the picture up — the flow carries each frame toward the other
 * and one outline moves between theirs (shaders/bloom.ts) — but inside the
 * petals what changes from one frame to the next is the footage itself (a
 * petal turning into the light, unfolding: measured, ~17 levels that no
 * flow takes away), so a made-up picture is a blend there. Scrubbed, a slow
 * scroll could stop anywhere and hold a blend for as long as it liked. The
 * sequences that never show one either have frames enough that each is
 * whole (Apple's run 60–160, drawn whole, the playhead snapped to a frame:
 * GSAP's `snap: "frame"`) or, sparse as this one, are PLAYED, not scrubbed:
 * the scroll triggers, the clock runs the in-between and lands on a frame —
 * as this site already plays the moth's gears, the steps and the closing
 * call's landing. So a blend is only ever seen moving, for about half a
 * second, and at rest the flower is always one of the footage's own frames.
 *
 * THE RULE, by the scroll's own frame (pace.ts frameAt: 0 to the last,
 * fractional) and the way it went last:
 *   going on    the frame shown is the next whole one as soon as the scroll
 *               is `lead` of a frame past the last: it answers at once, and
 *               stands a little ahead of the scroll, as a hand's answer does
 *   going back  the same, the other way
 *   turning     only once the scroll has come back `turn` past where the
 *               frame was asked for: a scroll that settles a pixel back, or
 *               trembles on the line, never plays a frame and then unplays it
 * A flick past several frames asks for the furthest at once; the clock plays
 * through them all (motion.ts BLOOM_PLAY).
 */

export interface Goal {
  /** The whole frame asked for. */
  frame: number;
  /** The way the scroll went last: 1 on, -1 back. */
  way: 1 | -1;
}

export interface GoalRule {
  /** How far past a frame (a share of a frame's scroll) the next is asked
   *  for. */
  readonly lead: number;
  /** How far back the scroll must come to turn. */
  readonly turn: number;
}

/** The whole frame nearest where the scroll stands, as a first frame (a
 *  page opened part-way, the stage seen again). */
export function seat(goal: Goal, at: number, last: number): Goal {
  goal.frame = Math.min(last, Math.max(0, Math.round(at)));
  goal.way = 1;
  return goal;
}

/** The whole frame for the scroll's frame `at`, from the one asked for so
 *  far (`goal`, updated). Going on, `frame` holds while `at` lies in
 *  [frame − 1 + lead − turn, frame + lead]; going back, in
 *  [frame − lead, frame + 1 − lead + turn]. Past either end, the frame that
 *  holds it there, going that way. */
export function ask(goal: Goal, at: number, last: number, rule: GoalRule): Goal {
  const { lead, turn } = rule;
  const on = goal.way > 0;
  const top = on ? goal.frame + lead : goal.frame + 1 - lead + turn;
  const foot = on ? goal.frame - 1 + lead - turn : goal.frame - lead;
  if (at > top) {
    goal.way = 1;
    goal.frame = Math.ceil(at - lead);
  } else if (at < foot) {
    goal.way = -1;
    goal.frame = Math.floor(at + lead);
  }
  goal.frame = Math.min(last, Math.max(0, goal.frame));
  return goal;
}
