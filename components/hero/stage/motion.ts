/**
 * ─── Stage · motion ───
 *
 * The camera's motion, with the reason for each number. The fog's motion is
 * in atmosphere/motion.ts; the weather's in weather/motion.ts.
 */

import { FOLLOW } from "@/components/ui/rhythm";

import { STONE } from "../stone/optics";

/**
 * THE PARALLAX: the visitor leans, the camera leans with them.
 *
 * The camera ORBITS A POINT IN THE LAKE BEYOND THE STONE (`orbit`): it
 * moves toward the pointer's side and turns, a little, toward that point —
 * what a head does when it leans while looking out over a scene. Everything
 * nearer than the point slides against the lean, the nearer the more (the
 * near fog and water most, then the stone and its flowers), and everything
 * beyond it slides with the lean (the shores, the sky): the stone moves in
 * the space, against the shores moving the other way. Until 2026-10-20 the
 * point was the stone itself, so it held perfectly still while the world
 * slid behind it — the user: "too flat", a cut-out over a moving picture.
 *
 * DEEP ENOUGH TO READ AS DEPTH (2026-10-20, the user: "it reads as an
 * image or a video"). At the first lean of 5 cm the shores moved ~8 px on a
 * 1440×810 frame — 0.55% of it, under what the eye takes for depth in soft,
 * low-contrast fog: it read as drift. Now 12 cm, about the point beyond the
 * stone: every depth moves its own way and its own distance, the stone
 * against the shores. NO DEEPER FOR THE PHOTOGRAPH: the shores are one
 * photograph warped by its depth (shaders/backdrop.ts), so where trees
 * stand against the sky their edges smear by the difference of the two
 * shifts — ~2 px at 5 cm, ~5 at 12 cm, ~6 at 15, softened by the fog
 * (`plateMost`). And a little up and down (it was 0.02 until 2026-10-17,
 * when the user stilled the horizon; on 2026-10-20 they asked for "a
 * little"): the horizon moves ~2 px, the stone ~4. The frame's edges keep
 * the turn's reach clear of the photograph's (camera.ts CAMERA.edge.turn).
 */
