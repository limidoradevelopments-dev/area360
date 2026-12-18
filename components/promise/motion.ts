/**
 * ─── Promise · motion ───
 *
 * The passages' entrance (2026-10-30, the user: "a one-time appear
 * animation, just like the hero's text, top to bottom"): every line comes
 * DOWN into its mask from above, as the hero's do (ui/motion.ts
 * LINE_DROP), once, as its passage comes into view.
 *
 * ON THE COMPOSITOR (ui/raiseLines.ts), as the hero's words are: the
 * passage above arrives while the hero's scene is still drawing on the
 * main thread behind it (the descent), and a tween ticked there would
 * hitch with its frames.
 *
 * Tween, not spring: the lines arrive once and stay.
 */

import { LINE_DROP, REVEAL_EASE_CSS, SETTLE_EASE_CSS } from "@/components/ui/motion";

export const PROMISE_REVEAL = {
  /* How much of a passage is on screen before its lines fall: a third.
   * The passage above then comes in while the dark rises over the hero's
   * scene, its first lines clear of the screen's foot. */
  threshold: 0.35,
  /* An arrival: it settles (ui/rhythm.ts SETTLE). */
  ease: SETTLE_EASE_CSS,
  /* 1 s a line, from a line above its mask: the hero's. */
  line: LINE_DROP,
  /* Down the passage, line after line through both its paragraphs: the
   * hero's copy's stagger. */
  stagger: 0.08,
} as const;

/** Reduced motion: no travel, a short fade (the hero's words' own). */
export const PROMISE_REDUCED = {
  fadeSeconds: 0.4,
} as const;

/**
 * THE STARS' ENTRANCE (PromiseSection, starLight.ts): once the cluster is
 * on the screen, each star comes out in turn — from a point to its size,
 * its light coming up with it — and then lives (STAR_LIGHT).
 */
export const PROMISE_STARS_REVEAL = {
  /* The cluster (~55px) all but whole on the screen: a star that comes out
   * under the screen's foot is missed. */
  threshold: 0.9,
} as const;

/* The golden ratio. Two loops whose periods stand in it never come round
 * together, so what they make together never repeats (AGENTS.md). */
const PHI = 1.618033988749895;

/* A sine's in-out: a loop run back and forth on it is a sine wave. */
const SINE_EASE = "cubic-bezier(0.37, 0, 0.63, 1)";

/* A flare's two curves: up fast and stopping, then dying back fast and
   slowing — light, not a tween. */
const FLARE_UP = "cubic-bezier(0.3, 0, 0.1, 1)";
const FLARE_DOWN = "cubic-bezier(0.2, 0.6, 0.35, 1)";

/* A flicker between two flashes: quick both ways. */
const FLICKER = "cubic-bezier(0.4, 0, 0.6, 1)";

/**
 * THE STARS' LIGHT (PromiseStars, starLight.ts, promise.css; the user,
 * 2026-11-01: the stars glow "like the first one", the crown's top jewel;
 * then, of a first build, "now it's like a pulse — combine your first
 * crown glow and make something realistic").
 *
 * WHY THE FIRST BUILD PULSED: the whole star grew and shrank, and its
 * bloom brightened evenly with it, on a smooth curve — a breath. Light
 * does not do that; the eye's glare does something else.
 *
 * WHAT IS REAL ABOUT A GLOW (the research, 2026-10-31):
 *
 *   THE EYE MAKES IT. Spencer, Shirley, Zimmerman and Greenberg,
 *   "Physically-Based Glare Effects for Digital Images" (SIGGRAPH 1995):
 *   round a bright point the eye adds BLOOM — scatter in the cornea, lens
 *   and retina: a sharp core and a long tail falling as a power law, not
 *   a Gaussian — and FLARE, whose ciliary corona is the fine radial
 *   needles of a star. So each star has a halo on a power-law curve (the
 *   great one a wide veil too, the crown's first light), its rays
 *   scattered (the bloom) and its crossing burnt out — all STILL, the
 *   star's steady light — and over it a GLINT: thin streaks of glare
 *   through the crossing, past the drawn rays, and a flash at its heart.
 *   The drawn star never moves.
 *
 *   IT IS NEVER STILL, AND NEVER EVEN. Ritschel, Ihrke, Frisvad, Coppens,
 *   Myszkowski and Seidel, "Temporal Glare" (Eurographics 2009): glare is
 *   SEEN FLUCTUATING — the pupil wavers, the lens moves — and observers
 *   judged moving glare brighter and more real than still. So the glint
 *   SCINTILLATES, unevenly: a sharp flash, a flicker back as it dies, a
 *   smaller flash later, a tremor, calm — its streaks reaching further as
 *   it brightens (a star's spikes lengthen with its brightness); over the
 *   flashes their strength wanders on a slower clock; and the two streaks'
 *   lengths waver apart (HIPPUS, the pupil's own unrest). The veil, the
 *   light scattered wide, breathes on a clock of its own. The specks
 *   flicker, never grow.
 *
 *   ONLY OPACITY AND TRANSFORM MOVE. Chrome's own advice ("Animating a
 *   blur"): a blur costs by its radius and area every time it is drawn,
 *   but a still one is drawn once and kept; animate copies' opacity, not
 *   the blur. Every shape here is drawn once; once the stars are out, ten
 *   Web Animations move small layers on the compositor; the main thread
 *   does nothing per frame; all of it stops while the cluster is off the
 *   screen (wakeMargin).
 *
 * Every loop at its own period, irrational to the others' (φ, φ², √2, √3
 * of the great star's), so the cluster never comes round the same; the
 * flashes' timing is set, never random.
 */
