/**
 * ─── Portrait · motion ───
 *
 * Everything the portrait moves by, and why. On the site's one rhythm
 * (ui/rhythm.ts, AGENTS.md Motion Rhythm): the portrait is a PLACE, as the
 * hero's lake is — it is what lies beyond the process's flower (THE
 * PASSAGE), its waves are its breath.
 */

import { clamp01 } from "@/components/ui/easing";
import { TIDE } from "@/components/ui/rhythm";

/**
 * ITS CLOCK. The study's: a phase that runs `speed` × 1.6 a second (the
 * user's setting, 27%), so its longest wave turns in ~10 s — the site's
 * breath (ui/rhythm.ts BREATH) — and a petal takes ~19 s to fall the
 * picture's height.
 */
export const PORTRAIT_CLOCK = {
  speed: 0.27 * 1.6,
  /** Where it starts: the phase of the user's own frame, read off the
   *  petal falling past the shoulder in it (65% down the picture, its
   *  lane). So the first light shows the frame they chose. */
  start: 5.2,
  /** The most it draws, frames a second: its fastest thing, a petal, goes
   *  ~160 px a second at 1920 in a spread of ~60. On a 120 Hz screen every
   *  other frame. */
  fps: 60,
  /** A frame longer than this is a stall, not motion: not honoured, s. */
  longest: 0.08,
} as const;

/**
 * THE PASSAGE (2026-12-11, the user: first of a build that cut from the
 * process's flower to the one over the man's eye across a beat of black,
 * "not what I want … just go through this bud and appear the CTA, not the
 * black dead space … keep cinematic"; then of a build that opened the
 * flower onto this portrait already lit: "when I go inside to this bud
 * middle, it's dark … I'm going inside to dark. While this dark inside, I
 * enter to this my portrait"). THE CAMERA GOES INTO THE PROCESS'S FLOWER,
 * INTO ITS DARK HEART, AND COMES OUT INTO THE PORTRAIT: the closing call is
 * held under the flower's last screen (cta.css), the portrait dark under it
 * while the push carries the eye into the disc's own dark (process/bloom/
 * motion.ts DIVE), and as the last of the flower's light goes, this light
 * comes up out of the same dark.
 *
 * IT STANDS IN ITS PLACE; ITS EXPOSURE MOVES (2026-12-15, the user, of a
 * build that flew it in from a fifth of its size over 3.2 s: "the image
 * comes too long … don't make it zoom in, make it like my image is also with
 * some motion blur, then it appears … don't wait too much for the user to
 * see my picture"; and of a frame of it smeared mid-way, "I like … this
 * look, but don't make those colors that much contrast"). An editor's zoom
 * blur transition takes the incoming shot through a radial blur that dies
 * (Film Impact's Zoom Blur, Boris FX's Cross Zoom); here the flower's push
 * is that zoom, and the portrait is the shot it cuts to: AT ITS OWN SIZE
 * FROM ITS FIRST FRAME, the camera's momentum carried into it as a LONG
 * EXPOSURE that pulls in as the camera brakes: each point streaked along
 * its line through the screen's middle (the flower's heart, where the push
 * went), both ways about where it stands, as a film shutter open about the
 * frame's moment records it (shaders/portrait.ts) — so the face is where it
 * will stay from its first light, smeared by its own speed, and the smear
 * draws in to it. Its light gathers first round the face (optics.ts
 * PORTRAIT_FADE around): the eye finds the person, then the place fills
 * in.
 *
 * THE SCROLL TRIGGERS IT AND THE CLOCK PLAYS IT (the same day: scrubbed
 * over ~0.3 of a screen of scroll, a wheel's flick crossed it in a third of
 * a second), as the moth's gears and the process's steps are (AGENTS.md: an
 * event is triggered, never scrubbed): once the passage is `cue.on` through
 * it arrives over `seconds` whatever the hand does, and scrolled back into
 * the flower's light (under `cue.off`) it goes back into the dark in
 * `back`. One playhead, 0 to 1 (../landing.ts), read by the portrait and by
 * the words over it.
 *   cue      the passage's shares (cta/passage.ts) that start it and send it
 *            back: apart, so a scroll resting on the line never flickers.
 *            Most of the flower's last light gone (its dusk over 0.52–0.69):
 *            inside its heart first, then the face
 *   seconds  the arrival, the word tier's top note: its light whole by half
 *            way, its trails in by the end. Seen at once, read within a
 *            second, never waited for
 *   back     going back into the flower: an exit, two notes quicker
 *   gather   the playhead's own speed gathering and turning, e-foldings a
 *            second: it never starts or turns at full speed in one frame
 *   light    its light out of the dark, on the tide, over the playhead's
 *            first `to`: whole in 0.8 s, a word's arrival
 *   ramp     the camera braking: its speed (the trails' length) falls as
 *            (1 − u)², the push's own cube mirrored (1 − (1 − u)³ the way it
 *            has come to rest): fastest at the cut, where the push left it
 *   spread   how much softer it starts (out of focus as it comes), a share
 *            over the study's own, settling as the camera rests
 *   streak   ITS MOTION BLUR at the camera's first speed: how far a point's
 *            streak reaches either way along its line to the screen's
 *            middle, a share of its way there, on the reads' bell (half as
 *            dense ~0.4 of the way out). At half light ~0.2 (a face's edge
 *            ~400 px from the middle at 1920 smeared ~±70 px), at whole
 *            light ~0.09, in by 1.3 s
 */