export const PARALLAX = {
  /* The lean at the frame's edge, metres: sideways, and up/down. Once 12
   * cm ("a subtle feel is enough"), then 15; since 2026-11-28 25 cm
   * sideways (the user: the parallax "almost feeling lost"). Measured by
   * projecting the scene's points through the camera, a sweep of the hand
   * from one side of a 1440 frame to the other: the stone −57 px, the near
   * bank +34, the sky +40 — the stone against the trees 91 px, where 15 cm
   * gave 51. The relative motion is what reads as depth, and it does not
   * depend on the turn (`orbit`): only the photograph's eye stops at
   * `plateMost`, so the trees against the far shore stay as they were
   * (~3 px), as a forest sixty metres off does. The 404 keeps 15 cm
   * (not-found/scene/engine.ts).
   * ONE CAMERA ROUND THE STONE (2026-11-28, the user: with the stone
   * turning ±12° on its own while the lean moved the world 1.4°, "it's
   * moving separately … the nature moving separately … it needs to feel
   * like one frame, one environment … someone holding his camera in front
   * of this stone and moving the camera … gradually"). A camera stepping
   * round the stone sees it turn by exactly the angle it pans the world:
   * so the stone no longer turns at all (TURN.most 0) and the lean is a
   * real walk on a circle round it (camera.ts RigOptions.arc). The
   * shores' photograph pans by the turn and its eye stays within
   * `plateMost`; the stone, its flowers, the water and the fog are seen
   * from where the camera truly stands; the photograph widened for it
   * (scripts/hero-plates/shores.mjs: 0.52 of a tan either side).
   * SUBTLE (the same day, the user: at 0.72 m, 4°, "too harsh, feels like
   * distraction … keep it subtle … more emotional … a real 3D environment
   * movement"): 0.4 m to either side, 2.2° round the stone — a sweep of the
   * hand pans the shores ~190 px at 1920 where 4° took 375, the stone's
   * side face opening by the same 2.2°. (5° was tried first, then 4°.)
   * AND UP, ONTO ITS TOP (the user: the pointer up, "the camera … looking
   * top on this monolith"): up the lean RISES, still aimed at the pivot
   * over the stone, so it looks down onto the stone's top. 0.3 m first;
   * then (the user: "make it very subtle … it needs to follow my mouse
   * movement … like the user is the man who holding the camera") 0.2 m,
   * on the same quick follow as across, and in proportion all the way up
   * the frame, so the hand sees it change as it moves, not only at the
   * top edge — at the top the stone's top 29% deeper on the screen (40 →
   * 51 px at 1920), the far shore 44 px higher; down it sinks `below` of that (12
   * cm, as it always did), toward a water it already stands low over. */
  sway: [0.4, 0.2] as const,
  /* A lean down: this share of the rise (camera.ts RigOptions.below). */
  below: 0.6,
  /* Metres down the lens's axis to the point the camera turns about: past
   * the stone (10 m), short of the shores (40–80 m). Nearer the stone it
   * pins the stone again; further, the shores stop answering. THE 404's
   * (camera.ts RigOptions: its default): since 2026-11-28 the hero's lean
   * turns about the stone itself (TURN.pivot), the stone turning on its
   * axis as it does — pinned and turning, it reads as a walk round it. */
  orbit: 25,
  /* THE MOST LEAN THE PHOTOGRAPH TAKES, metres, sideways and up/down. The
   * shores are one photograph warped by its depth, and a camera that moves
   * further tears it where trees stand against the sky (at 15 cm the sky
   * between the branches stretched into streaks). Everything else is truly
   * built — the stone, the flowers, the water, the fog — so past this the
   * camera goes on moving for them while the photograph's eye stays here
   * (camera.ts `plateShift`): a forest 60 m off moving a few pixels less
   * than it should is not something an eye can tell. With the lean at 12
   * cm the two are the same; the tuner's lean can go further without
   * tearing (the frame's edges keep the turn's room: camera.ts
   * CAMERA.edge.turn). */
  plateMost: [0.12, 0.06] as const,
  /* +1: the camera leans toward the pointer. −1 inverts it. */
  lean: 1,
  /* The spring, rad/s. Critically damped: it arrives and stops, no
   * overshoot. At 3.5 the camera settles in ~1.3 s — the weight of a head,
   * not the snap of a UI (at 4.5, with the deeper lean, it slid). A tween
   * cannot do this: the target moves mid-flight with every pointer event,
   * and a curve interrupted halfway restarts its easing; a spring just
   * keeps the velocity it has.
   * A CAMERA IN SOMEONE'S HANDS (2026-11-28): 6 rad/s carried a 25 cm
   * lean; carrying a 0.9 m walk round the stone it whipped the shores
   * across the frame. 3.2: from rest, with the damp beside it (`follow`),
   * 11% of the way at 0.1 s, a third at 0.3 s, two thirds at 0.6 s, 95% at
   * 1.4 s — it leaves with the hand, gathers pace and lands, never snaps.
   * THE HAND HOLDS THE CAMERA (the user, of 2.5 rad/s with 0.15 of a
   * damp at 3: "way heavier … it takes a second or two to move … make it
   * very subtle heavier, and very smooth … like the user is the man who
   * holding the camera"). 5, with half of it the damp at 5 (`follow`):
   * from rest 24% of the way at 0.1 s, 45% at 0.2, 73% at 0.4, 88% at 0.6,
   * 98% by 1 s — it moves the instant the hand does, and the spring's half
   * only takes the snap off its start and lands it without a jolt.
   * Critically damped both: no overshoot, no settle to watch. */
  frequency: FOLLOW.hand, // the hand's follow for the whole site (ui/rhythm.ts)
  damping: 1,
  /* A LITTLE SMOOTHER, TOWARD THE USER'S OWN (2026-10-29: "make the old
   * spring a bit smooth, but not fully like my reference"). Their camera
   * damps straight toward the pointer (three.js MathUtils.damp at smoothK
   * 5, which is ui/easing.ts approach): it moves the instant the hand does
   * and glides in. The spring starts gently, as a weight does, and the
   * first tenth of a second of every lean is spent getting going. So the
   * lean is `mix` of their damp (`rate`, e-foldings a second) and the rest
   * the spring: from rest, measured at 60 fps, 22% of the way at 0.1 s
   * (the spring 13%, theirs 39%), 45% at 0.2 s (35%, 63%), 96% at 0.8 s
   * (95%, 98%) — off the mark sooner, still settling as the spring does.
   * At 1 it is theirs; at 0 the spring of before (`?tune`).
   * NEARER THE HAND (2026-11-28, the user: the parallax "almost feeling
   * lost"): a lean that trails the hand reads as the scene drifting on its
   * own, not answering it. `mix` 0.4 → 0.65 and `rate` 5 → 6: 33% of the
   * way at 0.1 s (it was 22%), 57% at 0.2 s (45%), 98% at 0.8 s — it leaves
   * with the hand and still lands as a weight, never a snap. The 404 keeps
   * the old follow (not-found/scene/engine.ts).
   * SINCE THE HAND HOLDS THE CAMERA (2026-11-28, `frequency` above): half
   * the damp at 5. */
  follow: { rate: 5, mix: 0.5 },
  /**
   * THE CAMERA BREATHES (2026-11-28, with the deeper lean): a camera on a
   * tripod is dead still between the hand's moves, and a still frame of
   * fog reads as a photograph; a camera held by someone never is — it
   * wanders a centimetre or two, slowly, and the stone shifts against the
   * shores the whole time, so the depth is always being shown. Added to the
   * lean in metres (camera.ts pose: so it turns about the orbit as the lean
   * does), across and up, each two sines a golden ratio apart (never
   * repeating: the house rule for an idle loop) at `period` seconds and its
   * φ and √2 multiples. At 2.5 cm the stone wanders ~±4.5 px against the
   * trees at 1440: felt, not seen as a move. Off under reduced motion, and
   * off on the 404 (its set is traced again whenever its camera moves).
   */
  drift: { across: 0.025, up: 0.01, period: 9.5 },
  /**
   * THE PHONE'S TILT (2026-11-28, the user: parallax on phones). A phone
   * has no hovering pointer and a finger's movement is the scroll, so the
   * lean was the mouse's alone; now the device's own orientation leans the
   * camera (stage/tilt.ts) on screens without hover: the same lean, the
   * same spring.
   *   `range`     degrees off the way it is held that lean it all the way
   *               (a tilt of a wrist, not of the arm)
   *   `recentre`  seconds over which the way it is held becomes the new
   *               middle (a first-order follow): someone lying down or
   *               walking holds it otherwise, and the scene must not stay
   *               leaned to one side
   *   `smooth`    seconds the sensor is softened over before the spring:
   *               a hand's tremor at ~8–12 Hz would shake the camera
   */
  tilt: { range: 14, recentre: 4, smooth: 0.12 },
  /* Fixed step, drained from wall time (the house rule for springs), and
   * the longest frame honoured before the rest is dropped. THE FRAME IS
   * DRAWN BETWEEN THE LAST TWO STEPS (camera.ts update): drawn at the last
   * whole step, a frame of 4 steps followed by one of 3 or 5 (a frame's
   * time is never a whole number of them) jerked the lean. */
  step: 1 / 120,
  maxFrame: 0.1,
  /* Below this (metres, m/s) the camera is at rest and costs nothing. */
  restEpsilon: 1e-5,
} as const;

