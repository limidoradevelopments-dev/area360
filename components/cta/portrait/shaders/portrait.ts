/**
 * ─── Portrait · the dissolve, in GLSL ───
 *
 * The user's study (assets/sources/cta/floral-dissolve-live.html) as one
 * WebGL2 program: the portrait read 32 times along a short, leaning way
 * through each point, a shutter held open while the picture drifts, long
 * slow waves bending that way from place to place, the highlights glowing
 * over it, and three petals falling through the same blur.
 *
 * ITS NUMBERS ARE THE STUDY'S. What changed on the way in:
 *   the coordinates   the study's own, mirrored (optics.ts PORTRAIT_PICTURE)
 *   the petals' poses worked out once a frame (engine.ts), not a pixel
 *   its black         laid on the page's (PORTRAIT_GROUND), its edges into
 *                     it (PORTRAIT_FADE), its top over the section before
 *   dithered          to a level: 8 bits band across dark this soft
 *   the passage       out of the process's flower in its own place, its
 *                     light trailing back toward the screen's middle by
 *                     the camera's momentum (uZoom), folded into the
 *                     study's own 32 reads, so it costs none
 *   the frame break   the same program draws a thrown stratum of itself
 *                     over the frame (uShift, uLayer …): the scene is one
 *                     function of a place, so nothing is copied
 */

import { PORTRAIT_FADE } from "../optics";

const AROUND = PORTRAIT_FADE.around;

export const PORTRAIT_VERT = /* glsl */ `#version 300 es
precision highp float;

/* The canvas's lower left and its size, in the study's coordinates. */
uniform vec4 uMap;
out vec2 vUv;
/* Down the canvas, 0 to 1. */
out float vDown;

void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = uMap.xy + uMap.zw * p;
  vDown = 1.0 - p.y;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`;

export const PORTRAIT_FRAG = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;

in vec2 vUv;
in float vDown;

uniform sampler2D uPortrait;
uniform float uTime;
/* Dissolve, blur, reach, light (optics.ts PORTRAIT_LOOK, as they stand now). */
uniform vec4 uLook;
/* The face: middle, half-sizes. */
uniform vec4 uFace;
uniform float uAspect;
/* Each petal: its middle, its angle, its turn; its radius and its strength. */
uniform vec4 uPetal[3];
uniform vec2 uLeaf[3];
/* The page's black, and how much of the picture's light has come up. */
uniform float uNight;
uniform float uLit;
/* The picture's own black, and the knee it comes out of it over. */
uniform vec2 uGround;
/* Its edges: sides, top, foot, shares of the picture; and the share of the
   canvas its top comes in over, over the section before. */
uniform vec4 uFade;
uniform float uSeed;

/* ── The frame break: a stratum of the frame, thrown ── */
/* How far across and up, in the study's coordinates, and its light (1: as
   it is). */
uniform vec3 uShift;
/* The passage's motion blur: the screen's middle in the study's
   coordinates, where the camera went in, and the streak either way along a
   point's line to it, a share of its way there (cta/portrait/motion.ts
   PORTRAIT_PASSAGE); and how much of its light is the face's alone as it
   arrives (optics.ts PORTRAIT_FADE around). */
uniform vec4 uZoom;

/* 0 the whole frame, 1 a stratum, 2 the echo. */
uniform int uPart;
/* The break's box on the canvas, px: its lower left, its size. */
uniform vec4 uLayer;
/* Where the stratum starts and ends across it, the share of its length
   each end feathers over, and the echo's light. */
uniform vec4 uBand;
/* Where its far edge starts to come in, px, and 1 over how far (signed). */
uniform vec2 uRim;

out vec4 outColor;

float readTone(vec2 p) {
  /* Back through the mirror, and down from the top as a picture is. */
  return textureLod(uPortrait, vec2(1.0 - p.x, 1.0 - p.y), 0.0).r;
}

/* A petal over the tone: a rounded tip, a tapered base, a bent central
   fold, narrowing as it turns edge on. */
float petal(float tone, vec2 at, vec4 pose, vec2 leaf) {
  vec2 p = (at - pose.xy) * vec2(1.0, uAspect);
  if (max(abs(p.x), abs(p.y)) > leaf.x * 2.2) return tone;
  float c = cos(pose.z);
  float s = sin(pose.z);
  p = vec2(c * p.x + s * p.y, -s * p.x + c * p.y) / leaf.x;
  p.y /= 1.65;
  p.x /= 0.20 + 0.80 * abs(pose.w);
  p.x -= 0.13 * p.y * p.y;
  float halfWidth = 0.70 + 0.23 * p.y;
  float edge = length(vec2(p.x / halfWidth, p.y));
  float coverage = 1.0 - smoothstep(0.78, 1.04, edge);
  float fold = exp(-7.0 * abs(p.x - 0.10 * p.y));
  float silver = 0.59 + 0.16 * fold + 0.09 * pose.w;
  return mix(tone, silver, coverage * leaf.y * (0.64 + 0.36 * abs(pose.w)));
}

float sceneTone(vec2 p, bvec3 near) {
  float tone = readTone(p);
  if (near.x) tone = petal(tone, p, uPetal[0], uLeaf[0]);
  if (near.y) tone = petal(tone, p, uPetal[1], uLeaf[1]);
  if (near.z) tone = petal(tone, p, uPetal[2], uLeaf[2]);
  return tone;
}

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float edgeIn(float x, float over) {
  return smoothstep(0.0, over, x);
}

