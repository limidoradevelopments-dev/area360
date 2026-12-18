/**
 * ─── The bloom · its program ───
 *
 * One pass over the stage: each pixel worked out where it falls in the
 * footage (the camera's framing, the stem's lean), the flower there BETWEEN
 * TWO OF ITS FRAMES, printed into the site's dusk over the page's night,
 * with its glow.
 *
 * BETWEEN TWO FRAMES, NEVER A CROSSFADE: each frame is carried part of the
 * way along its optical flow toward the other (npm run process-bloom) and
 * the two met there are mixed. A crossfade showed every petal twice.
 *
 * ON ONE CURVE THROUGH THE FRAMES (2026-12-11, the user: the flower's
 * changes "choppy and abrupt"). Carried in a straight line from each frame
 * to the next, a petal turned a corner at every frame — 37 to 68° on
 * average, the footage being a time-lapse whose flower sways — and changed
 * speed there. Now every pixel goes on a cubic (Hermite) through the
 * frames, its speed at a frame the mean of the way in and the way out
 * (Catmull–Rom's tangents, from the flows either side: the acceleration-
 * aware in-betweens of Xu et al.'s "Quadratic Video Interpolation", 2019):
 * no corner, no step in speed. Both frames are carried on the SAME curve,
 * each from its own end, so they meet where they should.
 *
 * READ AT THE PIXEL ITSELF: the flow says where a pixel of a frame goes;
 * the picture between wants, for each pixel here, where it came from, and
 * takes the way read here for the way of the pixel that came (one step of
 * the fixed point). MORE WAS TRIED, 2026-12-11, and is not here, each
 * measured a frame left out and made again, and then SEEN MOVING: a second
 * step came nearer the left-out frame, but where a petal's edge moves over
 * another the steps fold over and read the black between them — dark cracks
 * through the petals; and a forward–backward check to trust one frame where
 * the other hides it (Super SloMo's visibility, Jiang et al. 2018) made the
 * in-between as sharp as a real frame, but its yes-or-no edge swapped the
 * two frames along a line — a tear — and held a hidden pixel to the last
 * 2% of the pair, a flick at every frame. Soft and whole reads as motion; a
 * tear reads as a fault.
 *
 * ONE OUTLINE, MOVING (2026-12-18, the user, of a slow scroll through the
 * bud: "that previous image and the next frame has a overlap … no previous
 * frames showing anymore, even if he's slowly scrolling"; optics.ts
 * BLOOM_BETWEEN). The flow never lays the two frames' outlines exactly on
 * each other — the bud's petals a few px apart, its crack opening ten — and
 * wherever one frame was petal and the other night, the mix drew the petal
 * at half its light: a faint second bud round the first, the frame before
 * seen through the next (measured: a quarter of the flower's light, in a
 * slow scroll's every frame). Shape tweening's answer (a distance field's
 * outline is morphed by mixing the distances: Cohen-Or, Solomovici & Levin,
 * "Three-dimensional distance field metamorphosis", 1998), on the frames'
 * own distance to their outlines (npm run process-bloom, shape.webp), read
 * where the flow carried each:
 *   THE OUTLINE  the two distances mixed by t: one edge, at every t, moving
 *                from the first frame's to the second's;
 *   ITS EDGE     near it, each frame is drawn onto it along its own way out,
 *                so the two frames' edges — a rim of light, the dark just
 *                inside — stand at the same place and read as one; within
 *                a few px, and never further than a few px (larger, a fold
 *                tore);
 *   ITS COVER    the mix renormalised by the moving outline's cover over
 *                the two frames' own: where both are petal it is the mix as
 *                it was, exactly; where only one is, its light whole while
 *                the outline holds it, then none — swept, never faded.
 * At t = 0 and 1 the frame itself, as before; the flow, the pace and the
 * camera untouched.
 *
 * THE DIVE GOES INTO THE FLOWER'S OWN DARK (motion.ts DIVE): nothing is cut
 * out of it (a dark iris grown from the disc's heart, until 2026-12-15, read
 * as the flower opening onto another place). Its last light goes as one
 * (uShown), the canvas's own alpha going with it, over the closing call held
 * under the stage (cta.css): what shows as the flower goes is the portrait
 * coming up out of the same dark.
 *
 * THE DIVE's streaks are the camera's long exposure of its own push: a
 * pixel averaged along its way toward the disc's middle, over a share of
 * it, at taps dithered per pixel so they never band. As long as the push
 * goes (motion.ts DIVE.still): out of it, the picture is sharp. The flower is open by then: each tap
 * reads its two frames simply mixed (under a radial blur no one sees a
 * petal twice, and ten taps of the curve would cost the compile ten).
 *
 * Every read names its level (textureLod): inside a branch, a plain
 * texture() makes Direct3D's compiler flatten both sides (AGENTS.md).
 */