export const STAR_LIGHT = {
  /* Every loop that runs back and forth runs on a sine. */
  ease: SINE_EASE,

  /* COMING OUT: each star from a quarter of its size to its size, about
   * its crossing, its light with it, over 1.6 s on the reveal curve (out
   * fast, settling long). IN TURN BY DISTANCE, a wavefront from the great
   * star's crossing, not a list (AGENTS.md): the great one at `lead`, then
   * each star `perPx` seconds a pixel further — the small one 15px off,
   * the low speck 26, the left one 35. Under reduced motion, each fades in
   * where it stands. */
  rise: { seconds: 1.6, fromScale: 0.25, ease: REVEAL_EASE_CSS, lead: 0.15, perPx: 0.014 },
  /* Each star's distance from the great one's crossing, in the frame's px
   * (promise.css places them). */
  distance: { great: 0, small: 15, "speck-low": 26, "speck-left": 35 },

  /* THE SCINTILLATION, the glint's (the great star and the small one): in
   * each period a flash — up in a quarter second, dying back — a flicker
   * back up as it dies, then calm; later a smaller flash and a tremor;
   * then calm again. `opacity` is the glint's strength from its resting
   * 0.35 (promise.css), `scale` its streaks' reach from their resting 0.8:
   * at the brightest they run past the drawn rays. */
  flare: [
    { offset: 0, opacity: 0.35, scale: 0.8, easing: FLARE_UP },
    { offset: 0.035, opacity: 1, scale: 1.2, easing: FLARE_DOWN },
    { offset: 0.2, opacity: 0.5, scale: 0.9, easing: FLICKER },
    { offset: 0.26, opacity: 0.62, scale: 0.95, easing: FLARE_DOWN },
    { offset: 0.31, opacity: 0.4, scale: 0.84, easing: "ease-out" },
    { offset: 0.5, opacity: 0.35, scale: 0.8 },
    { offset: 0.62, opacity: 0.35, scale: 0.8, easing: FLARE_UP },
    { offset: 0.645, opacity: 0.7, scale: 1.05, easing: FLARE_DOWN },
    { offset: 0.72, opacity: 0.45, scale: 0.86, easing: FLICKER },
    { offset: 0.76, opacity: 0.52, scale: 0.9, easing: FLARE_DOWN },
    { offset: 0.84, opacity: 0.35, scale: 0.8 },
    { offset: 1, opacity: 0.35, scale: 0.8 },
  ],
  /* Each glint's period, seconds from its star's coming out to its first
   * flash (the great star's as its light settles: the light catching it),
   * and over the flashes their strength between 1 and `low` and back on a
   * period φ² longer: one flash bright, the next faint, never the same
   * sequence twice. Starts at 1, so the first flash is a bright one. */
  glints: {
    great: { seconds: 7.3, firstAt: 1.9, envelope: 7.3 * PHI * PHI, low: 0.5 },
    small: { seconds: 7.3 * PHI, firstAt: 3.6, envelope: 7.3 * PHI * PHI * PHI, low: 0.5 },
  },
  /* THE HIPPUS: each streak's length wavers by a few per cent, the long one
   * on one period and the short one on another, φ apart (the small star's
   * long one only: its short one is a few pixels). Under ~5% it is not
   * seen; over ~15% the streaks visibly pump. */
  hippus: { acrossSeconds: 3.3, across: 0.08, upSeconds: 3.3 * PHI, up: 0.12 },

  /* THE GREAT STAR'S VEIL BREATHES: its strength between 1 and `low` and
   * its spread a few per cent, on a clock of its own. Slow and shallow:
   * air, not a pulse. */
  veil: { seconds: 7.4 * PHI, low: 0.7, scale: 0.03 },

  /* THE SPECKS FLICKER, never grow: once a period each, a flash, a flicker
   * back as it dies, and later a smaller one, from and to their resting
   * strength. `flickerAt` is where in the period the first flash starts. */
  flicker: [
    { offset: 0, opacity: 0.6 },
    { offset: 0.18, opacity: 0.6, easing: FLARE_UP },
    { offset: 0.205, opacity: 1, easing: FLARE_DOWN },
    { offset: 0.3, opacity: 0.64, easing: FLICKER },
    { offset: 0.34, opacity: 0.8, easing: FLARE_DOWN },
    { offset: 0.42, opacity: 0.6 },
    { offset: 0.7, opacity: 0.6, easing: FLARE_UP },
    { offset: 0.72, opacity: 0.84, easing: FLARE_DOWN },
    { offset: 0.8, opacity: 0.6 },
    { offset: 1, opacity: 0.6 },
  ],
  flickerAt: 0.18,
  flickers: {
    "speck-low": { seconds: 7.3 * Math.SQRT2, firstAt: 4.4 },
    "speck-left": { seconds: 7.3 * Math.sqrt(3), firstAt: 6.1 },
  },

  /* PARKED OFF THE SCREEN: the loops pause while the cluster is further
   * than this outside it (an IntersectionObserver rootMargin), so a page
   * scrolled away runs nothing; with this much margin they are running
   * again before it is back in sight. */
  wakeMargin: "15% 0px",
} as const;

