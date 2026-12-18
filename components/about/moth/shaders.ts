/**
 * ─── About · the resting moth · its shaders ───
 *
 * The moth at rest on its surface, drawn twice over: FIRST ITS SHADOW on
 * the surface, then ITSELF (engine.ts). Two programs, one each for its
 * letters (a quad of the promise's atlas each, all in one instanced draw)
 * and its wings' membranes (a quad a wing); each in either mode.
 *
 * THE POSE (rest.ts), as the promise's flight poses its moth: a point of
 * the flat mark, about the body, turned up toward the eye about the body's
 * line by its wing's dihedral (`posed`); an antenna's point turned about
 * the antenna's base and held up off the surface toward its tip. Then the
 * moth is turned on the surface (its heading) and placed.
 *
 *   ITSELF      seen through a long lens: a raised point drawn a little
 *               nearer (larger). The membranes' quads are planes, so their
 *               clip w carries the lens and the picture on them is laid
 *               true.
 *   ITS SHADOW  where each point casts on the surface, `uHeight` under the
 *               body's plane: moved across the screen by its height along
 *               the light (`uShadow.xy`, the screen's, not the moth's), as
 *               soft as it is high, and fainter (`uFall`).
 *
 * Coordinates are CSS px of the canvas, y down; heights toward the eye.
 */

const POSE = /* glsl */ `
uniform vec2 uView;        // the canvas, CSS px
uniform vec2 uBody;        // the body on the canvas, px
uniform vec2 uBodyMark;    // the body on the mark (from its top left), px
uniform vec2 uHeading;     // the moth's turn on the surface: cos, sin
uniform vec4 uWing;        // the dihedrals: right fore, left fore, right hind, left hind
uniform vec3 uAntenna;     // the antennae's turns (right, left: outward), their lift (px a px)
uniform vec2 uAntennaBase; // the right antenna's base on the mark, px
uniform float uFocal;      // the lens, px
uniform float uHeight;     // the body's plane above the surface, px
uniform vec4 uShadow;      // its way across the screen a px of height (x, y), its softening a px, its strength
uniform float uFall;       // the height at which it is half as dark, px
uniform float uMode;       // 0 the shadow, 1 the moth
uniform float uShown;      // its light, 0 to 1

mat2 turned(float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return mat2(c, s, -s, c);
}

float wingOf(float part, float side) {
  vec2 rightLeft = part < 0.5 ? uWing.xy : uWing.zw;
  return side > 0.0 ? rightLeft.x : rightLeft.y;
}

// A point of the moth in three dimensions about its body: on the flat mark
// at onMark (px from its top left), of a part (0 fore, 1 hind, 2 antenna)
// on a side (1 right, -1 left).
vec3 posed(vec2 onMark, float part, float side) {
  vec2 rel = onMark - uBodyMark;
  if (part > 1.5) {
    vec2 base = uAntennaBase - uBodyMark;
    base.x *= side;
    vec2 along = rel - base;
    float turn = side > 0.0 ? uAntenna.x : -uAntenna.y;
    return vec3(base + turned(turn) * along, uAntenna.z * length(along));
  }
  float angle = wingOf(part, side);
  return vec3(rel.x * cos(angle), rel.y, side * rel.x * sin(angle));
}

float lensAt(float z) {
  return uFocal / max(uFocal - z, 1.0);
}

mat2 heading() {
  return mat2(uHeading.x, uHeading.y, -uHeading.y, uHeading.x);
}

// The moth itself: where a point is seen.
vec2 seenAt(vec3 p) {
  return uBody + heading() * (p.xy * lensAt(p.z));
}

// Its shadow: where a point casts on the surface.
vec2 castAt(vec3 p) {
  return uBody + (heading() * p.xy + uShadow.xy * (p.z + uHeight)) * lensAt(-uHeight);
}

vec2 toClip(vec2 at) {
  return vec2(at.x / uView.x * 2.0 - 1.0, 1.0 - at.y / uView.y * 2.0);
}

vec2 corner() {
  int v = gl_VertexID;
  return vec2((v == 1 || v == 4 || v == 5) ? 1.0 : 0.0, (v == 2 || v == 3 || v == 5) ? 1.0 : 0.0);
}
`;

