/**
 * ─── Stone · in GLSL ───
 *
 * An analytic block: a ray–box intersection in the block's own frame, so its
 * parallax, its waterline, its reflection and its foot under the water are
 * exact 3D for free. Its plan (stone/optics.ts STONE), scaled by its
 * half-diagonals and turned 45°, is a square, and the block an ordinary box.
 * The map is affine, so a ray's parameter is the same in both. Its edges are
 * SHARP since 2026-11-05 (the user's word; stone/optics.ts STONE.edge 0):
 * the box's own entry is the hit. Given a radius, the ray is marched from
 * that entry onto the rounded box inside it.
 *
 * WEATHERED LAKE GRANITE, shaded as a cube turned 45°: the grain at its true
 * scale, lit by the fog's dome, rough and unevenly so, chipped along its
 * edges and pitted, lichen where it stays dry, rain's runs down its faces,
 * the lake's stain band above the waterline growing glossier toward it, a
 * soaked last few centimetres and a broken meniscus — and under the water,
 * its coated foot, lit by what light reaches down through the lake.
 *
 * Its noise is cheap value noise, not simplex: the block is a few percent of
 * the frame, but a compiler that flattens branches would run simplex for
 * every pixel of it anyway. Its lattice is a texture since 2026-10-29
 * (stone/noise.ts: the hash before it drew a weave of dashes over the
 * faces).
 */

import { STONE_NOISE_SIZE } from "../noise";
import { STONE } from "../optics";

/* The rounded march (hitStoneRound), compiled only when the arrises are
   rounded at all (STONE.edge > 0). Sharp, the box's entry is the hit and
   its face's normal the normal: nothing to march. */
const ROUND_MARCH = STONE.edge > 0
  ? /* glsl */ `
  /* A miss, or a ray from inside it (hitStone): nothing to round. */
  if (t <= 1e-3) return t;
  /* In plan units the box is the same size every way, so its rounding is
     round: the height is scaled to them. */
  float k = 1.0 / uStonePlan.z;
  vec3 o = toStone(origin);
  vec3 d = dirToStone(ray);
  o.y *= k;
  d.y *= k;
  vec3 b = vec3(STONE_HALF_SIDE, 0.5 * (uStoneSpan.y - uStoneSpan.x) * k, STONE_HALF_SIDE);
  float r = uStoneWeather.x * k;
  float len = length(d);
  float s = 1.0;
  for (int i = 0; i < 8; i++) {
    s = stoneRounded(o + d * t, b, r);
    if (s < 1e-4) break;
    t += s / len;
  }
  if (s > 1e-3) return -1.0;
  vec3 p = o + d * t;
  vec3 q = max(abs(p) - b + r, 0.0);
  normal = dot(q, q) > 1e-12 ? sign(p) * normalize(q) : normal;
  local = vec3(p.x, p.y / k, p.z);`
  : "";

/* E[smoothstep(0.15, 0.8, n) · cluster] over the lattice's value noise
   (measured, 2·10⁶ samples, the cluster read at an eighth of the fleck's
   frequency as granite() reads it): the flecks' mean, taken out so they
   darken nothing on average. */
const FLECK_MEAN = 0.0995;

/* The faces' relief (shadeStone): the size of its rises (m), the step its
   slope is read over (m), and how much of the light a slope gains or loses
   (a share per unit of the noise's step: ±~8% on the steepest). */
const RELIEF = { size: "0.05", step: "0.015", amount: "0.16" } as const;

/* A face's lichen against the top's (shadeStone): its pattern this many
   times finer (rosettes ~5 cm, not 9), and its tone this share of the way
   from the stone's own to the top's lichen. */
const LICHEN_FACE = { scale: "1.8", tone: "0.75" } as const;

/**
 * The block's shape alone — where a ray meets it — for the programs that
 * only need to know what it hides (bloom/: the plant's pass). The rest of
 * the stone (STONE_GLSL) begins with this.
 */
