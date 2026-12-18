/**
 * ─── The current, in GLSL ───
 *
 * What every picture in the current shares (field.ts): where the water has
 * taken it, and the long exposure of it being taken. A picture's program
 * (shaders/picture.ts) and a scene's (shaders/scene.ts) are this and their
 * own `light`: how bright the thing is at a place, read along a step.
 *
 * A LIGHT IS A `SHADE`: a grey (a float) unless the program says otherwise
 * before this (`#define SHADE vec3`, the pictures' program: a work's page
 * shows its pictures in their colours, 2026-12-15). The exposure is the same
 * either way, each channel added up as light.
 *
 * THE EXPOSURE. The picture at a point is the mean of everything that
 * passed it: itself, and the picture back along the way the water came, the
 * shutter closing a little toward the far end (optics.ts `thin`). So a petal
 * is where it was and is drawn out ahead of it, along the hand's way alone:
 * fine streaks, never a blur.
 *
 * THE FIELD IS COARSE AND READ THROUGH A CUBIC (a B-spline: four bilinear
 * reads): a cell is ~24 px, and read straight its corners showed as facets
 * in the streaks.
 */

import { CURRENT_LOOK } from "../optics";

const f = (value: number) => (Number.isInteger(value) ? `${value}.0` : `${value}`);

/** One triangle over the canvas. */
export const CURRENT_VERT = /* glsl */ `#version 300 es
void main() {
  vec2 corner = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}
`;

export const CURRENT_GLSL = /* glsl */ `
#define MOMENTS ${CURRENT_LOOK.moments}

/* How far the picture is taken, CSS px across and down, a texel a cell. */
uniform sampler2D uField;
/* 1 / a cell's side (CSS px), and 1 / the grid's columns and rows. */
uniform vec3 uGrid;

/* How far the picture under p (the field's CSS px, down from its top left)
   has been taken. */
vec2 takenAt(vec2 p) {
  vec2 at = p * uGrid.x - 0.5;
  vec2 cell = floor(at);
  vec2 f = at - cell;
  vec2 f2 = f * f;
  vec2 f3 = f2 * f;
  vec2 w0 = (1.0 - 3.0 * f + 3.0 * f2 - f3) / 6.0;
  vec2 w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0;
  vec2 w3 = f3 / 6.0;
  vec2 low = w0 + w1;
  vec2 high = 1.0 - low;
  vec2 a = (cell - 0.5 + w1 / low) * uGrid.yz;
  vec2 b = (cell + 1.5 + w3 / high) * uGrid.yz;
  return low.y * (low.x * textureLod(uField, a, 0.0).xy + high.x * textureLod(uField, vec2(b.x, a.y), 0.0).xy)
    + high.y * (low.x * textureLod(uField, vec2(a.x, b.y), 0.0).xy + high.x * textureLod(uField, b, 0.0).xy);
}

/* How much light the shutter has let in by t of the way (0 to 1). */
float letIn(float t) {
  return t - ${f(CURRENT_LOOK.thin / 2)} * t * t;
}

#ifndef SHADE
#define SHADE float
#endif

/* The thing at p, 0 to 1, as a step \`along\` of it passes. */
SHADE light(vec2 p, vec2 along);

/* The exposure at p of what came to it from p - taken, between t.x and t.y
   of that way; way: how long it is, the canvas's px. */
SHADE exposure(vec2 p, vec2 taken, vec2 t, float way) {
  int moments = int(clamp(ceil(way * (t.y - t.x) / ${f(CURRENT_LOOK.apart)}), 2.0, float(MOMENTS)));
  float part = (t.y - t.x) / float(moments);
  SHADE sum = SHADE(0.0);
  float weights = 0.0;
  for (int i = 0; i < moments; i++) {
    float at = t.x + (float(i) + 0.5) * part;
    float weight = 1.0 - ${f(CURRENT_LOOK.thin)} * at;
    SHADE seen = light(p - taken * at, taken * part);
    sum += weight * seen * seen;
    weights += weight;
  }
  return sqrt(sum / weights);
}

/* How far the exposure stands in for the page's own picture. */
float present(float way) {
  return smoothstep(${f(CURRENT_LOOK.from)}, ${f(CURRENT_LOOK.whole)}, way);
}
`;