import BLOOM from "../bloom.json";
import { BLOOM_BETWEEN, BLOOM_STREAK_TAPS } from "../optics";

/** A number as GLSL reads a float. */
const float = (n: number) => (Number.isInteger(n) ? n.toFixed(1) : String(n));

export const BLOOM_UNIFORMS = [
  "uFrames", "uFlow", "uShape", "uPair", "uLayers", "uTangents", "uSize", "uMap", "uAnchor", "uSway", "uLook", "uPivot",
  "uPrint", "uGlow", "uNight", "uPx", "uHigh", "uSeed", "uShown",
] as const;

export const BLOOM_VERT = /* glsl */ `#version 300 es
precision highp float;

void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`;

export const BLOOM_FRAG = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DArray;

#define TAPS ${BLOOM_STREAK_TAPS}
/* The outline (optics.ts BLOOM_BETWEEN; bloom.json shape): a stored level a
   step of px; past the range, far. */
#define SHAPE_STEP ${float(BLOOM.shape.step)}
#define SHAPE_FAR ${float(BLOOM.shape.range)}
#define EDGE_SOFT ${float(BLOOM_BETWEEN.soft)}
#define SNAP_BAND ${float(BLOOM_BETWEEN.band)}
#define SNAP_MOST ${float(BLOOM_BETWEEN.most)}
#define SLOPE_LEVEL ${float(BLOOM_BETWEEN.slope.level)}
#define SLOPE_REACH ${float(BLOOM_BETWEEN.slope.reach)}
#define COVER_FLOOR ${float(BLOOM_BETWEEN.floor)}

/* The keyed frames, a layer each, with their mips; the way each pixel goes
   (red, green), forward pairs first, the backward after them. */
uniform sampler2DArray uFrames;
uniform sampler2DArray uFlow;
/* Each frame's distance to its own outline, a layer each, at half their
   size, with its mips (its way out read a level softer). */
uniform sampler2DArray uShape;
/* The frame before (k), how far toward the next (t), where the backward
   pairs start. */
uniform vec3 uPair;
/* The four ways the curve is drawn from, as layers: frame k's forward and
   backward (into k − 1), frame k + 1's forward (into k + 2) and backward
   (into k), each kept to a layer that exists. */
uniform vec4 uLayers;
/* Each frame's speed on the curve, of those ways: frame k's forward and
   backward shares, frame k + 1's (a half each between two frames; at the
   footage's first and last frame the one way there is). */
uniform vec4 uTangents;
/* The frames' size, px. */
uniform vec2 uSize;
/* The framing: the stage's point the anchor stands at (CSS px), and 1 /
   the frame's width and height there; the anchor, in the frame (0 to 1). */
uniform vec4 uMap;
uniform vec2 uAnchor;
/* The stem's lean: its foot (in the frame) and the angle. */
uniform vec3 uSway;
/* The light (0 to 1), the spread (mip levels), the glow, the streak. */
uniform vec4 uLook;
/* The streaks' middle, CSS px. */
uniform vec2 uPivot;
/* The whole canvas's opacity: the last of its light going in the dive, or
   reduced motion's dissolve. */
uniform float uShown;
/* The print: gain, gamma, white. The glow: its near and far mip levels and
   their mix. */
uniform vec3 uPrint;
uniform vec3 uGlow;
uniform float uNight;
uniform float uPx;
uniform float uHigh;
uniform float uSeed;

out vec4 outColor;