/**
 * THE CALLIGRAM (calligram.ts): how the passages' letters are set along
 * the mark's lines once they have landed (the user's frame, 2026-11-02:
 * the moth written in words along its outlines). In ems of the copy, so
 * it holds at every size.
 */
export const CALLIGRAM = {
  /* THE LETTERS AS LARGE AS THE LINES ALLOW, the words no closer than 1.5
   * spaces: dense enough that the words close up into an outline (the
   * frame's "MOTH MOTH"), apart enough that each still reads as a word. Up
   * to 1.35 of the copy: at 1440 the passages fill the lines at ~1.1 (the
   * letters ~15.5px); larger and the moth turns to display type, the
   * copy's quiet voice lost. On a phone the copy is wider for the mark's
   * size, and the letters come out at ~0.65 of it. */
  largest: 1.35,
  tightest: 1.5,
  /* THE TAPER: a letter's height, centred on its line, as 0.8 em (its
   * x-height and most of its ascenders; an ascender over a descender is
   * left to pass), with 0.2 em clear of the next line. Two lines closer
   * than that make their letters smaller, down to 0.55 of the rest; where
   * the room is less still (the very tips), the line is left bare. */
  letterHeight: 0.8,
  clear: 0.2,
  smallest: 0.55,
  /* No word laid over a turn sharper than ~34° across one letter: the
   * wings' outer corners. Laid over one, its letters splay. */
  sharpest: 0.6,
  /* An antenna's words begin 6% up it, clear of the wings' roots. */
  antennaLead: 0.06,
  /* The mark's room is read every 2 units of its drawing (~2px at 1440),
   * and a line's own turn back on itself counts only 18 units along it
   * (under that it is the line's own bend, not a tip). */
  roomStep: 2,
  roomReach: 18,
} as const;

/* A falling flake's path is a pendulum's (Andersen, Pesavento & Wang,
 * "Unsteady aerodynamics of fluttering and tumbling plates", JFM 2005):
 * side to side, tilted toward the end of each swing, and RISING A LITTLE
 * AT EACH TURN, where it stalls. */

