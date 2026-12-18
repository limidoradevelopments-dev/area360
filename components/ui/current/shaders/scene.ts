/**
 * ─── The current over a scene ───
 *
 * A scene that draws itself on its own canvas (the portrait the page closes
 * on) hands over what it has just drawn, copied on the GPU, and this lays
 * the exposure of it back over the same place (scene.ts). The scene's own
 * program knows nothing of it.
 *
 * DITHERED AGAIN: the mean of what 8 bits held is smoother than 8 bits can
 * show. None over the page's black itself, which must be the page's own.
 */

import { CURRENT_GLSL } from "./current";

export const SCENE_UNIFORMS = ["uField", "uGrid", "uPx", "uHigh", "uDrawn", "uFrom", "uKept", "uNight", "uSeed"] as const;

export const SCENE_FRAG = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;

uniform float uPx;
uniform float uHigh;
/* What was drawn: where its copy starts on the canvas (px, up from the
   foot) and 1 / the copy's texture; the part of that texture it fills, as
   the furthest uv a read may go (low, high). */
uniform sampler2D uDrawn;
uniform vec4 uFrom;
uniform vec4 uKept;
uniform float uNight;
uniform float uSeed;

out vec4 outColor;

${CURRENT_GLSL}

float drawnAt(vec2 p) {
  vec2 px = vec2(p.x * uPx, uHigh - p.y * uPx);
  return textureLod(uDrawn, clamp((px - uFrom.xy) * uFrom.zw, uKept.xy, uKept.zw), 0.0).r;
}

float light(vec2 p, vec2 along) {
  return drawnAt(p);
}

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uHigh - gl_FragCoord.y) / uPx;
  vec2 taken = takenAt(p);
  float way = length(taken);
  float shown = present(way);
  if (shown <= 0.0) discard;
  float tone = mix(drawnAt(p), exposure(p, taken, vec2(0.0, 1.0), way * uPx), shown);
  float dither = (hash(gl_FragCoord.xy + uSeed) + hash(gl_FragCoord.yx + uSeed + 71.7) - 1.0) / 255.0;
  outColor = vec4(vec3(tone + dither * clamp((tone - uNight) * 128.0, 0.0, 1.0)), 1.0);
}
`;
