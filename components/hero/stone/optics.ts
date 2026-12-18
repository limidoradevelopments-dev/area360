/**
 * ─── Stone · optics ───
 *
 * The stone standing in the lake: the subject, at DEPTH.subject. Granite,
 * framed and lit to the user's design.
 */

/**
 * THE STONE: a pillar of lake granite standing on the bed of the lake, its
 * top 0.54 m clear of the water — the top of something far longer, whose
 * foot the dark water shows for its first half-metre and then keeps.
 *
 * FRAMED AS THE DESIGN DRAWS IT. Registered off the user's 1200×700 frame —
 * its three top corners and three waterline corners, through the one camera
 * (stage/camera.ts): 1.3 px rms. The design drew it through a lens ~2.2×
 * wider than its photograph's (its edges' vanishing points say so), which
 * no cube standing there could match from this camera (a true cube misses
 * its front corners by ~8 px). So the block is shaped to the frame, as a
 * set is built to its one camera: a diamond in plan, `along` its half-
 * diagonal down the lens's axis, `across` across it — from here, exactly
 * the design's cube; from anywhere else, a long prism, and the camera never
 * goes anywhere else (its lean is centimetres). Its surface, light and
 * weathering are the cube's it plays (shaders/stone.ts), so nothing on it
 * reads as stretched. Set `along` to `across` for a true cube.
 */