/**
 * THE ASSEMBLY (assembly.ts, shaders/letters.ts; the user, 2026-11-02: as
 * each passage reaches the top of the screen its letters break away, come
 * down, and assemble the mark). THE SCROLL IS ITS CLOCK: every letter's
 * place is a function of how far the page has scrolled — scrolled back,
 * it goes back up into its line — and of the time only for the flutter of
 * a letter in the air, which dies to nothing at both ends.
 *
 * Distances of scroll are shares of the screen's height (svh), so the
 * pace is the same on every screen.
 *
 *   BREAKING. A line breaks as it crosses `breakLine` from the screen's
 *   top; its letters leave in reading order across `ripple`. A letter
 *   leaving its line stops there — the page goes on up without it — and
 *   falls: down first, then gliding to its place in the air.
 *
 *   IN THE AIR. Nearer than the page: larger, out of focus and dimmer for
 *   it (its light spread over more), fluttering as a falling plate does,
 *   turning, and glinting as its face catches the light. Its place in the
 *   air is its place on the mark, spread out about the mark's middle and
 *   scattered — a cloud with no shape yet.
 *
 *   SETTLING. Over `settle`, each letter leaves the cloud for its place on
 *   the mark, coming into focus as it lands, a reflected letter turning
 *   over to show its back. The mark is held at the screen's middle (the
 *   stage's pin) while its letters land: the passage above writes the
 *   forewings, the passage below the hindwings and then the antennae, each
 *   line written outward from the body, both wings together — the last
 *   words, "bring it to life.", reaching the right antenna's tip last.
 *
 *   THE LIGHT. Landed, the scales catch the light once: a sheen across the
 *   mark from its body outward, as the page scrolls on through the pin.
 *
 *   THE FLIGHT AND THE BURST (2026-11-27, the user, as creative
 *   director: before it explodes the moth should flap its wings — their
 *   reference, a glowing butterfly beating slowly, its wings folding up
 *   toward the eye and opening again, smeared as they sweep — and the
 *   explosion should "feel real", "letters moving out of the screen with
 *   some text glowing"; and as it explodes the works comes up over it,
 *   "like a cinematic shot"). It replaced the bloom of 2026-11-02, in
 *   which the letters opened as a shell and drifted down like embers.
 *   A SHOT IN FIVE BEATS. THE SCROLL PICKS THE GEAR, THE CLOCK PLAYS IT
 *   (2026-11-28: FLIGHT, below — scrubbed by the scroll, a flick made the
 *   wings strobe and the throw happen in a frame):
 *
 *   IT COMES ALIVE. Landed and lit by the sheen, the lettered moth lifts
 *   a little off its engraving toward the eye and begins to beat its
 *   wings: small strokes growing into full ones. A WING TURNS ABOUT THE
 *   BODY'S LINE, up toward the eye, and is seen through a lens: narrowed
 *   by the cosine of its angle, its tip larger as it comes nearer (the
 *   reference's closing wing). The stroke is a moth's, not a sine: the
 *   wings linger at the top and turn fast at the bottom, the hindwings a
 *   little behind the forewings (coupled, as a moth's are, by the
 *   frenulum: nearly in phase), the body bobbing up on each downstroke
 *   (its lift) and pitching with the beat, the whole moth slowly yawing so
 *   one wing comes nearer than the other. THE BEAT RUNS ON ITS OWN CLOCK:
 *   the first stretch of scroll wakes it, slow; the next quickens it; a
 *   still page keeps it beating — never frozen mid-stroke, never faster
 *   than it can be drawn. As a wing turns, the light
 *   slides over its letters and flashes off them where its face meets the
 *   light (each wing at its own moment, the yaw parting them); while they
 *   sweep, each letter is smeared along its way, as the reference's are.
 *
 *   IT GATHERS (the anticipation; the scroll's third stretch starts the
 *   blast, a timeline from here on, played on the clock). The wings sweep down and back past
 *   flat and hold there, the body risen, and the moth SHIVERS — a moth
 *   warms its flight muscles before it flies by shivering them, wings
 *   trembling in place (Heinrich, "Thermoregulation in endothermic
 *   insects", Science 1974) — while its letters brighten and gather a glow
 *   and a light gathers at its body.
 *
 *   IT THROWS (the clap). The wings snap up toward the eye, and from the
 *   body outward each letter lets go as the stroke passes it, flung at
 *   the eye: a wing turning up about its root moves its letters straight
 *   toward the lens as it passes flat, the tips fastest. A flash at the
 *   body (the stars' power-law glare, never a Gaussian), the letters
 *   ignited white, and a short shake of the camera — the one thing here
 *   on the clock alone: a jolt, not a place.
 *
 *   THE BURST. Each letter flies on in three dimensions through a lens:
 *   out from the body in the plane, the air stopping that within a
 *   moment; in depth, kicked and then carried on steadily, most TOWARD
 *   THE EYE — larger, out of focus, streaking out across the screen and
 *   past its edges, as debris thrown at a camera does — some away into
 *   the dark, smaller and dimmer; sinking a little as they go (embers);
 *   tumbling, glinting as a face meets the light; their light cooling from
 *   white with a glow round each, and an ember's uneven flicker as it
 *   dies. A letter nearer than the lens can hold is gone. Each is smeared
 *   along its own way, as a film frame's shutter smears a moving light.
 *
 *   THE WORKS COMES UP OVER IT. The stage stays held while the works
 *   rises over it from below, a solid sheet of the night (the user,
 *   2026-11-28: no gradient at its top): the engraving and the letters
 *   thrown away from the eye go under its edge; the letters thrown toward
 *   the eye fly on in front of it. The stage is let go once it is covered.
 *
 *   Scrolled back, all of it plays backwards: the blast rewinds on the
 *   clock, the letters flying back onto the moth; the wings slow and settle
 *   onto the engraving.
 */