export const STONE_SHAPE_GLSL = /* glsl */ `
/* the plan: centre (x, z), half-diagonal across the lens's axis, along it */
uniform vec4 uStonePlan;
/* its foot and top above the water (m) */
uniform vec2 uStoneSpan;
/* weathering: the arrises' radius (m), the runs, lichen size (m) and its
   cover of the top */
uniform vec4 uStoneWeather;

/* THE TURN (stage/motion.ts TURN, the camera frame's \`turn\`): how far the
   stone stands turned about its upright axis, as (sin, 1 − cos) — zero, the
   rest, in any program that never sets it (the 404's). It turns in the
   plan's own square (the cube the stretched diamond plays: stone/optics.ts
   STONE), so from this lens it reads as the design's cube turning, never
   as the long prism it is. */
uniform vec2 uStoneTurn;

/* Half the side of the plan's square in the block's frame. */
const float STONE_HALF_SIDE = 0.70710678;

float stoneMid() {
  return 0.5 * (uStoneSpan.x + uStoneSpan.y);
}

/* A point or direction on the water's plane, relative to the plan's centre
   (m), turned by \`turn\` from the stone at rest to as it stands; and back.
   A turn in the plan's square, carried through its stretch: linear, so a
   ray's parameter, a line's straightness and a plane's incidence all hold. */
vec2 stoneTurnXZ(vec2 q, vec2 turn) {
  /* At rest, exactly as it was (the 404's, and the hero's without a lean):
     the stretch's divide and multiply would move a bit here and there. */
  if (turn.x == 0.0 && turn.y == 0.0) return q;
  vec2 n = q / uStonePlan.zw;
  float c = 1.0 - turn.y;
  return vec2(n.x * c + n.y * turn.x, n.y * c - n.x * turn.x) * uStonePlan.zw;
}

vec2 stoneUnturnXZ(vec2 q, vec2 turn) {
  if (turn.x == 0.0 && turn.y == 0.0) return q;
  vec2 n = q / uStonePlan.zw;
  float c = 1.0 - turn.y;
  return vec2(n.x * c - n.y * turn.x, n.y * c + n.x * turn.x) * uStonePlan.zw;
}

/* A NORMAL (or a gradient) turned with the stone: through the turn's
   inverse transpose, the stretch's inverse round the turn — a line's
   normal stays square to it however the plan stretches. */
vec2 stoneTurnNormalXZ(vec2 v, vec2 turn) {
  if (turn.x == 0.0 && turn.y == 0.0) return v;
  vec2 m = v * uStonePlan.zw;
  float c = 1.0 - turn.y;
  return vec2(m.x * c + m.y * turn.x, m.y * c - m.x * turn.x) / uStonePlan.zw;
}

/* World → the block's frame AT REST: (P, y, Q), the plan a square of
   half-side 1/√2, the turn taken off first — so every hit, normal and grain
   is the stone's own and turns with it. A direction maps the same way,
   without the offset. */
vec3 dirToStone(vec3 d) {
  /* Turned back in the plan's square itself: at rest (cos 1, sin 0) every
     product is exact, so the rest is the rest to the bit. */
  vec2 s = d.xz / uStonePlan.zw;
  float c = 1.0 - uStoneTurn.y;
  s = vec2(s.x * c - s.y * uStoneTurn.x, s.y * c + s.x * uStoneTurn.x);
  return vec3((s.x + s.y) * STONE_HALF_SIDE, d.y, (s.y - s.x) * STONE_HALF_SIDE);
}

vec3 toStone(vec3 p) {
  return dirToStone(p - vec3(uStonePlan.x, stoneMid(), uStonePlan.y));
}

/* Entry point of a ray (origin + ray·t) into the sharp block: t, or −1 for
   a miss. \`local\` is the hit in the block's frame, \`normal\` its face's
   normal there. */
float hitStone(vec3 origin, vec3 ray, out vec3 local, out vec3 normal) {
  vec3 o = toStone(origin);
  vec3 d = dirToStone(ray);
  /* No axis of a ray is ever exactly zero here, but a division by zero is
     undefined in GLSL ES; nudge it rather than trust the hardware. */
  d += vec3(1e-7) * (1.0 - abs(sign(d)));
  vec3 half_ = vec3(STONE_HALF_SIDE, 0.5 * (uStoneSpan.y - uStoneSpan.x), STONE_HALF_SIDE);
  vec3 t0 = (-half_ - o) / d;
  vec3 t1 = (half_ - o) / d;
  vec3 tmin = min(t0, t1);
  vec3 tmax = max(t0, t1);
  float tn = max(max(tmin.x, tmin.y), tmin.z);
  float tf = min(min(tmax.x, tmax.y), tmax.z);
  local = o + d * tn;
  normal = vec3(0.0, 1.0, 0.0);
  if (tf < tn || tf <= 0.0) return -1.0;
  /* A ray from inside: a reflection off the water right at the waterline,
     where a pixel's centre meets the lake just behind the face. It sees the
     face it starts on, not the fog beyond the stone. */
  if (tn <= 0.0) {
    local = o;
    normal = abs(o.x) > abs(o.z) ? vec3(sign(o.x), 0.0, 0.0) : vec3(0.0, 0.0, sign(o.z));
    return 1e-4;
  }
  if (tn == tmin.x) normal = vec3(-sign(d.x), 0.0, 0.0);
  else if (tn == tmin.y) normal = vec3(0.0, -sign(d.y), 0.0);
  else normal = vec3(0.0, 0.0, -sign(d.z));
  return tn;
}

/* The rounded block's distance, in plan units (P, Y, Q all in metres of the
   cube over its half-diagonal): a box of half-size \`b\` with edges of radius
   \`r\`. */
float stoneRounded(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}

/* Where a ray meets the block AS THE CAMERA SEES IT: t, or −1. Sharp
   (STONE.edge 0), the box's own entry. Rounded, it is marched from that
   entry onto the rounded box inside it; a ray that only grazes a rounded-off
   edge never arrives, and misses; \`normal\` is then the rounded surface's,
   in the block's frame. */
float hitStoneRound(vec3 origin, vec3 ray, out vec3 local, out vec3 normal) {
  float t = hitStone(origin, ray, local, normal);${ROUND_MARCH}
  return t;
}

/* Whether a ray passes within \`grow\` metres of the block above the water
   (a slab test on that part, grown by it): cheap, so the pixels far from
   it skip the rest. */
bool nearStone(vec3 origin, vec3 ray, float grow) {
  vec3 o = toStone(origin);
  o.y = origin.y - 0.5 * uStoneSpan.y;
  vec3 d = dirToStone(ray);
  d += vec3(1e-7) * (1.0 - abs(sign(d)));
  /* Grown in the plan's units by its narrower half-diagonal: generous. */
  vec3 half_ = vec3(STONE_HALF_SIDE, 0.5 * uStoneSpan.y, STONE_HALF_SIDE)
             + grow * vec3(1.0 / uStonePlan.z, 1.0, 1.0 / uStonePlan.z);
  vec3 t0 = (-half_ - o) / d;
  vec3 t1 = (half_ - o) / d;
  vec3 tmin = min(t0, t1);
  vec3 tmax = max(t0, t1);
  return min(min(tmax.x, tmax.y), tmax.z) >= max(max(max(tmin.x, tmin.y), tmin.z), 0.0);
}
`;

