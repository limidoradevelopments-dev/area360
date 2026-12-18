/**
 * ─── Break · the frame breaking, in GLSL ───
 *
 * The frame break of a call to act over the scene (ui/FrameBreak), drawn by
 * the scene itself where the browser cannot read its backdrop (Safari,
 * Firefox: break.ts): the same strata as the page draws with backdrop
 * filters (ui/frame-break.css) — the frame round the word cut through its
 * middle (two cuts; or one, the two meeting at its centre and the middle
 * stratum empty), each stratum thrown across and softened across,
 * its ends feathered into the whole frame — and the echo over them, a soft
 * double faded out to the layer's edge. From a copy of the finished frame
 * taken on the GPU (no readback).
 *
 * THE FRAME'S OTHER PIECES (ui/motion.ts FRAME_BREAK.shards) are the same
 * program drawn over each one's own box, all foot stratum (the cuts at 0),
 * thrown down as well as across and a little lighter or darker (uPiece),
 * and BLENDED over what is drawn: the copy is the whole frame, and a piece
 * lying over the strata put it back under its own faded ends.
 *
 * Positions are device px from the canvas's bottom-left (gl_FragCoord).
 */

export const BREAK_FRAG = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;

/* The finished frame round the layer (RGB8, NEAREST), where that copy
   starts (device px) and its size. */
uniform sampler2D uFrame;
uniform vec4 uCopy;
/* The layer: its left and bottom (device px) and its size. */
uniform vec4 uLayer;
/* The two cuts, device px down from the layer's top (equal: one cut, the
   middle stratum never chosen). */
uniform vec2 uCuts;
/* Each stratum's throw and its softness across (a Gaussian's sigma),
   device px; where its span starts and ends, shares of the layer's width
   in from each side. */
uniform vec3 uShift;
uniform vec3 uSoft;
uniform vec3 uFrom;
uniform vec3 uTo;
/* The share of a stratum's length each end fades over, and of the outer
   strata's height that fades in from the layer's top and foot (frame-
   break.css --size-frame-break-feather, --size-frame-break-fade). */
uniform vec2 uFeather;
/* The echo's drift and sigma (device px), and its light. */
uniform vec3 uEcho;
/* A piece's throw down (device px) and its light, and 1 for a piece; the
   strata's: 0, 1, 0. */
uniform vec3 uPiece;

out vec4 outColor;

vec3 frameAt(vec2 p) {
  vec2 q = clamp(floor(p) - uCopy.xy, vec2(0.0), uCopy.zw - 1.0);
  return texelFetch(uFrame, ivec2(q), 0).rgb;
}

/* The frame at p softened across: a Gaussian, nine taps over two sigmas
   either side (an SVG blur's own spread, near enough at these widths). */
vec3 across(vec2 p, float sigma) {
  if (sigma < 0.5) return frameAt(p);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int k = -4; k <= 4; k++) {
    float w = exp(-0.125 * float(k * k));
    sum += frameAt(p + vec2(float(k) * 0.5 * sigma, 0.0)) * w;
    total += w;
  }
  return sum / total;
}

void main() {
  vec2 p = gl_FragCoord.xy;
  vec2 q = (p - uLayer.xy) / uLayer.zw;
  float down = uLayer.y + uLayer.w - p.y;
  int i = down < uCuts.x ? 0 : (down < uCuts.y ? 1 : 2);

  vec3 color = frameAt(p);
  /* THE STRATUM, its ends feathered (a CSS linear mask over its span), and
     the outer two fading in toward the word from the layer's top and foot. */
  float along = (q.x - uFrom[i]) / max(1.0 - uFrom[i] - uTo[i], 1e-4);
  float band = clamp(along / uFeather.x, 0.0, 1.0) * clamp((1.0 - along) / uFeather.x, 0.0, 1.0);
  if (i == 0) band *= clamp(down / (uFeather.y * uCuts.x), 0.0, 1.0);
  if (i == 2) band *= clamp((uLayer.w - down) / (uFeather.y * (uLayer.w - uCuts.y)), 0.0, 1.0);
  if (uPiece.z > 0.5) {
    outColor = vec4(frameAt(p - vec2(uShift[i], -uPiece.x)) * uPiece.y, band);
    return;
  }
  if (band > 0.0) color = mix(color, across(p - vec2(uShift[i], 0.0), uSoft[i]), band);

  /* THE ECHO over it: whole to 40% of the way out, gone at the edge (a CSS
     radial mask to the closest side). */
  float lit = uEcho.z * clamp((1.0 - length((q - 0.5) * 2.0)) / 0.6, 0.0, 1.0);
  if (lit > 0.0) color = mix(color, across(p - vec2(uEcho.x, 0.0), uEcho.y), lit);
  outColor = vec4(color, 1.0);
}
`;