export const ASSEMBLY = {
  /* A line breaks as its top crosses 22% of the screen from the top: "as
   * it reaches the top", with the screen above it for a letter to be
   * carried up a little as it breaks. At 0 a line would break as it left. */
  breakLine: 0.22,
  /* A line's letters leave over 8% of a screen of scroll, first to last:
   * the line comes apart as a wave in reading order, not all at once. */
  ripple: 0.08,
  /* A LETTER LOOSENS BEFORE IT FALLS: for a tenth of a screen of scroll it
   * rides on with the page where it stood, coming toward the eye — larger,
   * out of focus, dimmer — so a line dissolves into soft light where it
   * is; falling while still sharp, its letters read as type strewn over
   * the lines below (tried: a band of letters across the passage). Then it
   * falls from its line to its place in the air over half a screen of
   * scroll, and settles from there onto the mark over 0.45: slower than
   * the page — it is left behind — never so slow it hangs. */
  loosen: 0.1,
  fall: 0.5,
  settle: 0.45,
  /* THE PIN: the mark held at the screen's middle for 2.7 screens of
   * scroll (promise.css --size-promise-pin, measured from the page: the
   * landing, the sheen, the gears of the flight, and the screen the works
   * takes to come up over it — works.css draws it up over the promise's
   * last screen, so its top enters the screen's foot at 1.7, while the
   * blast is still flying: FLIGHT.gears), and let go once the works has
   * covered it; and when, in screens
   * of scroll after the mark is held, each part lands — its first letter
   * to its last — and the sheen crosses. The passages overlap: the
   * hindwings begin as the forewings finish. */
  land: {
    fore: [0, 0.42],
    hind: [0.36, 0.73],
    antenna: [0.68, 0.96],
  },
  sheen: [0.99, 1.25],

  /* THE CLOUD: each letter's place in the air is its place on the mark
   * spread 55% further from the mark's middle, scattered by up to 22% of
   * the mark's width — wide enough that no moth shows in it. */
  spread: 0.55,
  scatter: 0.22,
  /* IN THE AIR, at a letter's nearest: 60% larger, out of focus (the
   * atlas's softest copy), and its light 45% spread — never brighter: the
   * glint is what flashes. Each letter's nearness is its own, 0.35–1. */
  near: { grow: 0.6, dim: 0.45, least: 0.35 },
  /* THE FLUTTER: a swing of 9–22px side to side with the tilt into each
   * turn (0.45 rad) and its rise (a third of the swing); a swing every
   * 0.3 screens of scroll, and on its own clock every 4.6–7.4 s when the
   * page is still, so a letter left in the air keeps falling, slowly. A
   * slow turn in the plane (up to 0.5 rad), and a tip about the
   * horizontal and the vertical (up to 1 rad and 0.6 rad): the flake's
   * face to the light and away. */
  flutter: { swing: [9, 22], tilt: 0.45, rise: 0.33, perScreen: 0.3, seconds: [4.6, 7.4], turn: 0.5, tip: 1, yaw: 0.6 },
  /* THE GLINT: a letter's face meeting the light at 0.5 rad of tip flashes
   * it toward white, sharply (a power of 36) and lightly (0.55): light
   * caught on a scale, as the stars' glints are — never a pulse. */
  glint: { at: 0.5, sharpness: 36, strength: 0.55 },
  /* THE SETTLE'S SWOOP: a letter comes onto its place on a slight curve,
   * up to 18% of the way off the straight, one side or the other. */
  swoop: 0.18,
  /* THE SHEEN: landed, each letter brightens from the copy's 80% toward
   * white as a band (a fifth of the mark's half-width) passes it, from the
   * body outward. */
  sheenBand: 0.2,
  sheenLift: 0.2,
  /* The atlas's two soft copies of every letter (glyphAtlas.ts), σ in CSS
   * px: a little out of focus, and a letter at its nearest — a 14px letter
   * at 3.2 is a soft light with its shape still in it, not a blot. */
  soft: [1.1, 3.2] as readonly [number, number],
  /* The canvas is drawn at the screen's pixels up to 2 a CSS px: finer is
   * not seen in letters this size, and costs fill on a phone. */
  maxPixelRatio: 2,
  /* ASKED FOR on the first scroll after the curtain lifts, or 5 s after it
   * if no one scrolls: the hero's opening shot is over by then (4.2 s), and
   * nothing of this — its script, its tiny shader — is in its way. */
  loadAfter: 5,
  /* PARKED OFF THE SCREEN: nothing is drawn while the section is further
   * than this from the screen; with this margin the engine is measured
   * and ready before the first line can break. */
  wakeMargin: "100% 0px",
} as const;