export const STONE_GLSL = /* glsl */ `
${STONE_SHAPE_GLSL}
/* granite reflectance (linear) */
uniform vec3 uStoneAlbedo;
/* irradiance share: the top, a face turned from the light, one turned to it */
uniform vec3 uStoneLight;
/* the light's side, as a direction on the water (x, z) */
uniform vec2 uLightSide;
/* the foot's shade: up to this height (m), down to this share on the face
   turned from the light, on the face turned to it */
uniform vec3 uStoneFoot;
/* sheen: reflectance head-on, at grazing; the share of the sky light its
   reflection gathers on the top, on a face */
uniform vec4 uStoneSheen;
/* granite: cloud size (m) and amount, fleck size (m) and amount */
uniform vec4 uStoneGrain;
/* granite: fine grain size (m) and amount */
uniform vec2 uStoneFine;
/* lichen tone against the stone's: the pale, the dark */
uniform vec2 uStoneLichen;
/* wear: how unevenly rough (share), the deepest chip (m) and a chip's tone,
   the pits' darkening */
uniform vec4 uStoneWear;
/* the lake's stain band height (m) and darkening, the soaked line's height
   (m) and darkening */
uniform vec4 uStoneWater;
/* its arrises eased (stone/optics.ts STONE.ease): their least and most
   radius (m), the length (m) the radius wanders over, the faces' bow
   (rad); all 0, the sharp block's light (the 404's) */
uniform vec4 uStoneEase;
/* the coat on it under the water: its darkening */
uniform float uStoneUnder;
/* the meniscus: its height (m), and the share of the sky light it mirrors */
uniform vec2 uStoneMeniscus;
/* the stone's centre plane (DEPTH.subject, m): where the near fog ends */
uniform float uSubjectDepth;
/* its noise's lattice: a random value a cell (stone/noise.ts) */
uniform sampler2D uStoneNoise;

/* Distance (m) from a point on the water (x, z) to the stone's waterline —
   its diamond plan — and the unit direction away from it there. */
float stoneWaterline(vec2 xz, out vec2 away) {
  vec2 b = uStonePlan.zw;
  /* Measured on the stone at rest (its diamond), then the way out carried
     back to the water as it stands (stoneTurnNormalXZ). */
  vec2 p = stoneUnturnXZ(xz - uStonePlan.xy, uStoneTurn);
  vec2 q = abs(p);
  /* The nearest point of the diamond's edge in this quadrant, clamped to
     the edge between its corners (b.x, 0) and (0, b.y). */
  vec2 edge = vec2(-b.x, b.y);
  float h = clamp(dot(q - vec2(b.x, 0.0), edge) / dot(edge, edge), 0.0, 1.0);
  vec2 to = q - (vec2(b.x, 0.0) + edge * h);
  float d = length(to);
  away = d > 1e-5 ? to / d * sign(p + 1e-9) : normalize(vec2(b.y, b.x));
  if (uStoneTurn.x != 0.0 || uStoneTurn.y != 0.0) away = normalize(stoneTurnNormalXZ(away, uStoneTurn));
  return d;
}

/* Value noise, −1…1: a smooth random field from its lattice's corners
   (stone/noise.ts). One filtered read: placed at the cell's corner plus the
   smoothstep's weights, the bilinear filter blends the four corners by
   exactly them. The cell is taken round the lattice first, so the read's
   coordinate stays small and exact however far out \`p\` is. */
float stoneNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = p - i;
  vec2 w = f * f * (3.0 - 2.0 * f);
  vec2 at = (mod(i, ${STONE_NOISE_SIZE}.0) + w + 0.5) / ${STONE_NOISE_SIZE}.0;
  return textureLod(uStoneNoise, at, 0.0).r * 2.0 - 1.0;
}

/* How much of a pattern of \`size\` (m) a pixel covering \`footprint\` (m)
   still shows: all of it at four pixels a cycle, none under one. */
float stoneResolved(float size, float footprint) {
  return 1.0 - smoothstep(0.5 * size, 2.0 * size, footprint);
}

/* The granite's reflectance at \`st\` (m on the cube's face), as a multiple
   of its mean.
   THE DARK CRYSTALS BLENDED INTO THE GROUND (2026-10-29, the user: "blend
   this black pattern to it"). Cut out of the noise at a hard threshold and
   darkened by 85%, every fleck printed near black on the same density
   everywhere: at 1080p a pepper of black dots stamped over the faces, not
   crystals in a stone. Now each fades in over most of the noise's range
   (a crystal half-weathered is half as dark) and they CLUSTER, as a
   granite's mafic minerals do — thick in some places, sparse between, on
   a ~5 cm patch read at an eighth of their frequency. */
float granite(vec2 st, float footprint) {
  float cloud = 0.65 * stoneNoise(st / uStoneGrain.x) + 0.35 * stoneNoise(st * 2.7 / uStoneGrain.x + 3.1);
  float a = 1.0 + uStoneGrain.y * cloud * stoneResolved(uStoneGrain.x, footprint);
  float cluster = 0.6 + 0.4 * stoneNoise(st / (8.0 * uStoneGrain.z) + 61.0);
  float fleck = smoothstep(0.15, 0.8, stoneNoise(st / uStoneGrain.z + 11.3)) * cluster - ${FLECK_MEAN};
  a *= 1.0 - uStoneGrain.w * fleck * stoneResolved(uStoneGrain.z, footprint);
  a *= 1.0 + uStoneFine.y * stoneNoise(st / uStoneFine.x + 27.1) * stoneResolved(uStoneFine.x, footprint);
  return a;
}

/* Crustose lichen at \`st\` (m) where the stone is \`dry\` (0–1), as a
   multiple of the stone's tone: pale rosettes, a few dark ones. Patches
   cover about \`dry\` × the top's cover; the threshold on the noise is set
   from that cover (the noise's spread is ~0.29). */
float lichen(vec2 st, float dry, float footprint) {
  if (dry <= 0.0) return 1.0;
  vec2 q = st / uStoneWeather.z;
  float n = 0.6 * stoneNoise(q) + 0.3 * stoneNoise(q * 2.3 + 5.7) + 0.1 * stoneNoise(q * 5.1 + 1.3);
  float edge = 0.06 + footprint / uStoneWeather.z;
  /* A CRUST, NOT A STAIN. A rosette is a crust of small granules (its
     areoles), and its margin is where they thin out: read once, they break
     the patch's edge into them and crack its face. With a soft edge and a
     faint crackle only, the patches read as smudges of grey paint. */
  float areoles = stoneNoise(q * 9.0) * stoneResolved(uStoneWeather.z / 9.0, footprint);
  float pale = smoothstep(0.0, edge, n + 0.16 * areoles - 0.29 * (1.4 - 3.0 * uStoneWeather.w * dry));
  float d = 0.6 * stoneNoise(q * 1.7 + 41.0) + 0.4 * stoneNoise(q * 4.3 + 9.0);
  float dark = smoothstep(0.0, edge, d - 0.29 * (1.4 - 0.25 * uStoneWeather.w * dry)) * (1.0 - pale);
  float tone = uStoneLichen.x * (1.0 + 0.3 * areoles);
  return mix(mix(1.0, tone, pale), uStoneLichen.y, dark);
}

/* THE ARRISES EASED (stone/optics.ts STONE.ease). The sine of the turn a
   fillet of radius \`r\` gives the normal at \`d\` (m) from its sharp edge —
   all the way at the edge, none a radius in — seen through a pixel \`w\`
   (m) wide: where the pixel is wider than the fillet, only the fillet's
   share of it, so an arris finer than a pixel draws no line of its own. */
float stoneFillet(float d, float r, float w) {
  float reach = max(r, w);
  return clamp(1.0 - d / reach, 0.0, 0.97) * (r / reach);
}

/* An edge's radius (m) where it is, \`along\` it: wandering between the
   least and the most over \`uStoneEase.z\` m. \`key\` is the edge's own, the
   same from both faces that meet on it, so it rounds as one. */
float stoneArris(float along, float key) {
  return mix(uStoneEase.x, uStoneEase.y, 0.5 + 0.5 * stoneNoise(vec2(along / uStoneEase.z, key)));
}

/* The normal at a hit, in the block's frame, as the worn block has it:
   turned toward each near edge's neighbour within that edge's radius (the
   tangent of a fillet's turn added along it, so at a corner the two
   meet), and bowed with its face. \`key\` the face's (shadeStone \`face\`),
   \`across\` and \`height\` where on it (m), \`spread\` a pixel's width
   there. Off (the 404's), the face's own normal, untouched.
   ONLY WHERE THE STONE IS SEEN (STONE_WORN, defined by the stone's own view,
   shaders/slots.ts STONE_VIEW_FRAG): in its reflection, broken and blurred
   by the lake, a centimetre of arris is nothing, and compiled into every
   program that shades the stone it cost ~10% of their cold compile (FXC,
   measured on all six in the page, alternated). Elsewhere it is the face's
   normal, as the block's light was before. */
vec3 stoneEased(vec3 normal, vec3 local, bool top, float key, float across, float height, float spread) {
#ifndef STONE_WORN
  return normal;
#else
  if (uStoneEase.y <= 0.0) return normal;
  float side = STONE_HALF_SIDE * uStonePlan.z;
  vec3 n = normal;
  vec2 at;
  vec3 u;
  vec3 v;
  if (top) {
    /* Toward ±P and ±Q, the edges of the faces that way, keyed as those
       faces key them (±1, ±2), read along as they read them. */
    vec2 m = local.xz * uStonePlan.z;
    vec2 s = sign(local.xz);
    float fp = stoneFillet(side - abs(m.x), stoneArris(m.y, 5.3 * s.x), spread);
    float fq = stoneFillet(side - abs(m.y), stoneArris(m.x, 10.6 * s.y), spread);
    n += vec3(s.x, 0.0, 0.0) * fp * inversesqrt(1.0 - fp * fp)
       + vec3(0.0, 0.0, s.y) * fq * inversesqrt(1.0 - fq * fq);
    at = m;
    u = vec3(1.0, 0.0, 0.0);
    v = vec3(0.0, 0.0, 1.0);
  } else {
    /* The upright arris to the neighbouring face, keyed by its corner's
       quarter; and the top's arris, keyed by this face. */
    bool onP = abs(normal.x) > 0.5;
    vec3 beside = onP ? vec3(0.0, 0.0, sign(local.z)) : vec3(sign(local.x), 0.0, 0.0);
    float corner = 7.0 + 1.3 * sign(local.x) + 2.9 * sign(local.z);
    float fs = stoneFillet(side - abs(across), stoneArris(height, corner), spread);
    float ft = stoneFillet(uStoneSpan.y - height, stoneArris(across, 5.3 * key), spread);
    n += beside * fs * inversesqrt(1.0 - fs * fs) + vec3(0.0, 1.0, 0.0) * ft * inversesqrt(1.0 - ft * ft);
    at = vec2(across, height);
    u = onP ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
    v = vec3(0.0, 1.0, 0.0);
  }
  /* The bow: the slope of a broad undulation, its steepest \`uStoneEase.w\`
     (rad; the top a quarter of it). Value noise climbs at most ~1.5 a cell. */
  vec2 p = at / ${STONE.ease.size} + 131.0 + 3.7 * key;
  float h0 = stoneNoise(p);
  float hu = stoneNoise(p + vec2(0.3, 0.0));
  float hv = stoneNoise(p + vec2(0.0, 0.3));
  float bow = uStoneEase.w * (top ? 0.25 : 1.0) / (0.3 * 1.5);
  n -= (u * (hu - h0) + v * (hv - h0)) * bow;
  return normalize(n);
#endif
}

/* A direction in the block's frame → the cube's: the plan's square turned
   back by 45°. */
vec3 cubeDirection(vec3 v) {
  return normalize(vec3((v.x - v.z) * STONE_HALF_SIDE, v.y, (v.x + v.z) * STONE_HALF_SIDE));
}

/* The face a normal in the block's frame belongs to: its largest axis. */
vec3 stoneFace(vec3 n) {
  vec3 a = abs(n);
  if (a.y >= a.x && a.y >= a.z) return vec3(0.0, sign(n.y), 0.0);
  return a.x >= a.z ? vec3(sign(n.x), 0.0, 0.0) : vec3(0.0, 0.0, sign(n.z));
}

/* Irradiance share for a normal: the dome's by how far it turns up, a
   side's by which way it faces the light. */
float stoneIrradiance(vec3 n) {
  vec2 level = n.xz / max(length(n.xz), 1e-4);
  float side = mix(uStoneLight.y, uStoneLight.z, dot(level, uLightSide) * 0.5 + 0.5);
  return mix(side, uStoneLight.x, max(n.y, 0.0));
}

/* On a side face, in metres of the cube: how far across it. */
float stoneAcross(vec3 local, vec3 face) {
  return (abs(face.x) > 0.5 ? local.z : local.x) * uStonePlan.z;
}

/* Radiance of the block at a hit, lit by \`sky\` (the full sky light):
   \`world\` the hit, \`local\` and \`normal\` it in the block's frame (the
   rounded surface's normal), \`view\` the ray's direction, \`footprint\` the
   pixel's width there (m). */
vec3 shadeStone(vec3 world, vec3 local, vec3 normal, vec3 view, float footprint, vec3 sky) {
  float height = world.y;
  vec3 facing = stoneFace(normal);
  bool top = facing.y > 0.5;
  /* The face's own normal; the worn surface's (\`bent\`, below): on an edge
     the light turns with the stone, catching the dome a little before the
     top does. */
  vec3 n = cubeDirection(facing);
  float across = stoneAcross(local, facing);
  float face = facing.x + 2.0 * facing.z + 3.0 * facing.y;
  vec2 st = (top ? local.xz * uStonePlan.z : vec2(across, height)) + face * 7.31;
  float cosView = max(dot(n, -view), 0.05);
  /* A pixel's width along the surface, foreshortened — AS FAR AS IT IS
     (2026-11-26). The top is seen at ~4°: a pixel there spans ~10 cm of it
     front to back and a few millimetres across. Held to 4× (the clamp was
     0.25), every grain, fleck and lichen margin finer than that was sampled
     once a pixel down the top and printed as horizontal streaks, a stretched
     texture. Filtered to the true reach, the top keeps only what a pixel
     can hold there; across it, its pixels are finer than any grain anyway. */
  float spread = footprint / cosView;
  vec3 bent = cubeDirection(stoneEased(normal, local, top, face, across, height, spread));

  /* How far to the nearest edge (m), and where along it. */
  float toEdge;
  float alongEdge;
  if (top) {
    bool p = abs(local.x) > abs(local.z);
    toEdge = (STONE_HALF_SIDE - max(abs(local.x), abs(local.z))) * uStonePlan.z;
    alongEdge = (p ? local.z : local.x) * uStonePlan.z;
  } else {
    float toSide = STONE_HALF_SIDE * uStonePlan.z - abs(across);
    float toTop = uStoneSpan.y - height;
    toEdge = min(toSide, toTop);
    alongEdge = toSide < toTop ? height : across;
  }

  float albedo = granite(st, spread);
  float irradiance = stoneIrradiance(bent);
  /* RELIEF (2026-10-29, the user: "make it real a bit"). A weathered face
     is never sawn flat: it undulates over a few centimetres, and under a
     light from above each rise takes a little more of the dome on its
     upper slope and a little less under it. Read as the height's step up
     the face, against the light alone (the reflectance keeps its grain):
     what makes a face read as stone and not as a print laid on a box.
     Faces only: the top looks at the dome either way. */
  if (!top) {
    float h0 = stoneNoise(st / ${RELIEF.size} + 71.0);
    float h1 = stoneNoise((st + vec2(0.0, ${RELIEF.step})) / ${RELIEF.size} + 71.0);
    irradiance *= 1.0 - ${RELIEF.amount} * (h1 - h0) * stoneResolved(${RELIEF.size}, spread);
  }
  /* WEAR. Chips along the edges, where frost and ice took a flake: fresh
     granite under the weathered skin, paler and rougher, a few centimetres
     deep at most, here and there. Pits in the faces, where a crystal fell
     out: about a centimetre, sparse — at 7 mm and denser they were one more
     pepper of dark pixels over the flecks. */
  float chipDepth = uStoneWear.y * smoothstep(0.35, 0.85, stoneNoise(vec2(alongEdge * 22.0, face * 4.7)));
  float chip = 1.0 - smoothstep(0.6 * chipDepth, chipDepth, toEdge);
  albedo *= mix(1.0, uStoneWear.z, chip);
  float pit = smoothstep(0.62, 0.84, stoneNoise(st / 0.011 + 51.0)) * stoneResolved(0.011, spread);
  albedo *= 1.0 - uStoneWear.w * pit;

  float soaked = 0.0;
  float wet = 0.0;
  float toward = dot(n.xz, uLightSide) * 0.5 + 0.5;
  /* The lake's stain line, on a face: a band where the water stands half the
     year, its top level and ragged, with tongues where it ran down. */
  float line = uStoneWater.x + 0.02 * stoneNoise(vec2(across * 6.0, face * 3.1))
             + 0.03 * max(stoneNoise(vec2(across * 37.0, face * 1.7)), 0.0);
  /* The lichen: on the top where frost has not chipped it; on a face above
     the stain, half the top's and thinning toward it. ONE CALL for both: a
     GPU program has no calls, each is a copy (stage/shaders/scene.ts, the
     top), and the lichen is six noises. */
  /* SMALLER AND QUIETER ON A FACE (2026-11-26, the user: the stone's
     quality "not good" close up). At the top's size and tone, a face's
     lichen printed as amorphous pale blotches a third of a face high — the
     camouflage of a painted box, the strongest thing on it. A wall gets
     less light and less of a lichen's year than a top: its rosettes are
     smaller (the pattern \`LICHEN_FACE.scale\` finer, its footprint with it)
     and nearer the stone's own tone (\`LICHEN_FACE.tone\` of the way). */
  float lichenScale = top ? 1.0 : ${LICHEN_FACE.scale};
  float tone = lichen(st * lichenScale,
                      top ? 1.0 - chip : (1.0 - chip) * 0.5 * smoothstep(line + 0.02, uStoneSpan.y - 0.05, height),
                      spread * lichenScale);
  if (top) {
    albedo *= tone;
  } else {
    tone = mix(1.0, tone, ${LICHEN_FACE.tone});
    /* The stain: its grain drowned, darker and glossier toward the water. */
    float stain = 1.0 - smoothstep(line - 0.04, line + 0.01, height);
    float deep = clamp(height / max(line, 0.01), 0.0, 1.0);
    albedo = mix(albedo, 1.0, 0.4 * stain) * mix(1.0, uStoneWater.y * mix(0.8, 1.2, deep), stain);
    soaked = 1.0 - smoothstep(uStoneWater.z - 0.01, uStoneWater.z + 0.01, height);
    albedo *= mix(1.0, uStoneWater.w, soaked);
    wet = max(soaked, 0.5 * stain * (1.0 - deep));
    albedo *= tone;
    /* Rain's runs, off the top's edge and down the faces: dark streaks,
       fast across, slow down, strongest under the edge. */
    float runs = smoothstep(0.1, 0.8, stoneNoise(vec2(across * 9.0 + face * 3.0, height * 0.6)))
               * (0.4 + 0.6 * exp(-(uStoneSpan.y - height) / 0.2));
    albedo *= 1.0 - uStoneWeather.y * runs * (1.0 - stain);
  }

  /* The sheen: rising toward grazing — unevenly, as weathering leaves a
     stone smoother here and rougher there, rougher still in a chip — and
     toward a mirror's where the lake has wetted it. */
  float polish = clamp(1.0 + uStoneWear.x * stoneNoise(st / 0.14 + 3.3), 0.2, 2.0) * (1.0 - 0.6 * chip);
  float grazing = mix(uStoneSheen.y * polish, 1.0, wet);
  float m = 1.0 - max(dot(bent, -view), 0.05);
  float sheen = uStoneSheen.x + (grazing - uStoneSheen.x) * m * m * m * m * m;
  vec3 c = (uStoneAlbedo * albedo * irradiance * (1.0 - sheen) + sheen * (top ? uStoneSheen.z : uStoneSheen.w)) * sky;
  /* The meniscus: the water climbs the stone a few millimetres and curls,
     a curved mirror that catches the sky — faint, and broken as the lake
     lifts and drops along the waterline. Narrower than a pixel at most
     sizes: spread over the pixel's footprint, its light kept. */
  if (!top) {
    float wide = max(uStoneMeniscus.x, spread);
    float broken = smoothstep(-0.2, 0.7, stoneNoise(vec2(across * 18.0 + face * 5.0, uWaterTime * 0.7)));
    float meniscus = (1.0 - smoothstep(0.0, wide, height)) * uStoneMeniscus.x / wide * broken;
    c = mix(c, uStoneMeniscus.y * sky, meniscus);
  }
  /* The foot of a face sees the dark lake where its top sees the sky: its
     light and its reflection both fall toward the water. */
  return top ? c : c * mix(mix(uStoneFoot.y, uStoneFoot.z, toward), 1.0, smoothstep(0.0, uStoneFoot.x, height));
}

/* The stone under the water at a hit: soaked and coated, lit by \`reach\` of
   the sky's light — the share that gets down to it through the lake, as a
   vertical face takes it there (the water spreads the daylight evenly round
   the stone: no face is turned from it). */
vec3 shadeStoneUnder(vec3 world, vec3 local, vec3 normal, float reach, vec3 sky) {
  vec3 facing = stoneFace(normal);
  float face = facing.x + 2.0 * facing.z + 3.0 * facing.y;
  vec2 st = vec2(stoneAcross(local, facing), world.y) + face * 7.31;
  /* The water blurs it far past its grain: only its clouds show. */
  float albedo = granite(st, 0.02) * uStoneWater.w * uStoneUnder;
  return uStoneAlbedo * albedo * reach * sky;
}

/* Where a ray meets the stone above the water: t, or −1. \`rounded\`: its
   edges rounded, as the camera sees them; a reflection, broken by the
   ripples and blurred, never shows them, and the sharp block is cheaper
   and never lets a grazing ray slip past a corner into the fog. */
float stoneAbove(vec3 origin, vec3 ray, bool rounded, out vec3 local, out vec3 normal) {
  float t = rounded ? hitStoneRound(origin, ray, local, normal) : hitStone(origin, ray, local, normal);
  return t > 0.0 && origin.y + ray.y * t > 0.0 ? t : -1.0;
}

/* The stone's light where a ray meets it (at t). */
vec3 stoneLight(vec3 origin, vec3 ray, float t, vec3 local, vec3 normal, float spread, vec3 sky) {
  /* Seen from where the camera stands to the stone AT REST (its turn
     taken off the ray), so its sheen and its faces' light are as a
     camera walking round it would see them: the light stays on the faces it
     falls on, and only how much of each face shows changes. */
  vec2 across = stoneUnturnXZ(ray.xz, uStoneTurn);
  vec3 seen = vec3(across.x, ray.y, across.y);
  return shadeStone(origin + ray * t, local, normal, normalize(seen), spread * t * length(ray), sky);
}
`;
