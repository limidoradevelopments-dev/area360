/**
 * ─── The ink, in GLSL ───
 *
 * One pass over a canvas laid on a title: the title's own type, drawn once
 * into a texture (engine.ts), condensing out of ink. Every input is the
 * CPU's: where each line stands on the canvas and when it begins, the
 * title's em, the clock, the house's arrival curve. Premultiplied out, as
 * the canvas is composited.
 *
 * ONE PICTURE, NOT TWO (optics.ts, the second build): a pixel shows the
 * title's type at its SPREAD — carried back along the current, averaged
 * along its way, softened, cut by the field and greyed, each by how far it
 * is spread — and at a spread of 0 every one of those is nothing, so the
 * pixel is the type exactly. Nothing is crossfaded with the whole type: the
 * letter the ink becomes is the ink.
 *
 * WHEN (each place on its own clock, motion.ts): a place begins at its
 * line's start, plus how far along the line it stands (`uLead`), plus the
 * cloud's unevenness there (`uJitter`); between two lines the two clocks are
 * blended by how near the place stands to each (optics.ts `blend`), so no
 * seam; its spread is 1 less the arrival curve over `uSeconds`.
 *
 * WHERE FROM (the current): the ink at a pixel is the type where the water
 * now at that pixel is carrying it — followed downstream in `steps`, so its
 * way bends round the eddies. Upstream of a letter, the ink the water is
 * bringing to it.
 *
 * THE HAND-OFF (`uHand`, the page's type coming up under the canvas at that
 * opacity): what this draws over it is scaled so the two together are
 * exactly the type at every step — (1 − h) / (1 − h·a) of it, a the type's
 * own cover there — and the title is never brighter or dimmer than itself
 * as the ink gives way, translucent type (the billboard's 80% white)
 * included.
 */

import { INK_LOOK } from "../optics";

const f = (value: number) => (Number.isInteger(value) ? `${value}.0` : `${value}`);
const L = INK_LOOK;

/* THE CURRENT'S EDDIES as GLSL: each a plane wave of the potential, its
   direction, wavenumber (radians a field em), its share of the potential
   and its turnover (radians a second). A mode's speed is its amplitude ×
   its wavenumber, set as its size to the 1/3 (Kolmogorov), and the whole
   normalised so the current's mean speed (its root mean square) is 1. */
const eddies = L.eddies.map(([degrees, wavelength]) => {
  const angle = (degrees * Math.PI) / 180;
  const k = (2 * Math.PI) / wavelength;
  const speed = Math.cbrt(wavelength);
  return { dx: Math.cos(angle), dy: Math.sin(angle), k, speed, turn: L.turnover / Math.cbrt(wavelength * wavelength) };
});
const rms = Math.sqrt(eddies.reduce((sum, e) => sum + (e.speed * e.speed) / 2, 0));
const EDDY_GLSL = eddies
  .map(
    (e, i) =>
      `  e = ${f(e.k)} * dot(q, vec2(${f(e.dx)}, ${f(e.dy)})) + dot(uSeed, vec2(${f(1.3 + i * 0.71)}, ${f(0.9 - i * 0.53)})) + uTime * ${f(e.turn)};\n` +
      `  g += ${f(e.speed / rms)} * cos(e) * vec2(${f(e.dx)}, ${f(e.dy)});`,
  )
  .join("\n");

/** One triangle over the canvas. */
export const INK_VERT = /* glsl */ `#version 300 es
void main() {
  vec2 corner = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}
`;