/**
 * THE FLIGHT AND THE BURST (ASSEMBLY's last beats), read only by the
 * assembly's own chunk (wings.ts, assembly.ts). (They ride in the page's
 * first script, as the bloom's did: Turbopack ships this module whole
 * wherever it is first imported — a few hundred bytes gzipped.)
 *
 * THE SCROLL PICKS THE GEAR; THE CLOCK PLAYS IT (2026-11-28, the user: the
 * beat quickening as they scroll and then the blast was right, but "if
 * someone is scrolling too fast, it feels like lagging" — their idea,
 * stages: the first scroll it starts flapping, the second it speeds up,
 * the third it blasts). WHY IT LAGGED: the beat's phase was the scroll's,
 * so it was sampled only where the scroll happened to be each frame — and
 * a flick lands in uneven jumps of a hundred px and more, a wing moving
 * more than half a stroke between two frames. That is the wagon wheel:
 * motion sampled under twice its frequency folds back into a slower one,
 * stalls or runs backward (temporal aliasing; Nyquist). And the throw was
 * scrubbed too, so a flick crossed it in one frame. The fix is the
 * scroll-animation split between SCRUBBING (a playhead tied to the scroll:
 * right for a place, wrong for a beat or an event) and TRIGGERING (a
 * timeline played, and reversed, at the scroll's word — ScrollTrigger's
 * toggleActions): THE WINGS BEAT ON THEIR OWN CLOCK, sampled every frame
 * at a tempo far under the display's, and the scroll only chooses how hard
 * (a gear); THE BLAST IS A TIMELINE THE SCROLL STARTS — played on the
 * clock however fast the page goes, reversed on the clock when the page
 * goes back.
 *
 *   THE GEARS, at screens of scroll after the mark is held: none before
 *   `from` (the moth still on its engraving); slow from `from`, the
 *   reference's lazy beat; fast from `fast`; THE BLAST from `blast`. One
 *   gear at a time, each held at least its `dwell` (seconds) before the
 *   next will engage, however far the scroll has run ahead: a flick still
 *   sees the moth wake, quicken, and only then blast — about 1.5 s, while
 *   the page goes on (the works comes up over it, as the user wanted).
 *   Down, at once. The tempo and the stroke's size follow the gear at
 *   `follow` a second (approach: exact at any frame rate), the beat's phase
 *   integrated from the tempo, so a change of gear is a change of pace,
 *   never a jump of the wing.
 */