/**
 * THE STONE SEEN ROUND (2026-11-28; ITS OWN TURN NOW 0, below — the camera
 * walks round it instead: PARALLAX.sway, the user: their reference, a rock a
 * camera circles as the mouse moves — "slightly 360 look … now my monolith
 * is a 2.5D element, it moves left and right … I don't want that").
 *
 * A TRUE ORBIT CANNOT BE HAD HERE: circling the stone 12° moves the camera
 * ~2 m and turns it 12°, and the shores are one photograph seen from one
 * place (it tears past `PARALLAX.plateMost`, and holds ~1° of turn past its
 * edges). Seen alone, though, turning an object and walking round it are
 * the same picture, if its light turns with it. So:
 *   `pivot`  the camera's lean turns about the stone's own centre (m down
 *            the lens's axis), not a point beyond it: the stone holds its
 *            place on the screen and the world swings round it — the shores
 *            sliding past behind it, as round a pivot
 *   `most`   and the stone TURNS on its upright axis by as much as this
 *            (radians) at the lean's full reach, the way a camera walking
 *            round it would see it (stone/shaders/stone.ts uStoneTurn): the
 *            face toward the hand opens, the other closes, the corner
 *            travels. Lit in its own frame (its light turns with it), as the
 *            walk round it would show it. Its flowers, its cloth, its
 *            reflection, the rings at its foot and the hand's ripples off it
 *            turn with it. 12°: the stone's plan is a long diamond made to
 *            play the design's cube from this one lens, and it is turned in
 *            the cube it plays, which reads true to about 15°.
 * The turn follows the lean (the same spring, its drift included: a held
 * camera's wander turns it ±~1°), so the hand's move and the stone's turn
 * are one movement. The 404 keeps its turn-less camera.
 */