export const INK_FRAG = /* glsl */ `#version 300 es
precision highp float;

#define LINES ${L.lines}
#define OCTAVES ${L.octaves}
#define LATTICE ${f(L.lattice)}
#define SCALE vec2(${f(L.scale[0])}, ${f(L.scale[1])})
#define TURBULENCE ${f(L.turbulence)}
#define DETAIL ${f(L.detail)}
#define GRAIN ${f(L.grain)}
#define EDGE ${f(L.edge / L.contrast)}
#define DRIFT ${f(L.drift)}
#define BLEND ${f(L.blend)}
#define TRAVEL ${f(L.travel)}
#define TRAVEL_CURVE ${f(L.travelCurve)}
#define CURRENT vec2(${f(L.current[0])}, ${f(L.current[1])})
#define STEPS ${L.steps}
#define SMEAR ${f(L.smear)}
#define BLUR ${f(L.blur)}
#define SOFTEN ${f(L.soften)}
#define GREY ${f(L.grey)}
#define CUT_WHOLE ${f(L.cut[0])}
#define CUT_CLEAR ${f(L.cut[1])}
#define CUT_CURVE ${f(L.cutCurve)}
#define EMERGE ${f(L.emerge)}

/* The title's type, premultiplied, the canvas's pixels (y up), mipmapped:
   its levels are the ink's diffusion. */
uniform sampler2D uSource;
/* One random value a lattice cell. */
uniform sampler2D uLattice;
/* The canvas, device px. */
uniform vec2 uSize;
/* The noise's origin (the title's first line's start), device px, and the
   title's em, device px. */
uniform vec2 uOrigin;
uniform float uEm;
/* The field's em, device px: the title's, never under optics.ts fieldEm. */
uniform float uFieldEm;
/* Seconds since the ink began, and this title's own place in the field. */
uniform float uTime;
uniform vec2 uSeed;
/* Each line's box (x0, y0, x1, y1: device px, y up) and when it begins, s. */
uniform int uLines;
uniform vec4 uLine[LINES];
uniform float uBegin[LINES];
/* Across a line, the cloud's unevenness and a place's own note, s. */
uniform float uLead;
uniform float uJitter;
uniform float uSeconds;
/* The arrival curve's control points (x1, y1, x2, y2). */
uniform vec4 uCurve;
/* The page's type under the canvas: its opacity. */
uniform float uHand;

out vec4 outColor;

/* Value noise: the lattice read once, the smoothstep's weights folded into
   the coordinate (the filter blends the cell and the next by them). */
float lattice(vec2 p) {
  vec2 cell = floor(p);
  vec2 t = p - cell;
  t = t * t * (3.0 - 2.0 * t);
  return textureLod(uLattice, (cell + t + 0.5) / LATTICE, 0.0).r;
}

const mat2 TURN = mat2(0.8, 0.6, -0.6, 0.8);

float fbm(vec2 p) {
  float sum = 0.0;
  float amp = 0.5;
  for (int i = 0; i < OCTAVES; i++) {
    sum += amp * lattice(p);
    p = TURN * p * 2.07 + vec2(13.7, 9.2);
    amp *= 0.5;
  }
  /* The study's five octaves' range. */
  return sum * (0.96875 / (1.0 - exp2(-float(OCTAVES))));
}

/* The arrival curve at x: its cubic's parameter found by Newton's way (its
   slope never under ~0.6 for the house's curves), then its height. */
float cubic(float u, float a, float b) {
  float v = 1.0 - u;
  return (3.0 * v * v * a + (3.0 * v * b + u) * u) * u;
}
float arrival(float x) {
  x = clamp(x, 0.0, 1.0);
  float u = x;
  for (int i = 0; i < 5; i++) {
    float v = 1.0 - u;
    float slope = 3.0 * v * v * uCurve.x + 6.0 * v * u * (uCurve.z - uCurve.x) + 3.0 * u * u * (1.0 - uCurve.z);
    u = clamp(u - (cubic(u, uCurve.x, uCurve.z) - x) / max(slope, 1e-3), 0.0, 1.0);
  }
  return cubic(u, uCurve.y, uCurve.w);
}

/* The water's way at q (field ems): the curl of a sum of plane waves, so it
   neither gathers nor empties anywhere, plus its mean drift. */
vec2 current(vec2 q) {
  vec2 g = vec2(0.0);
  float e;
${EDDY_GLSL}
  return vec2(g.y, -g.x) + CURRENT;
}

void main() {
  vec2 px = gl_FragCoord.xy;
  vec2 home = (px - uOrigin) / uFieldEm;

  /* When this place begins: its line's start and how far along it stands,
     blended between lines by nearness, and the cloud's unevenness. */
  float begin = 0.0;
  float weight = 1e-6;
  for (int i = 0; i < LINES; i++) {
    if (i < uLines) {
      vec4 box = uLine[i];
      float tall = max(box.w - box.y, 1.0);
      float off = max(max(box.y - px.y, px.y - box.w), 0.0) / (tall * BLEND);
      float near = 1.0 / (1.0 + off * off * off * off);
      float along = clamp((px.x - box.x) / max(box.z - box.x, 1.0), 0.0, 1.0);
      begin += near * (uBegin[i] + along * uLead);
      weight += near;
    }
  }
  float lag = clamp((fbm(home * 0.55 + uSeed * 0.61 + vec2(3.1, -7.4)) - 0.3) / 0.4, 0.0, 1.0);
  begin = begin / weight + lag * uJitter;
  float spread = 1.0 - arrival((uTime - begin) / uSeconds);

  /* Where the water at this pixel is bringing its ink from: followed
     downstream, the way shortening fast (optics.ts travelCurve), so the ink
     is carried in first and then fills its letter. Averaged along it (the
     filament drawn out) and softened (diffused) by the spread. */
  float stepPx = pow(max(spread, 1e-6), TRAVEL_CURVE) * TRAVEL * uFieldEm / float(STEPS);
  float lod = log2(max(1.0, BLUR * uEm * sqrt(spread)));
  vec2 q = px;
  vec4 drawn = vec4(0.0);
  vec4 there = vec4(0.0);
  float sum = 0.0;
  for (int i = 0; i < STEPS; i++) {
    q += current(q / uFieldEm) * stepPx;
    there = textureLod(uSource, q / uSize, lod);
    drawn += there * float(i + 1);
    sum += float(i + 1);
  }
  vec4 ink = mix(there, drawn / sum, SMEAR * spread);

  /* The study's field, read where the ink came from: the clear water
     between its threads is carried with it. */
  float t = uTime * DRIFT;
  vec2 p = (q - uOrigin) / uFieldEm * SCALE + uSeed;
  vec2 w = vec2(fbm(p * 0.73 + vec2(t * 0.34, 1.7)), fbm(p * 0.73 + vec2(-5.8, -t * 0.27))) - 0.48;
  vec2 r = p + w * TURBULENCE;
  float cloud = fbm(r + vec2(t * 0.13, -t * 0.08));
  float fine = fbm(r * DETAIL + vec2(8.2, -5.1));
  float grain = lattice(r * DETAIL * 4.1);
  float field = (cloud * 0.61 + fine * 0.32) * ((1.0 - GRAIN) / 0.93) + grain * GRAIN;
  /* Its slope at this pixel, taken where every pixel of the quad still
     runs: the threads' edges are never finer than a pixel, and softer the
     further they are spread. */
  float aa = max(EDGE + SOFTEN * spread, fwidth(field) * 0.75);
  float threshold = mix(CUT_WHOLE, CUT_CLEAR, pow(max(spread, 1e-6), CUT_CURVE));
  float kept = smoothstep(threshold - aa, threshold + aa, field);

  /* Grey where it is spread thin, and out of nothing at the very first. */
  float light = mix(1.0, GREY, spread) * smoothstep(1.0, 1.0 - EMERGE, spread);
  ink *= kept * light;

  /* The hand-off: the page's type is under this at uHand. */
  vec4 base = textureLod(uSource, px / uSize, 0.0);
  outColor = ink * ((1.0 - uHand) / max(1.0 - uHand * base.a, 1e-3));
}
`;

export const INK_UNIFORMS = [
  "uSource",
  "uLattice",
  "uSize",
  "uOrigin",
  "uEm",
  "uFieldEm",
  "uTime",
  "uSeed",
  "uLines",
  "uLine",
  "uBegin",
  "uLead",
  "uJitter",
  "uSeconds",
  "uCurve",
  "uHand",
] as const;

export type InkUniform = (typeof INK_UNIFORMS)[number];