export const LETTERS_VERT = /* glsl */ `#version 300 es
precision highp float;

layout(location = 0) in vec4 aSlot;  // its centre on the mark (px from its top left), its turn, its size (< 0: mirrored)
layout(location = 1) in vec4 aUv;    // its cell in the atlas
layout(location = 2) in vec4 aCell;  // the cell's size and the letter's centre in it, CSS px at the copy's size
layout(location = 3) in vec4 aKind;  // its part (0 fore, 1 hind, 2 antenna), its side (1 right, -1 left)
${POSE}
uniform vec4 uLight; // its light, a glint's strength, the angle it glints at, its sharpness
uniform float uRestGlint; // the glint at rest, taken off (none at rest)

out vec2 vUv;
out vec4 vCell;
out float vSoft;
out float vAlpha;

void main() {
  vec2 q = corner();
  float size = abs(aSlot.w);
  vec2 face = vec2(aSlot.w < 0.0 ? -1.0 : 1.0, 1.0);
  vec2 local = turned(aSlot.z) * ((q * aCell.xy - aCell.zw) * face * size);
  vec3 p = posed(aSlot.xy + local, aKind.x, aKind.y);

  vec2 at;
  if (uMode < 0.5) {
    at = castAt(p);
    float h = max(p.z + uHeight, 0.0);
    vSoft = clamp(h * uShadow.z, 0.0, 1.0);
    vAlpha = uShadow.w / (1.0 + h / uFall) * uShown;
  } else {
    at = seenAt(p);
    vSoft = 0.0;
    // A GLINT as its wing turns toward the light: none at rest.
    float glint = 0.0;
    if (aKind.x < 1.5) {
      float wing = wingOf(aKind.x, aKind.y);
      glint = max(pow(max(cos(wing - uLight.z), 0.0), uLight.w) * uLight.y - uRestGlint, 0.0);
    }
    vAlpha = (uLight.x + glint) * uShown;
  }
  gl_Position = vec4(toClip(at), 0.0, 1.0);
  vUv = mix(aUv.xy, aUv.zw, q);
  vCell = aUv;
}
`;

export const LETTERS_FRAG = /* glsl */ `#version 300 es
precision highp float;

uniform sampler2D uAtlas;
uniform float uMode;

in vec2 vUv;
in vec4 vCell;
in float vSoft;
in float vAlpha;

out vec4 outColor;

void main() {
  // Its level by its size on the screen, named, never left to texture();
  // nothing read outside its own cell (its neighbours are there).
  vec2 inside = step(vCell.xy, vUv) * step(vUv, vCell.zw);
  vec3 copies = textureGrad(uAtlas, vUv, dFdx(vUv), dFdy(vUv)).rgb * inside.x * inside.y;
  if (uMode < 0.5) {
    // Its shadow: its soft copies, black, as soft as it is high.
    float a = mix(copies.g, copies.b, vSoft) * vAlpha;
    outColor = vec4(0.0, 0.0, 0.0, a);
  } else {
    float a = min(copies.r * vAlpha, 1.0);
    outColor = vec4(vec3(a), a);
  }
}
`;

export const MEMBRANE_VERT = /* glsl */ `#version 300 es
precision highp float;

layout(location = 0) in vec4 aWing; // its part (0 fore, 1 hind), its side (1 right, -1 left)
${POSE}
uniform vec4 uBox;       // the texture's box on the right half of the mark, px: x from, y from, x to, y to
uniform float uAxis;     // the mark's mirror line, px
uniform vec4 uSheen;     // its sheen's strength, the angle it shines at, its sharpness, the sheen at rest

out vec2 vTex;
out float vSoft;
out float vAlpha;
out float vSheen;
flat out float vPart;

void main() {
  vec2 q = corner();
  vec2 right = mix(uBox.xy, uBox.zw, q);
  vec2 onMark = aWing.y > 0.0 ? right : vec2(2.0 * uAxis - right.x, right.y);
  vec3 p = posed(onMark, aWing.x, aWing.y);
  vTex = q;
  vPart = aWing.x;
  if (uMode < 0.5) {
    gl_Position = vec4(toClip(castAt(p)), 0.0, 1.0);
    float h = max(p.z + uHeight, 0.0);
    vSoft = clamp(h * uShadow.z, 0.0, 1.0);
    vAlpha = uShadow.w / (1.0 + h / uFall) * uShown;
    vSheen = 0.0;
  } else {
    // A plane through a lens: its w carries the lens, so the picture on it
    // is laid true (perspective-correct).
    float w = 1.0 / lensAt(p.z);
    gl_Position = vec4(toClip(seenAt(p)) * w, 0.0, w);
    vSoft = 0.0;
    vAlpha = uShown;
    float wing = wingOf(aWing.x, aWing.y);
    vSheen = max(pow(max(cos(wing - uSheen.y), 0.0), uSheen.z) * uSheen.x - uSheen.w, 0.0) * uShown;
  }
}
`;

export const MEMBRANE_FRAG = /* glsl */ `#version 300 es
precision highp float;

uniform sampler2D uMembrane;
uniform float uMode;
uniform float uDark;   // the share of the surface's light the membrane takes

in vec2 vTex;
in float vSoft;
in float vAlpha;
in float vSheen;
flat in float vPart;

out vec4 outColor;

void main() {
  vec4 t = textureGrad(uMembrane, vTex, dFdx(vTex), dFdy(vTex));
  float sharp = vPart < 0.5 ? t.r : t.g;
  float soft = vPart < 0.5 ? t.b : t.a;
  if (uMode < 0.5) {
    outColor = vec4(0.0, 0.0, 0.0, mix(sharp, soft, vSoft) * vAlpha);
  } else {
    // Dust over the surface: a share of its light taken, a sheen given.
    outColor = vec4(vec3(sharp * vSheen), sharp * uDark * vAlpha);
  }
}
`;