export const FLIGHT = {
  /* THE GEARS: the moth wakes as the last letters land (1.04), quickens at
   * 1.2 and blasts at 1.36 — the gathering, the clap at ~1.56 — and THE
   * WORKS COMES UP WHILE IT IS BLASTING (2026-11-28, the user: "while this
   * blast is happening, that section needs to come up … like the section
   * closing the promise section, it's blasting and totally destroying"):
   * its top enters at 1.7, a sixth of a screen after the clap (promise.css
   * --size-promise-pin 270svh, works.css draws it up a screen), and covers
   * the stage at 2.7 as the burst's last letters go and its stars fade. */
  gears: {
    from: 1.04,
    fast: 1.2,
    blast: 1.36,
    /* Beats a second and the stroke's share of `flap.angle`, gear by gear:
     * still; the reference's slow beat (~1.4 s), a little short of the
     * full stroke; quick and whole. 1.9 a second is 63 frames a beat at
     * 120 Hz, 32 at 60: nowhere near the fold at half the display's rate. */
    tempo: [0.4, 0.7, 1.9] as readonly [number, number, number],
    stroke: [0, 0.7, 1] as readonly [number, number, number],
    /* Seconds a gear is held before the next: the slow beat a little
     * under half a beat, the fast one most of a beat — enough to be seen,
     * short enough that a quick scroll is not kept waiting. */
    dwell: [0, 0.55, 0.45] as readonly [number, number, number],
    follow: 3,
  },

  /* THE STROKE.
   *   `angle` — a full stroke's top, 1.2 rad (69°) up toward the eye: the
   *   reference's close nearly to edge-on, but this moth is written in
   *   letters, which past 70° are slivers; and the lens brings a rising
   *   tip nearer, larger (at 1 rad the fold read as a shrug). `below` of it
   *   under flat at the bottom of the stroke.
   *   `skew` — the stroke's phase warped (θ + skew·sin θ): fast through
   *   the bottom, lingering at the top, as the reference's wings hold up.
   *   `hindLag` — the hindwings a fraction of a beat behind.
   *   `yaw` — the whole moth turning on its line, rad, on a slow clock of
   *   its own (two sines φ apart): one wing nearer than the other.
   *   `pitch` — the body pitching with the beat, rad; `bob` its rise on
   *   the downstroke, of the screen's height; `lift` the moth lifted off
   *   its engraving toward the eye, its size (as it wakes).
   *   `glint` — the light off a wing's letters as the wing passes `at`
   *   rad (cos^sharpness: a flash ~0.15 rad wide), toward white by
   *   `strength`; `shade` how much a wing darkens as it turns from the
   *   light (cos θ, mixed in by it). */
  flap: {
    angle: 1.2,
    below: 0.22,
    skew: 0.35,
    hindLag: 0.07,
    yaw: 0.12,
    yawSeconds: 6.1,
    pitch: 0.06,
    bob: 0.008,
    lift: 0.035,
    glint: { at: 0.62, sharpness: 60, strength: 0.55 },
    shade: 0.45,
  },

  /* THE BLAST, ON THE SCROLL, SMOOTHED. Its timeline is the scroll: a unit
   * is a screen of scroll from the blast's gear (as the first build had it,
   * 2026-11-27 — the user, the next day, after a clock-played version that
   * was "like a video" and a moody one: "use the first version … that
   * version is perfect"). The playhead FOLLOWS the scroll's place at
   * `follow` a second (a scrubbed film's lag, as GSAP's numeric scrub): a
   * slow scroll plays it frame by frame, a still one holds it, a flick runs
   * it quickly but whole — never a jump — and back plays it backward. */
  scrub: { follow: 4 },

  /* THE BLAST'S TIMELINE (wings.ts), in screens of scroll from the blast's
   * gear.
   *
   *   IT GATHERS over `draw.seconds`: the wings swept down and back to
   *   `angle` and held, the body risen `rise` of the screen, shivering
   *   `shiver` rad at `hz` (and φ of it; a moth warms its flight muscles
   *   by shivering them: Heinrich, Science 1974) — still for its last
   *   `still`, so the stroke leaves from rest; its letters brightening by
   *   `light`, gathering `glow`.
   *   IT THROWS over `throw.seconds`: the wings snap up from drawn to
   *   `up`, accelerating (the angle on q²: a power stroke), passing flat at
   *   the clap. THE LETTERS LET GO from the body outward as the stroke
   *   passes them, between `release` of it, give or take `jitter`. */
  draw: { seconds: 0.16, angle: -0.55, rise: 0.012, shiver: 0.024, hz: 11, still: 0.03, light: 0.2, glow: 0.3 },
  throw: { seconds: 0.07, up: 1.15 },
  release: [0.37, 0.83] as readonly [number, number],
  jitter: 0.003,

  /* THE BURST, after a letter lets go (screens of scroll; depths in the
   * lens's focal length).
   *
   *   THE LENS: its focal length 1.2 screens' heights (~45° from top to
   *   foot). A letter nearer than `nearest` of it is gone (past `fadeNear`
   *   it fades: out of focus at the lens, a blur, then nothing). No nearer
   *   than 0.82 (drawn ×5.6): a near letter's quad grows as the lens
   *   squared, read along its streak, and at 0.9 (×10) the burst held the
   *   GPU for hundreds of ms a frame.
   *   IN THE PLANE: out from the body by `open` of its distance from it
   *   plus `push` of the screen, and up to `across` of that sideways; the
   *   air stops it in `settle` (to 63%).
   *   IN DEPTH: `toward` of the letters thrown at the eye, kicked `kick` of
   *   the focal length (settling in `kickSettle`; up to `reach` more at a
   *   wing's tip) and carried on `pace` of it a screen — larger, out of
   *   focus, streaking out across the screen and past its edges.
   *   `sink` — the fall, of the screen a screen², so a letter's path bends
   *   down as it goes. `spin` — its tumble, rad a screen, up to.
   *   LIGHT — ignited `ignite` toward white as it lets go (over `flare`),
   *   cooling to half every `halfLife` toward `ember` of its light, with a
   *   glow round it (`glow` of the atlas's softest copy while hot); out by
   *   `life`.
   *   SHUTTER — smeared by its way over 1/50 s at the playhead's own pace.
   *
   * THE REST BECOME STARS (2026-11-28, the user: "after blast, little text
   * glowing and fading like stars"): thrown away from the eye, `starKick`
   * of the focal length and on at `starPace` (the air stopping it in
   * `starSettle`), so it hangs small in the dark; there it glows and
   * SCINTILLATES as the promise's own stars do (motion.ts STAR_LIGHT: a
   * sharp flash, a flicker, calm, uneven — two periods a golden ratio
   * apart, its own, `twinkle` seconds and φ of it; never a pulse), its
   * flashes toward white by `flash`, a glow round it `starGlow`, and fades
   * out by `starLife`, as the works closes over it. */
  burst: {
    focal: 1.2,
    nearest: 0.82,
    fadeNear: 0.6,
    open: 0.28,
    push: 0.02,
    across: 0.3,
    settle: 0.04,
    toward: 0.5,
    kick: [0.15, 0.35] as readonly [number, number],
    reach: 0.15,
    kickSettle: 0.05,
    pace: [0.5, 1.4] as readonly [number, number],
    starKick: [0.12, 0.4] as readonly [number, number],
    starPace: [0.1, 0.35] as readonly [number, number],
    starSettle: 0.3,
    sink: 0.12,
    spin: 6,
    ignite: 0.9,
    flare: 0.02,
    halfLife: 0.18,
    ember: 0.6,
    glow: 0.3,
    life: 1.05,
    starLife: 1.3,
    twinkle: [1.2, 2.6] as readonly [number, number],
    flash: 1,
    starGlow: 0.6,
    shutter: 1 / 50,
  },
  /* THE FLASH at the clap: the light gathering at the body as the wings
   * draw back (`gather` of its peak), then its `peak` as the letters let
   * go — risen over `rise`, gone to 37% in `fade` — opening from `from` to
   * `to` of the mark's width in radius over `grow` (screens of scroll). On
   * the stars' glare (promise.css: (1 + r/0.15)^−2): light, not a disc. */
  flash: { gather: 0.18, peak: 0.55, rise: 0.008, fade: 0.06, from: 0.3, to: 1.1, grow: 0.05 },
  /* THE CAMERA'S SHAKE at the clap, on the clock (a jolt, not a place):
   * `print` units (~4px at 1440), dying in `seconds`, two frequencies a
   * little apart each way. Only on the way forward through the clap. */
  shake: { print: 0.28, seconds: 0.5, hz: [17, 23] as readonly [number, number] },
  /* THE WORKS OVER IT: a solid sheet, its top edge drawn over `edge` px.
   * A letter toward the eye past `plane` of the focal length (give or take
   * `soft`) is in front of it; everything else is hidden under its edge. */
  cover: { plane: 0.1, soft: 0.05, edge: 1 },
} as const;