export const TURN = {
  pivot: STONE.center[1],
  /* 0 SINCE THE CAMERA WALKS ROUND IT (2026-11-28, PARALLAX.sway): a turn
     of its own on top of the camera's moved it apart from the world it
     stands in. Kept, at 0, for the walk's own reach to be tried against
     (every turn is exactly the rest's at 0: stone/shaders/stone.ts). */
  most: 0,
} as const;

/**
 * THE SCENE'S CLOCKS KEEP REAL TIME. The springs and the simulated air take
 * at most PARALLAX.maxFrame of a frame: a longer step throws them. What is
 * only a function of time — the waves, the mist's drift, the rain's fall,
 * the grain — takes the frame's real length, up to `maxFrame` (s): held to
 * 0.1 s a frame too, it ran in slow motion on a device below 10 fps (half
 * speed at 5). At 10 fps and faster nothing changes. Past `maxFrame` (a
 * device waking from sleep with the page shown) the time is dropped.
 */
export const CLOCKS = {
  maxFrame: 1,
} as const;

/**
 * THE ARRIVAL (2026-10-20, the user: the scene should not start at rest;
 * "a bit of a top view, then gently down to our angle"). The scene comes
 * up out of black with the camera settling into place: from `back` m
 * further from the stone and `up` m higher, eased to rest over `seconds` —
 * a crane coming down as it pushes in. The stone grows faster than the
 * shores as it comes (it is ten metres off, they sixty): ~10% on the
 * screen against ~2%, the depth the eye reads first; the horizon settles
 * ~45 px at 810; and from a little higher a little more of the top and the
 * flowers on it shows. (At 0.6 m and 18 cm — ~6% and ~30 px — nobody saw
 * the camera move.) Turned all the way, as the lean is, so the stone stays
 * where it stands in the frame.
 * NOT A TRUE TOP VIEW: the shores are one photograph with a fixed horizon.
 * A metre up would be needed to look down on the stone's top; at 28 cm,
 * moving fastest while the frame is darkest (an ease-out, `power`), the
 * smear where trees stand against the sky is hidden by the motion and the
 * fade (hero/motion.ts ENTRANCE).
 * A tween, not a spring: it has one fixed job, to arrive.
 */
export const ARRIVAL = {
  back: 1.0,
  up: 0.28,
  seconds: 3,
  power: 3,
  /* THE OPENING SHOT (2026-10-20, the user: "like a real cinematic shot —
   * zoom on the stone first, then gently zoom out while the camera moves").
   * It opens on a lens `from` × the resting one, tilted down so the
   * flowers on the stone's top (`frameOn`) stand `frame` of the height
   * from the top — the stone and the flowers fill the shot — and widens
   * to the resting lens over `seconds`, in and out: held while the frame
   * is still coming up out of black, through the middle as the lake and
   * the shores open round the stone, landing without a jolt, after the
   * crane has nearly settled. Zoom and tilt are pure turns of the view:
   * the photograph takes them without tearing (only the camera's travel
   * tears it). On a 4K screen the photograph is drawn ~1.6× larger than
   * its own texels in the first second: soft, in fog, moving, half lit.
   * THE STONE LOW IN THE SHOT: tilted down, the frame shows more of the
   * lake, the costliest thing in it to draw — at `frame` 0.6 the water
   * filled ~65% of the frame against ~41% at rest, +1.7 ms of the lake's
   * pass at 1440 for the shot's first seconds; at 0.66, less tilt, less
   * water, the stone and its flowers still filling the lower half. */
  zoom: { from: 1.6, seconds: 4.2, frame: 0.66 },
  frameOn: [STONE.center[0] - 0.05, STONE.top + 0.05, STONE.center[1] - 0.1] as const,
} as const;