void main() {
  vec2 uv = vUv + uShift.xy;
  float dissolve = uLook.x;
  float blur = uLook.y;

  vec2 face = (uv - uFace.xy) / uFace.zw;
  float interior = 1.0 - smoothstep(0.55, 1.0, length(face));

  /* Long, overlapping waves change the way's direction gradually. */
  vec2 coord = uv * vec2(1.0, uAspect);
  float a = sin(dot(coord, vec2(4.3, 6.4)) + 1.45 * uTime + 0.48 * sin(0.67 * uTime - 3.1 * coord.x));
  float b = sin(dot(coord, vec2(-6.0, 3.1)) - 1.08 * uTime);
  float c = sin(dot(coord, vec2(2.1, -5.6)) + 1.31 * uTime + 1.4);
  vec2 flow = vec2(0.72 * a + 0.28 * b, 0.67 * c - 0.33 * b);
  float reach = uLook.z * mix(1.0, 0.87, interior);
  float span = blur * mix(0.049, 0.035, interior) * (1.0 + 0.23 * reach * (0.65 * b + 0.35 * c));
  float bias = dissolve * 0.16 + reach * 0.72 * flow.x;
  float slope = 0.055 + reach * 0.46 * flow.y;
  vec2 center = uv + dissolve * vec2(0.0025, 0.0) + blur * reach * 0.008 * flow;
  /* THE CAMERA'S MOMENTUM, exposed (the passage): each read also carried
     along the line through the screen's middle, either way, by up to a
     share of the way there — a film shutter open about the frame's own
     moment, so the streak is centred on where the picture stands and the
     picture never moves off its place (carried one way only, the streak's
     middle lay toward the middle and the picture read as shrunk; carried
     by |x|, densest at its place, it read as faint ghost copies). Weighted
     by the reads' own bell: continuous, as a streak at a steady speed is.
     Along the same 32 reads, so the long exposure costs nothing more. */
  vec2 rush = (uZoom.xy - center) * uZoom.z;

  /* A petal is worked out only where the blur can reach it. */
  vec2 bounds = vec2(span * (1.0 + abs(bias)), span * (abs(slope) + 0.16)) + abs(rush) + 0.025;
  bvec3 near = bvec3(
    all(lessThan(abs(center - uPetal[0].xy), bounds)),
    all(lessThan(abs(center - uPetal[1].xy), bounds)),
    all(lessThan(abs(center - uPetal[2].xy), bounds))
  );

  float sum = 0.0;
  float weights = 0.0;
  for (int i = 0; i < 32; i++) {
    float x = (float(i) + 0.5) / 16.0 - 1.0;
    float weight = exp(-2.7 * x * x);
    float cross_ = sin(float(i) * 2.39996) * sqrt(max(0.0, 1.0 - x * x));
    float value = sceneTone(center + span * vec2(x + bias, slope * x + 0.16 * cross_) + rush * x, near);
    sum += value * value * weight;
    weights += weight;
  }
  float trail = sqrt(sum / weights);
  /* The sharp read under the trail goes while the camera rushes: it would
     stand still in the streak. */
  float blurMix = mix((1.0 - exp(-5.0 * blur)) * mix(1.0, 0.78, interior), 1.0, min(1.0, abs(uZoom.z) * 10.0));
  float tone = mix(sceneTone(center, near), trail, blurMix);
  tone += uLook.w * 1.25 * trail * trail * (1.0 - tone);

  /* Its own black laid on the page's. */
  float over = tone - uGround.x;
  tone = uNight + 0.5 * (over + sqrt(over * over + uGround.y * uGround.y));

  /* Into the page's black at its edges, and out of it as it arrives. */
  float whole = edgeIn(uv.x, uFade.x) * edgeIn(1.0 - uv.x, uFade.x)
    * edgeIn(1.0 - uv.y, uFade.y) * edgeIn(uv.y, uFade.z)
    * edgeIn(vDown, uFade.w) * uLit
    * (1.0 - uZoom.w * smoothstep(${AROUND.inner.toFixed(2)}, ${AROUND.outer.toFixed(2)}, length(face)));
  tone = mix(uNight, tone * uShift.z, whole);
  /* Two draws a pixel, a triangle of a level either way; none over the
     black itself, which must be the page's own. */
  float dither = (hash(gl_FragCoord.xy + uSeed) + hash(gl_FragCoord.yx + uSeed + 71.7) - 1.0) / 255.0;
  tone += dither * min(whole * 8.0, 1.0);

  float cover = 1.0;
  if (uPart > 0) {
    vec2 q = (gl_FragCoord.xy - uLayer.xy) / uLayer.zw;
    if (uPart == 2) {
      cover = uBand.w * clamp((1.0 - length((q - 0.5) * 2.0)) / 0.6, 0.0, 1.0);
    } else {
      float along = (q.x - uBand.x) / max(uBand.y - uBand.x, 1e-4);
      cover = clamp(along / uBand.z, 0.0, 1.0) * clamp((1.0 - along) / uBand.z, 0.0, 1.0)
        * clamp((gl_FragCoord.y - uRim.x) * uRim.y, 0.0, 1.0);
    }
  }
  outColor = vec4(vec3(tone), cover);
}
`;
