/**
 * ─── The current over a picture on the page ───
 *
 * A canvas laid over a frame and a margin round it (pictures.ts), clear but
 * where the water has taken the picture.
 *
 * THE FRAME IS TAKEN WITH IT, its edges too: a picture is something lying on
 * the page, not a window onto it. Where the way back leaves the frame's box
 * there was no picture, so the page's ground comes in over one side and the
 * picture thins out over the page on the other. How much of the way was in
 * the box is worked out, not counted by the moments: counted, an edge came
 * out in sixteen steps.
 *
 * A FRAME WITH NO PICTURE YET is a flat grey, and would have nothing to
 * draw out but its edges: a faint grain lies in it, seen only where the
 * water runs, drawn into its streaks (optics.ts `surface`).
 *
 * IN THE PICTURE'S OWN COLOURS OR ITS GREYS, AS THE PAGE DRAWS IT
 * (`uColour`, read off the img's filter: the works' cards are greyed, a
 * work's page shows its pictures as they are, 2026-12-15); the grounds are
 * greys either way.
 *
 * PREMULTIPLIED: the canvas is composited as src + dst·(1 − a).
 */

import { CURRENT_LOOK } from "../optics";
import { CURRENT_GLSL } from "./current";

const f = (value: number) => (Number.isInteger(value) ? `${value}.0` : `${value}`);

const S = CURRENT_LOOK.surface;

export const PICTURE_UNIFORMS = ["uField", "uGrid", "uSize", "uMargin", "uPx", "uHigh", "uImage", "uHasImage", "uColour", "uMap", "uAlong", "uCard", "uNight", "uGrain", "uGrainPx"] as const;

export const PICTURE_FRAG = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;

/* The frame's box, CSS px, and how far the canvas reaches past it. */
uniform vec2 uSize;
uniform float uMargin;
/* The canvas's px a CSS px, and its height in its own. */
uniform float uPx;
uniform float uHigh;
/* The picture: from the frame's CSS px to its uv (scale, offset); how much
   of a moment's way one read may cover (less where it is not filtered
   along it). */
uniform sampler2D uImage;
uniform int uHasImage;
/* 1: the picture in its colours; 0: in its greys, as the page's greyscale
   weighs them. */
uniform float uColour;
uniform vec4 uMap;
uniform float uAlong;
/* The grounds: the frame's own where it has no picture, the page's. */
uniform float uCard;
uniform float uNight;
uniform sampler2D uGrain;
/* The grain's, CSS px a texel. */
uniform float uGrainPx;

out vec4 outColor;

#define SHADE vec3
${CURRENT_GLSL}

/* How far the water has gone over an empty frame's surface, 0 to 1. */
float stirred = 0.0;

vec3 light(vec2 p, vec2 along) {
  /* A moment's footprint: its way to the next, one pixel across it. */
  vec2 across = normalize(vec2(-along.y, along.x) + 1e-5) / uPx;
  if (uHasImage == 1) {
    vec3 seen = textureGrad(uImage, p * uMap.xy + uMap.zw, along * uAlong * uMap.xy, across * uMap.xy).rgb;
    return mix(vec3(dot(seen, vec3(0.2126, 0.7152, 0.0722))), seen, uColour);
  }
  float texel = 1.0 / (uGrainPx * 256.0);
  float grain = textureGrad(uGrain, p * texel, along * uAlong * texel, across * texel).r;
  return vec3(max(uCard + (grain - 0.5) * ${f(S.light)} * stirred, 0.0));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uHigh - gl_FragCoord.y) / uPx - uMargin;
  vec2 taken = takenAt(p + uMargin);
  float way = length(taken);
  float shown = present(way);
  outColor = vec4(0.0);
  if (shown <= 0.0) return;

  /* Between which moments of the way back it was in the frame's box. */
  vec2 back = -taken;
  back += vec2(1e-4) * (1.0 - step(1e-4, abs(back)));
  vec2 a = -p / back;
  vec2 b = (uSize - p) / back;
  vec2 enter = min(a, b);
  vec2 leave = max(a, b);
  vec2 t = clamp(vec2(max(enter.x, enter.y), min(leave.x, leave.y)), 0.0, 1.0);
  float cover = t.y > t.x ? (letIn(t.y) - letIn(t.x)) / letIn(1.0) : 0.0;
  /* The frame's own box, AND THE PIXEL ITS EDGE FALLS IN, whole: the page
     draws its picture part of the way into that one, and half covered it
     stayed as a light hairline where the picture had been taken away. */
  vec2 in_ = clamp(min(p, uSize - p) * uPx + 1.5, 0.0, 1.0);
  float box = in_.x * in_.y;
  if (cover <= 0.0 && box <= 0.0) return;

  stirred = smoothstep(0.0, ${f(S.over)}, way);
  vec3 tone = cover > 0.0 ? exposure(p, taken, t, way * uPx) : vec3(0.0);
  outColor = vec4(tone * cover + vec3(uNight * (1.0 - cover) * box), mix(cover, 1.0, box)) * shown;
}
`;