export const PORTRAIT_PASSAGE = {
  cue: { on: 0.62, off: 0.52 },
  seconds: 1.6,
  back: 0.8,
  gather: 10,
  light: { to: 0.5, curve: TIDE.fn },
  ramp: 3,
  spread: 2,
  streak: 0.35,
} as const;

/** How far the camera has come to rest, 0 to 1, with the playhead at `a`:
 *  1 − (1 − a)³. */
export function landedAt(a: number): number {
  return 1 - Math.pow(1 - clamp01(a), PORTRAIT_PASSAGE.ramp);
}

/** The camera's speed with the playhead at `a`, a share of its first. */
export function landingSpeedAt(a: number): number {
  const { ramp } = PORTRAIT_PASSAGE;
  return a >= 1 ? 0 : Math.pow(1 - clamp01(a), ramp - 1);
}

/** Its light out of the flower's dark, 0 to 1, with the playhead at `a`
 *  (the words over it come up with it: cta/entrance.ts). */
export function lightAt(a: number): number {
  const { to, curve } = PORTRAIT_PASSAGE.light;
  return curve(clamp01(a / to));
}

/**
 * READY LATE: a picture that comes after its arrival has begun (a slow
 * network, a jump straight to the call before its chunk is here) comes up
 * out of the page's black on the tide, as a place's light does, never in
 * one frame.
 */
export const PORTRAIT_LATE = { seconds: 1.6, light: TIDE.fn } as const;

/**
 * THE HAND ON "BOOK A CALL" BRINGS THE PERSON INTO FOCUS. The portrait is a
 * person seen through feeling, never quite there; reaching for the call is
 * reaching for them, and while the hand is on it the spread draws in and
 * they come nearer to clear. A follower, not a tween (the hand comes and
 * goes mid-way): e-foldings a second, slower to let go than to come, as a
 * breath is.
 */
export const PORTRAIT_FOCUS = {
  /** The spread, the drift and the waves at whole focus, shares of their
   *  own. Not clear: the dissolve is the picture. */
  blur: 0.5,
  dissolve: 0.35,
  reach: 0.6,
  come: 2.4,
  go: 1.2,
} as const;

/**
 * THE HAND OVER THE PORTRAIT (ui/current): a wider hand than over a card, and
 * a lighter one, times CURRENT's. The portrait is the width of the screen and
 * already spread ~60 px across; at a card's own size the hand drew threads in
 * it that its own softness took back. LIGHTER, BECAUSE IT IS A FACE, and the
 * page's last picture: at the cards' strength and 1.7 of their reach it was
 * taken apart (2026-12-04, the user: "it's too much"); now it stirs.
 */
export const PORTRAIT_CURRENT = { hand: 1.5, take: 0.8, reach: 1.2 } as const;

/**
 * THE PETALS FALLING (the study's three, as it had them: nothing else in it
 * is drawn): its seed, when in the clock it first falls, how long its turn
 * is (it falls for three quarters of it, then none), its lane, how large
 * and how strong.
 */
export const PORTRAIT_PETALS = [
  { seed: 1.3, start: 0, period: 10.8, lane: 0.24, radius: 0.011, opacity: 0.56 },
  { seed: 4.7, start: 3.6, period: 12.6, lane: 0.79, radius: 0.009, opacity: 0.42 },
  { seed: 8.2, start: 7.4, period: 15.2, lane: 0.53, radius: 0.007, opacity: 0.31 },
] as const;

/**
 * WHEN ITS CODE AND ITS CONTEXT ARE MADE (PortraitStage): making a WebGL
 * context holds the page 0.15–0.55 s here (measured for the works' hand
 * effect), felt only mid-scroll. So once the section is within `near` of the
 * screen, at the scroll's next rest; and at the latest once it is within
 * `close`, moving or not.
 */
export const PORTRAIT_LOAD = {
  near: "250% 0px",
  close: "60% 0px",
  /** The scroll's rest, s. */
  rest: 0.25,
} as const;

/** Reduced motion (`respectReducedMotion`): the picture holds still, as the
 *  user's frame; a short fade, no condensing, no petals falling. */
export const PORTRAIT_REDUCED = { fadeSeconds: 0.4 } as const;