vec2 sourceAt(vec2 q) {
  vec2 uv = uAnchor + (q - uMap.xy) * uMap.zw;
  /* Leaned about the stem's foot, in the frame's own proportions. */
  vec2 d = (uv - uSway.xy) * uSize;
  float c = cos(uSway.z);
  float s = sin(uSway.z);
  d = vec2(c * d.x + s * d.y, c * d.y - s * d.x);
  return uSway.xy + d / uSize;
}

float frameAt(vec2 uv, float layer, float lod) {
  vec2 inside = step(vec2(0.0), uv) * step(uv, vec2(1.0));
  return textureLod(uFrames, vec3(uv, layer), lod).r * inside.x * inside.y;
}

/* Its way, in the frame's own share: 128 none, a level a frame's pixel. */
vec2 wayAt(vec2 uv, float layer) {
  return (textureLod(uFlow, vec3(uv, layer), 0.0).rg * 255.0 - 128.0) / uSize;
}

/* How far outside its frame's outline a point stands, the frame's px
   (negative inside); past the frame, far outside. */
float shapeAt(vec2 uv, float layer) {
  vec2 inside = step(vec2(0.0), uv) * step(uv, vec2(1.0));
  float d = (textureLod(uShape, vec3(uv, layer), 0.0).r * 255.0 - 128.0) * SHAPE_STEP;
  return mix(SHAPE_FAR, d, inside.x * inside.y);
}

/* Its way out (the distance's slope, a px a px), from the distance a level
   softer: through the ridge between two outlines it turns smoothly, where
   read sharp the samples either side of the ridge parted. */
vec2 outward(vec2 uv, float layer) {
  vec2 e = SLOPE_REACH / uSize;
  float r = textureLod(uShape, vec3(uv + vec2(e.x, 0.0), layer), SLOPE_LEVEL).r;
  float l = textureLod(uShape, vec3(uv - vec2(e.x, 0.0), layer), SLOPE_LEVEL).r;
  float d = textureLod(uShape, vec3(uv + vec2(0.0, e.y), layer), SLOPE_LEVEL).r;
  float u = textureLod(uShape, vec3(uv - vec2(0.0, e.y), layer), SLOPE_LEVEL).r;
  return vec2(r - l, d - u) * (255.0 * SHAPE_STEP / (2.0 * SLOPE_REACH));
}

/* How much of a pixel the outline covers, at its distance, its edge soft
   over soft px either side. */
float coverAt(float d, float soft) {
  return 1.0 - smoothstep(-soft, soft, d);
}

/* How far a pixel of frame k has gone by t, on the curve (h: the Hermite
   basis at t): its speed at frame k from the ways in and out of it there,
   at frame k + 1 from those where it lands. */
vec2 fromFrame(vec2 p, vec4 h) {
  vec2 out0 = wayAt(p, uLayers.x);
  vec2 speed0 = uTangents.x * out0 - uTangents.y * wayAt(p, uLayers.y);
  vec2 q = p + out0;
  vec2 speed1 = uTangents.z * wayAt(q, uLayers.z) - uTangents.w * wayAt(q, uLayers.w);
  return h.y * speed0 + h.z * out0 + h.w * speed1;
}

/* Where a pixel of frame k + 1 stood at t, from it: the same curve, from
   its other end. */
vec2 fromNext(vec2 q, vec4 h) {
  vec2 back = wayAt(q, uLayers.w);
  vec2 p = q + back;
  vec2 speed0 = uTangents.x * wayAt(p, uLayers.x) - uTangents.y * wayAt(p, uLayers.y);
  vec2 speed1 = uTangents.z * wayAt(q, uLayers.z) - uTangents.w * back;
  return h.x * back + h.y * speed0 + h.w * speed1;
}