/**
 * THE DESCENT (2026-10-30, the user: scrolling on from the hero, "the
 * camera moves down on the y axis while the hero fades and the page
 * scrolls to the next section"; 2026-10-31: "a stone-focused camera angle
 * … not 100% smooth"). The scene stays where it is while the page scrolls
 * over it (hero.css: the frame is pinned), and the scroll's way through
 * the hero's height (0–1, StageCanvas) takes the camera down:
 *
 *   A CRANE DOWN, THE STONE HELD (camera.ts pose). The camera sinks
 *   `down` metres toward the water and turns, as it goes, so the flowers
 *   on the stone's top (ARRIVAL.frameOn) stay exactly where they stood in
 *   the frame: the stone is the still point, and the world settles round
 *   it — the far shore sinks toward the stone's top, the stone rises
 *   against it, the lake between them closes up. At 0.5 m the camera ends
 *   ~0.14 m over the flowers, looking across the water at the stone. And
 *   the lens closes on it by `push` (6%), about the flowers, the stone
 *   held still across too: the visit's last look is the stone.
 *
 *   Measured at 1440×810: the flowers held to 0.01 px the whole way; the
 *   far shore's waterline comes down ~81 px, settling just over them, the
 *   horizon 96 px; the stone's foot 9 px lower as the lens closes.
 *
 *   IT REPLACED A TILT DOWN (9°, the night before): the world rose
 *   through the frame, the stone with it — nothing held — and the frame
 *   filled with lake, the costliest thing to draw: the GPU's frame ~25%
 *   dearer on the way down (8.7 → 10.7–11 ms at 1440, the AMD integrated
 *   GPU), enough to tip a device near its rung's edge into missed frames —
 *   a shake, the user's "vibration". Held on the stone, the lake shrinks
 *   as the shore comes down: the way down costs less than rest (8.6 →
 *   8.3 → 8.0 ms).
 *
 *   IN STEP WITH THE SCROLL, DONE AS THE LIGHT GOES: linear in the scroll
 *   (a curve would make the scene's speed wander against the page's),
 *   the whole way down by hero/motion.ts DESCENT_FADE.to, where the scene
 *   is gone — eased so that most of it came after the scene was half dark,
 *   it barely read. The follow below is the ease: it gathers from rest.
 *
 *   FOLLOWED, NOT STEPPED (`follow`, e-foldings a second; camera.ts
 *   update, ui/easing.ts approach, exact at any frame length). The scroll
 *   arrives as events, a frame late or early against the engine's own
 *   frames (a wheel through Lenis, a 120 Hz screen drawn every other
 *   frame), and a camera set straight from them moved in uneven steps —
 *   the other half of the shake. Followed on the engine's clock it glides,
 *   ~0.14 s behind the scroll: the weight of a camera on a crane, too
 *   short to read as lag. Back from the dark (the engine parked) it starts
 *   where the scroll is, never gliding there in sight.
 *
 *   THE PHOTOGRAPH'S EYE STAYS (camera.ts `plateShift`, as for the lean
 *   past what it takes): travel tears it where trees stand against the
 *   sky, and shores 40–80 m off moving a few pixels less than they should
 *   is not something an eye can tell; the stone, the water and the fog
 *   are built and move truly. The turn and the lens take the photograph
 *   without tearing.
 *
 * A function of the scroll, not a tween: the scroll is the clock, and a
 * restored scroll position is simply the camera there.
 */
export const DESCENT = {
  down: 0.5,
  push: 0.06,
  follow: FOLLOW.scroll, // the scroll's follow for the whole site (ui/rhythm.ts): the works' cards too
} as const;