export const STONE = {
  /** The plan's centre on the water (x, z), metres. */
  center: [0.098, 10.283] as const,
  /** Half-diagonals of the plan: across the lens's axis, along it. */
  plan: { across: 0.489, along: 1.128 },
  /** Its top above the water, and how far it goes down to the bed. */
  top: 0.543,
  depth: 2.4,
  /**
   * Irradiance, as a share of the full sky light. Fog light is diffuse: each
   * face toward the camera sees a good part of the dome, the one turned to
   * the open lake (`lightSide`) more; that step between the faces is what
   * shows the corner. The top sees most of the dome. Fitted to the design's
   * stone: its lit face ~74 falling to ~60 toward the water, its shaded
   * face ~46 to ~32, its top ~167. Brighter
   * and it reads as lit from within: the monolith it must never be.
   * THE AFTERNOON OVERCAST (stage/optics.ts FILM.paper): the sky is one soft
   * light overhead, so the face away from the open lake gets a little more
   * of it than the design gave — the two faces nearer each other, the top
   * still the brightest. Printed on the afternoon paper: top ~120, faces
   * ~47 and ~37. Since 2026-11-06 the shaded face in the fog's light
   * (below) and the air's glow over the stone (stage/optics.ts FILM.wrap):
   * at 1440 the faces ~49 and ~47, the top ~127 against the fog's ~125.
   */
  /* `top`, `sideToward`: the user's own values, 2026-10-20 (tuner).
   * THE SHADED FACE IN FOG'S LIGHT (2026-11-06, the user: the forest and
   * lake are lit softly by the fog, the stone has dark faces — "it doesn't
   * feel like the same atmospheric light is affecting both"). Inside a fog
   * the light comes from nearly every way at once; what a face misses is
   * only what it looks at that is darker than the fog. Integrated over the
   * dome (a fog sky brighter overhead, as an overcast's is — under the
   * CIE's overcast a wall takes ≤ 40% of what a roof does — the lake
   * mirroring it by Fresnel, the banks as the photograph prints them, a
   * fifth of the fog and less), the two faces take 0.36–0.42 of the top,
   * the shaded one ~0.9 of the other: the near bank it looks at stands in
   * sixty metres of fog itself. At 0.185 it took a third of the lit face's
   * light, the fall of a lit day. Raised to 0.27, half of the lit face's —
   * not the 0.9 fog gives, which lit both faces alike and the corner, the
   * design's cube, went out (tried, 2026-11-06). */
  light: { top: 0.83, sideAway: 0.27, sideToward: 0.555 },
  /** The light's side, as a direction on the water (x, z): the open lake
   *  and its sky lie to the left; the design lights the left face. */
  lightSide: [-1, 0] as const,
  /**
   * The lake under it gives back less light than the sky above: the foot of
   * each face, up to `height` (m), falls toward the water, its light and its
   * sheen alike — to what the water on its side gives back. The face toward
   * the open lake looks onto fog lying on the water and keeps `toward`; the
   * other looks onto the right bank's dark reflections and keeps `away`. The
   * design's faces fall so: the lit one to 0.81 of its top, the shaded one
   * to 0.69.
   */
  /* `toward`: the user's own value, 2026-10-20 (tuner). `away` 0.35 →
   * 0.45 (2026-11-06, with `light.sideAway`): the right bank's reflections
   * it looks onto are as fogged as the bank (sixty metres of it), not
   * black; at 0.35 its foot printed as dark as the trees across the lake
   * (~19 at 1440). Now its lower half ~32 (was ~28); the soaked band at
   * the waterline stays as dark as the wet stone it is. */
  foot: { height: 0.54, away: 0.45, toward: 0.67 },
  /**
   * SHEEN. Granite is a dielectric (reflectance 4% head-on), but weathered
   * it is rough — its feldspar etched, its surface crusted — and its
   * reflection rises toward grazing only to `grazing`. In fog its top still
   * prints near white above its dark faces, mostly from the dome's light;
   * the mist on it gives the rest. `top`, `face`: the share of the full sky
   * light its blurred reflection gathers there — on the top, the fog ahead;
   * on a face, the horizon's fog above and as much dark lake below.
   */
  /* `top`, `face`: the user's own values, 2026-10-20 (tuner). */
  sheen: { headOn: 0.04, grazing: 0.15, top: 1.19, face: 0.1 },
  /**
   * AT EVENING (2026-11-26, stage/optics.ts FILM.evening; the user: "the
   * middle monolith needs to catch the light … a part of this environment
   * rather than a different element"). Multipliers on the afternoon's light
   * above (and on the tuner's), taken as far as the evening is. At dusk the
   * light left is a band low over the lake, down the channel behind the
   * stone and to the open water's side; the zenith over it has gone dark.
   * So the stone is lit as a thing backlit by the last of the sky:
   *   `sheenTop`  the top is wet with the drizzle (weather/), and a wet
   *               stone at the grazing angle it is seen at mirrors the
   *               band over the horizon — the brightest light left — so its
   *               sheen gathers more of it. Through the dusk paper alone the
   *               top printed ~83, a grey card under the water behind it
   *               (~109). At ×2.7 it printed ~123, above the water, and the
   *               user found it "too much … match this to the environment";
   *               at ×1.6 ~100 against the water's ~114: lit as the water
   *               round it is, a little under it, as a rough wet stone is
   *               beside a mirror.
   *   `top`       its dome dimmer overhead, as the sky darkens (a tenth)
   *   `toward`    the face toward the open water takes the low light across
   *               the lake, ~33 against the other face's ~27 (through the
   *               dusk paper alone 30 and 28: one dark slab, the corner
   *               lost). The face away keeps its fog light (2026-11-06).
   * Measured at 1920 on High (the scene alone, no words over it).
   */
  evening: { sheenTop: 1.6, top: 0.9, toward: 1.5 },
  /**
   * THE GRANITE, at its true size (m), on a stone ~10 m away: one pixel of
   * a 1200×700 frame covers 6 mm of it, one of a 4K frame 2 mm. Each pattern
   * fades as it falls under a pixel, so it never aliases and resolves as the
   * screen sharpens. `cloud`: the slow variation across the block (two
   * octaves); `fleck`: its dark crystals (biotite, hornblende) in a ground
   * whose feldspar weather has whitened, about a fifth of its area; `fine`:
   * the grain of the ground itself.
   */
  /* The amounts raised 2026-10-20 (the user: "the stone's details are not
   * noticeable"): under the print's pressed darks its grain read as a
   * smooth grey; with these and the lichen and pits below, its face's fine
   * contrast is the user's reference's (reference-3.webp: 12.2 levels of
   * high-pass, ours 11.1 → 12.2), its tone as it was (~57).
   * THE FLECKS BLENDED IN (2026-10-29, the user: "blend this black pattern
   * to it a bit and make it real"): read through the lattice noise that
   * replaced the hash that day, the flecks at 0.85 printed as a pepper of
   * near-black dots over every face. Now half as dark, soft-edged and
   * clustered (shaders/stone.ts granite), and the face's detail carried by
   * its relief, sparser pits and its lichen's crust instead. */
  granite: {
    cloud: 0.3,
    cloudAmount: 0.32,
    fleck: 0.006,
    fleckAmount: 0.55,
    fine: 0.0024,
    fineAmount: 0.5,
  },
  /**
   * WEATHERED, AS THE SHORE'S ROCKS ARE. What makes a stone belong to a
   * lake is the lake written on it, the same as on the pale granite at the
   * photograph's left shore:
   *   `edge`     the radius its arrises are rounded to (m), in its
   *              outline as in its light; 0, the sharp block
   *   `lichen`   crustose lichen on what stays dry — pale grey rosettes
   *              (`size` m, `cover` of the top; the faces half as much,
   *              thinning toward the water) and a few dark ones; `pale`,
   *              `dark`: their tone against the stone's
   *   `runs`     dark streaks where rain runs off the top and down the
   *              faces, strongest under the edge
   */
  /* SHARP since 2026-11-05 (the user: both stones' edges and joints sharp;
   * it was 0.04, rounded by frost and water). At 0 the block is met by one
   * exact ray–box test and the rounded march is not compiled
   * (shaders/stone.ts hitStoneRound); the cloth and the flowers lie on the
   * sharp block too (bloom/shape.ts), and the 404's stone is this one. */
  edge: 0,
  /**
   * NOTHING IS CUT TRUE (2026-11-28, the user: the monolith "perfect", a
   * subtle imperfection "to add a little bit of tension … a subtle
   * smoothness"). A block left in a lake does not keep a mason's arris:
   * weathering attacks an edge from two sides and a corner from three, so
   * they round first (spheroidal weathering: the reason boulders end up
   * round), and unevenly, as the grain lets go a crystal here and holds
   * there. So its arrises are EASED in the light, never in the outline —
   * `least` to `most` metres of radius, wandering along each edge over
   * `over` metres (shaders/stone.ts stoneEased): at 10 m a centimetre is
   * ~2.6 px at 1920, a band under the top's edge that turns up into the
   * dome's light and a vertical corner that rolls from one face's tone into
   * the other's instead of stepping. The outline stays the sharp block's
   * (a centimetre's radius cuts it by 3 mm, under a pixel there), so the
   * flowers, the cloth, the rings and the ripples still meet it as drawn.
   * And no face is dead flat (`bow`, radians: the largest tilt of a face's
   * broad undulation, `size` metres across; the top a quarter of it, seen
   * at ~4° its sheen would swing with a face's), its light drifting by a
   * few percent across it, as a dressed stone's does. The hero's only: the
   * 404 sets its `stoneEase` param to 0, its ruin as sharp as the user
   * asked on 2026-11-05.
   */
  ease: { least: 0.004, most: 0.013, over: 0.22, bow: 0.03, size: 0.35 },
  /* `dark` 0.5 → 0.65 (2026-10-29): the dark rosettes read as black
   * blotches beside the flecks; a dark lichen is a shade under the stone. */
  lichen: { size: 0.09, cover: 0.34, pale: 1.7, dark: 0.65 },
  runs: 0.18,
  /**
   * WEAR, sized to what a pixel can hold at 10 m (6 mm on a 1200×700 frame,
   * 2 mm at 4K). `polish`: how unevenly rough it is, as a share — smoother
   * patches and rougher, seen in how the top takes the fog's light; `chip`:
   * the deepest flake frost has taken off an edge (m), and `chipTone`, the
   * fresh granite under the weathered skin; `pits`: how dark the pits are
   * where a crystal fell out.
   */
  /* `pits` 0.7 → 0.6 (2026-10-29), with the pits larger and sparser. */
  wear: { polish: 0.45, chip: 0.03, chipTone: 1.3, pits: 0.6 },
  /**
   * THE WATER'S MARK. Lakes rise and fall with the seasons, and every rock
   * on a northern shore carries a band where the water stands half the year:
   * dark with algae and the stain of peat, its top level and ragged, darker
   * toward the water (`stain`: height, darkening). The last few centimetres
   * are soaked (`wet`): darker still, and glossier all the way down the
   * band, as a wet stone is. Under the water the stone is coated (`under`:
   * its darkening) and lit by what light reaches down through the lake
   * (water/optics.ts WATER.clarity).
   */
  stain: { height: 0.2, darkening: 0.62 },
  wet: { height: 0.025, darkening: 0.55 },
  under: 0.75,
  /** The meniscus: how high the water climbs the stone (m), and the share
   *  of the sky light its curve mirrors. Faint, and broken as the lake lifts
   *  and drops along the waterline: at the 0.45 first tried it read as a
   *  white border drawn round the stone's foot. */
  meniscus: { height: 0.004, sky: 0.15 },
} as const;