float flowerAt(vec2 uv, float lod) {
  float k = uPair.x;
  float t = uPair.y;
  if (t <= 0.0) return frameAt(uv, k, lod);
  if (t >= 1.0) return frameAt(uv, k + 1.0, lod);
  float t2 = t * t;
  float t3 = t2 * t;
  vec4 h = vec4(2.0 * t3 - 3.0 * t2 + 1.0, t3 - 2.0 * t2 + t, 3.0 * t2 - 2.0 * t3, t3 - t2);
  /* Where each frame's pixel came from: the way read here. */
  vec2 p = uv - fromFrame(uv, h);
  vec2 q = uv - fromNext(uv, h);
  /* THE OUTLINE: the two frames' distances there, mixed. */
  float dA = shapeAt(p, k);
  float dB = shapeAt(q, k + 1.0);
  float d = mix(dA, dB, t);
  /* ITS EDGE: near it, each frame drawn onto it along its way out, a few px
     at most. */
  float near = 1.0 - smoothstep(0.5 * SNAP_BAND, SNAP_BAND, abs(d));
  p += near * clamp(d - dA, -SNAP_MOST, SNAP_MOST) * outward(p, k) / uSize;
  q += near * clamp(d - dB, -SNAP_MOST, SNAP_MOST) * outward(q, k + 1.0) / uSize;
  float light = mix(frameAt(p, k, lod), frameAt(q, k + 1.0, lod), t);
  /* ITS COVER over the two frames' own, where they now read: 1 where they
     agree; where only one is petal, its light whole or none. The edge as
     soft as the light is spread (the arrival). */
  float soft = EDGE_SOFT * exp2(lod);
  float own = mix(coverAt(shapeAt(p, k), soft), coverAt(shapeAt(q, k + 1.0), soft), t);
  return light * (coverAt(d, soft) + COVER_FLOOR) / (own + COVER_FLOOR);
}

/* The two frames simply mixed: the dive's taps (the flower is open, and
   blurred along its push). */
float mixedAt(vec2 uv, float lod) {
  return mix(frameAt(uv, uPair.x, lod), frameAt(uv, uPair.x + 1.0, lod), uPair.y);
}

/* Its own light spread wide: the two frames' mips, mixed as the flower is.
   Gone by the frame's edges, from a tenth inside them: the widest mip's edge
   texels hold the open petals' tips (they come within 1% of the frame's
   sides), and cut at the edge they drew the frame as a faint box — read
   past it, clamped, they ran on to the screen's edge as a band. */
float glowAt(vec2 uv, float lod) {
  vec3 a = vec3(uv, uPair.x);
  vec3 b = vec3(uv, uPair.x + 1.0);
  float near = mix(textureLod(uFrames, a, uGlow.x + lod).r, textureLod(uFrames, b, uGlow.x + lod).r, uPair.y);
  float far = mix(textureLod(uFrames, a, uGlow.y + lod).r, textureLod(uFrames, b, uGlow.y + lod).r, uPair.y);
  vec2 edge = smoothstep(vec2(0.0), vec2(0.1), uv) * smoothstep(vec2(1.0), vec2(0.9), uv);
  return mix(near, far, uGlow.z) * edge.x * edge.y;
}

/* The dusk print: the midtones down, the top rolled off toward its white
   from a knee, never clipped. */
float printed(float v) {
  float x = pow(max(v * uPrint.x, 0.0), uPrint.y);
  float knee = uPrint.z * 0.75;
  if (x <= knee) return x;
  float room = uPrint.z - knee;
  return knee + room * (1.0 - exp(-(x - knee) / room));
}

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

void main() {
  vec2 q = vec2(gl_FragCoord.x, uHigh - gl_FragCoord.y) / uPx;
  float lod = uLook.y;
  float light;
  if (uLook.w > 0.0005) {
    float jitter = hash(gl_FragCoord.xy + uSeed);
    float sum = 0.0;
    for (int i = 0; i < TAPS; i++) {
      float s = 1.0 - uLook.w * (float(i) + jitter) / float(TAPS);
      sum += mixedAt(sourceAt(uPivot + (q - uPivot) * s), lod);
    }
    light = sum / float(TAPS);
  } else {
    light = flowerAt(sourceAt(q), lod);
  }
  float glow = glowAt(sourceAt(q), lod) * uLook.z;
  float tone = uNight + (1.0 - uNight) * (printed(light) + glow) * uLook.x;
  /* Dithered: 8 bits band across a dark this soft. None over the night
     itself, which must be the page's own. */
  float dither = (hash(gl_FragCoord.xy + uSeed + 17.0) + hash(gl_FragCoord.yx + uSeed + 71.7) - 1.0) / 255.0;
  tone += dither * clamp((tone - uNight) * 128.0, 0.0, 1.0);
  /* Premultiplied (the canvas's alpha): what is behind it shows as the
     flower's light goes. */
  outColor = vec4(vec3(tone) * uShown, uShown);
}
`;
