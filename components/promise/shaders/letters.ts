/**
 * ─── Promise · the letters' shaders ───
 *
 * Every letter a quad of the atlas (glyphAtlas.ts), all of them in one
 * instanced draw, and one more instance for the flash; EVERY LETTER'S
 * PLACE WORKED OUT HERE, from the scroll and the clock — the main thread
 * sends a handful of numbers a frame and nothing a letter (assembly.ts,
 * wings.ts, motion.ts ASSEMBLY and FLIGHT).
 *
 * A letter's life, by the scroll `t` past the moment it left its line:
 *
 *   ON ITS LINE (t ≤ 0): not drawn; the page's own letter shows.
 *   FALLING (`fall`): leaving at the page's own speed, carried on up a
 *   little, slowing, falling behind the page and coming down into its
 *   place in the cloud — nearer the eye as it goes (larger, out of
 *   focus), fluttering, turning, glinting.
 *   SETTLING (`settle`, ending at the letter's landing): from the cloud to
 *   its place on the mark, coming into focus, a reflected letter turning
 *   over as it comes.
 *   ON THE MARK: the sheen passes over it; then THE WINGS (wings.ts): its
 *   wing turned up toward the eye about the body's line and seen through
 *   a lens (`wingPoint`, `seen`), every corner of it, so it narrows and
 *   nears as its wing does; lit by its wing's turn and glinting as the
 *   wing passes the light; gathering light before the throw.
 *   THROWN (aBurst, the clap): from the pose it was held in, flown on in
 *   three dimensions (`thrownAt`) — out in the plane, stopped by the air;
 *   toward the eye or away; sinking; tumbling — through the same lens,
 *   ignited and cooling, until it is past the lens or its light is out.
 *   THE STARS: the letters thrown away from the eye hang small in the
 *   dark and scintillate as the promise's stars do, fading as the works
 *   closes over them.
 *   ON THE BLAST'S PLAYHEAD (uBlast: wings.ts), the scroll's, smoothed: a
 *   slow scroll plays it frame by frame, a flick quickly but whole, the
 *   page going back plays it backward, the letters flying home.
 *
 * Everything that moves with the clock is scaled by `air` — how far into
 * the air a letter is, 0 on its line and 0 landed — so a letter is exactly
 * the page's letter when it leaves and exactly its slot when it lands,
 * whatever the time.
 *
 * THE WORKS OVER IT: the works comes up over the held stage (works.css),
 * a solid sheet, and this canvas is over the works. A letter behind it —
 * anything but a letter thrown toward the eye past the works' plane — is
 * hidden under its top edge, as the stage is.
 *
 * Coordinates are CSS px of the canvas (the screen, while the section's
 * air layer is pinned), y down; depths z toward the eye.
 */

export const LETTERS_VERT = /* glsl */ `#version 300 es
precision highp float;

// Per letter.
layout(location = 0) in vec4 aRest;  // its centre on its line (section px), when it leaves, when it lands
layout(location = 1) in vec4 aSlot;  // its centre on the mark (mark px), its turn, its size (< 0: mirrored)
layout(location = 2) in vec4 aUv;    // its cell in the atlas
layout(location = 3) in vec4 aCell;  // the cell's size and the letter's centre in it, CSS px
layout(location = 4) in vec4 aAir;   // its place in the cloud (from its slot, px), nearness, paragraph + 4 x its part (0 fore, 1 hind, 2 antenna)
layout(location = 5) in vec4 aBurst; // when it lets go (px of scroll), its throw in the plane (px, x and y), its depth (-1 away .. 1 toward)

uniform float uScroll;  // the section's scroll: px the screen's top is past the section's
uniform float uLayer;   // where the air layer's top is, section px
uniform float uTime;    // seconds
uniform vec2 uView;     // the canvas, CSS px
uniform vec2 uMark;     // the mark's top left when held, canvas px
uniform float uPin;     // the scroll at which the mark is held
uniform vec4 uHeld;     // a paragraph still making its entrance: its letters wait
uniform vec3 uSpan;     // the fall, the settle and the loosening, px of scroll
uniform float uScreen;  // the screen's height, px
uniform vec3 uSheen;    // where the sheen is (0 at the body, 1 at the wing's tip), its band, its lift
uniform vec2 uMarkHalf; // the mark's axis and half its width, px
uniform vec2 uBody;     // the moth's body, mark px
uniform float uCalm;    // reduced motion: letters fade off their lines and onto the mark, and off it
uniform float uBlast;   // the blast's timeline, seconds (wings.ts): a letter is thrown once past its own moment
uniform float uPinEnd;  // the scroll at which the mark is let go to move on with the page
uniform int uFlashIndex;

// The air's constants (motion.ts ASSEMBLY), in a block of their own.
uniform vec4 uNear;     // grow, dim, -, -
uniform vec4 uSwing;    // swing least, swing most, tilt, rise
uniform vec4 uFlutter;  // a swing every (screens), seconds least, seconds most, -
uniform vec4 uTurn;     // turn, tip, yaw, swoop
uniform vec3 uGlint;    // at, sharpness, strength

// THE WINGS (wings.ts), now and a shutter later.
uniform vec4 uWing;       // the wings' angles: right fore, left fore, right hind, left hind
uniform vec4 uWingAhead;
uniform vec4 uPose;       // pitch, bob (px), lift, charge
uniform vec4 uPoseAhead;  // pitch, bob, -, -
uniform vec4 uWingLight;  // glint at, sharpness, strength; shade
uniform vec2 uCharge;     // the gathering's light and glow
uniform vec2 uShake;      // the camera's shake, px

// THE THROW AND THE BURST.
uniform vec4 uThrow;      // drawn angle, thrown angle, its start and its length (s of the blast)
uniform vec2 uThrowPose;  // the body's rise through the throw (px), the lift
uniform vec4 uLens;       // focal length (px), nearest, fading from (of it), a tip's extra kick
uniform vec4 uBurst;      // the plane's settle, the depth kick's settle (s), sink (px a s²), life (s)
uniform vec4 uToward;     // kick least, most (of the focal length), pace least, most (of it a second)
uniform vec4 uStar;      // a star's kick least, most (of the focal length), its pace least, most (of it a unit)
uniform vec4 uStarLook;  // its pace's settling (units), its life (units), its flashes' strength, its glow
uniform vec2 uTwinkle;   // its twinkle's period least, most (s)
uniform vec4 uHeat;       // half-life (s), ignition, glow, ember
uniform vec4 uTumble;     // spin (rad a s), shutter (s), the ignition's flare (s), -

// THE WORKS over it, and the flash.
uniform vec4 uWorks;      // its top on the canvas (px), its edge (px), the plane past which a letter is in front, its softness
uniform vec2 uFlash;      // strength, radius (px)
uniform float uBlastRate; // the playhead's pace, units a second: the letters' streaks

out vec2 vUv;
out vec4 vCell;     // its cell in the atlas: a smeared read stays inside it
out vec2 vSmear;    // its streak, in the atlas's uv
out float vStreak;  // its streak's length on the screen, px
out float vSpacing; // its streak read every this many px
out float vFocus;   // 0 sharp, 1 at its softest
out float vLight;   // how much of white the letter is drawn with
out float vGlow;    // how much of its softest copy is laid round it
out float vBehind;  // 1 behind the works, 0 in front of it
out float vY;       // canvas px down, for the works' veil
out float vFlash;   // 1: the flash, not a letter

const float TAU = 6.28318530718;
const float PHI = 1.61803398875;
const float PI = 3.14159265;

// A letter's own numbers, fixed by its index: the same letter does the
// same thing every visit.
float hash(float n) {
  return fract(sin(n * 12.9898 + 78.233) * 43758.5453);
}

float smootherstep01(float x) {
  x = clamp(x, 0.0, 1.0);
  return x * x * x * (x * (x * 6.0 - 15.0) + 10.0);
}

mat2 turned(float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return mat2(c, s, -s, c);
}

// A POINT OF THE MOTH IN THREE DIMENSIONS, about its body: rel its place
// on the flat mark (px from the body), its wing's side and angle (turned up
// toward the eye about the body's line), the moth pitched (its head toward
// the eye) and lifted off its engraving.
vec3 wingPoint(vec2 rel, float side, float angle, float pitch, float lift) {
  rel *= 1.0 + lift;
  vec3 p = vec3(rel.x * cos(angle), rel.y, side * rel.x * sin(angle));
  float c = cos(pitch);
  float s = sin(pitch);
  return vec3(p.x, p.y * c + p.z * s, p.z * c - p.y * s);
}

// How much nearer a point at depth z is drawn: the lens.
float lensAt(float z) {
  return uLens.x / max(uLens.x - z, 1.0);
}

// Where a point of the moth is seen on the canvas.
vec2 seen(vec3 p, float bob) {
  return uMark + uBody + vec2(0.0, bob) + p.xy * lensAt(p.z) + uShake;
}

// THE THROW'S ANGLE, on the scroll alone (wings.ts throwAngle is this).
float throwAngle(float scroll) {
  float q = clamp((scroll - uThrow.z) / uThrow.w, 0.0, 1.0);
  return mix(uThrow.x, uThrow.y, q * q);
}

// WHERE A THROWN LETTER IS, about the body in three dimensions, since
// seconds after it let go and at a time: its place when it let go; out in
// the plane, stopped by the air; kicked in depth and carried on; sinking;
// swaying a little on the clock.
vec3 thrownAt(float since, float time, vec3 start, float kick, float pace, float paceSettle, float sway, float sink) {
  float opened = 1.0 - exp(-since / uBurst.x);
  float kicked = 1.0 - exp(-since / uBurst.y);
  // Carried on steadily; or, a star, stopped by the air where it hangs.
  float carried = paceSettle > 0.0 ? paceSettle * (1.0 - exp(-since / paceSettle)) : since;
  vec3 p = start;
  p.xy += aBurst.yz * opened;
  p.z += uLens.x * (kick * kicked + pace * carried);
  p.y += sink * since * since;
  p.x += 6.0 * sin(time * 0.8 + sway) * kicked;
  return p;
}

void off() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  vUv = vec2(0.0);
  vFocus = 0.0;
  vLight = 0.0;
  vGlow = 0.0;
  vStreak = 0.0;
  vFlash = 0.0;
}

void main() {
  // The quad's corner from the vertex's index: two triangles.
  int corner = gl_VertexID % 6;
  vec2 q = vec2(
    (corner == 1 || corner == 2 || corner == 4) ? 1.0 : 0.0,
    (corner == 2 || corner == 4 || corner == 5) ? 1.0 : 0.0
  );
  // Once the air layer is let go it goes on up with the page: what is
  // placed on the screen is carried into it.
  vec2 layer = vec2(0.0, max(0.0, uScroll - uPinEnd));

  // THE FLASH: a quad round the body, its light on the stars' glare.
  if (gl_InstanceID == uFlashIndex) {
    if (uFlash.x <= 0.0) {
      off();
      return;
    }
    vec2 centre = uMark + uBody + vec2(0.0, uThrowPose.x) + uShake + layer;
    vec2 world = centre + (q * 2.0 - 1.0) * uFlash.y;
    gl_Position = vec4(world.x / uView.x * 2.0 - 1.0, 1.0 - world.y / uView.y * 2.0, 0.0, 1.0);
    vUv = q;
    vLight = uFlash.x;
    vGlow = 0.0;
    vFocus = 0.0;
    vStreak = 0.0;
    vBehind = 1.0;
    vY = world.y;
    vFlash = 1.0;
    return;
  }

  vFlash = 0.0;

  float leave = aRest.z;
  float land = aRest.w;
  float t = uScroll - leave;
  int code = int(aAir.w + 0.5);
  int paragraph = code & 3;
  int part = code >> 2;
  bool held = uHeld[paragraph] > 0.5;
  float since = uBlast - aBurst.x;
  if (t <= 0.0 || held || since >= max(uBurst.w, uStarLook.y)) {
    off();
    return;
  }

  float id = float(gl_InstanceID);
  float r1 = hash(id);
  float r2 = hash(id + 0.31);
  float r3 = hash(id + 0.67);
  float r4 = hash(id + 0.93);
  float r5 = hash(id + 0.17);
  float r6 = hash(id + 0.53);

  // How far through each part of its journey. FIRST IT LOOSENS: for
  // the loosening's scroll it rides on with the page where it stood, lifting
  // toward the eye — larger, softer, dimmer — so a line dissolves where it
  // is, into light, before anything of it falls. Then the fall, easing out
  // only: it leaves at the page's speed (below).
  float loosened = t - uSpan.z;
  float x = clamp(loosened / uSpan.x, 0.0, 1.0);
  float fall = x * (2.0 - x);
  float settleFrom = land - uSpan.y;
  float settle = smootherstep01((uScroll - settleFrom) / uSpan.y);
  float air = fall * (1.0 - settle);
  // ITS NEARNESS comes as it loosens, before it falls: soft and dim
  // first, so a falling letter never reads as type over the lines still
  // standing below it.
  float nearing = smoothstep(0.0, uSpan.z, t) * (1.0 - settle);

  // Where it is on its line now (riding with the page as it loosens; the
  // calm fade), and where it falls from: where the page had carried it
  // when it was loose.
  vec2 onLine = vec2(aRest.x, aRest.y - uLayer);
  vec2 left = vec2(aRest.x, aRest.y - leave - uSpan.z);

  // Its place on the mark: below the held place by what the page has
  // still to scroll before the mark is held there.
  vec2 slot = uMark + aSlot.xy + vec2(0.0, max(0.0, uPin - uScroll));
  // Its place in the cloud, in the air: fixed on the screen.
  vec2 cloud = uMark + aSlot.xy + aAir.xy;

  // FALLING. IT LEAVES AT THE PAGE'S SPEED: carried on up a little as the
  // page goes, slowing, falling behind it, then coming down into its place
  // in the cloud from above — so a line comes apart from the page, it is
  // not dropped by it. A cubic: its first handle straight above where it
  // left, by what makes its speed there the page's (the fall eases out
  // from twice its average pace: 3 x 2 x handle / span = 1); its second
  // above the cloud, so it falls into it.
  float f = fall;
  vec2 lift0 = left - vec2(0.0, uSpan.x / 6.0);
  vec2 lift1 = vec2(cloud.x, cloud.y - 0.3 * abs(cloud.y - left.y) - 0.05 * uScreen);
  vec2 falling = mix(
    mix(mix(left, lift0, f), mix(lift0, lift1, f), f),
    mix(mix(lift0, lift1, f), mix(lift1, cloud, f), f),
    f
  );

  // THE FLUTTER, on the scroll and the clock together: a swing side to
  // side, rising at its turns, tilted into them.
  float swing = mix(uSwing.x, uSwing.y, r1);
  float perPx = TAU / (uFlutter.x * uScreen * mix(0.8, 1.25, r2));
  float perSecond = TAU / mix(uFlutter.y, uFlutter.z, r3);
  float phase = t * perPx + uTime * perSecond + r4 * TAU;
  vec2 flutter = vec2(swing * sin(phase), -swing * uSwing.w * cos(2.0 * phase));
  float tilt = -uSwing.z * sin(phase);
  // The slow wander of the cloud, never coming round the same (two sines
  // a golden ratio apart).
  float wanderPhase = uTime * perSecond * 0.37 + r2 * TAU;
  vec2 wander = vec2(sin(wanderPhase), sin(wanderPhase * PHI + r1 * TAU)) * vec2(14.0, 8.0);
  vec2 floating = (loosened > 0.0 ? falling : onLine) + (flutter + wander) * air;

  // SETTLING: from the cloud to the slot, on a slight curve off the
  // straight, one side or the other.
  vec2 way = slot - floating;
  vec2 across = vec2(-way.y, way.x);
  float sideOfWay = r3 < 0.5 ? -1.0 : 1.0;
  vec2 position = mix(floating, slot, settle) + across * sideOfWay * uTurn.w * sin(PI * settle) * (0.4 + 0.6 * r1);

  // ITS TURN in the plane: none on its line, its slot's landed, the
  // flake's tilt and a slow turn of its own in the air.
  float turn = uTurn.x * (r2 * 2.0 - 1.0) * sin(t * perPx * 0.21 + r1 * TAU);
  float angle = aSlot.z * settle + (tilt + turn) * air;

  // ITS FACE: tipped about the horizontal and the vertical in the air (a
  // flake turning to the light and away), and a reflected letter turned
  // over as it settles — edge-on at the middle of its settle.
  float tip = uTurn.y * sin(phase * 0.5 + r3 * TAU) * air;
  float yaw = uTurn.z * sin(phase * 0.5 * PHI + r4 * TAU) * air;
  bool mirrored = aSlot.w < 0.0;
  float over = mirrored ? PI * settle : 0.0;
  vec2 face = vec2(cos(over + yaw), cos(tip));

  // ITS SIZE: the slot's landed; nearer in the air.
  float nearness = aAir.z;
  float grow = 1.0 + uNear.x * nearness * nearing;
  float size = mix(1.0, abs(aSlot.w), settle) * grow;

  // THE GLINT: its face meeting the light.
  float glint = pow(max(cos(tip + yaw * 0.5 - uGlint.x), 0.0), uGlint.y) * uGlint.z * air;

  // ITS LIGHT: the copy's 80%, spread as it comes nearer, and less of it
  // reaching the eye as it turns edge-on (a flake seen by its edge is a
  // sliver, not a line of light); on the mark, lifted as the sheen's band
  // passes over it (from the body outward).
  float light = 0.8 / (1.0 + uNear.y * nearness * nearing) * mix(0.3, 1.0, abs(face.x * face.y));
  float landed = step(0.999, settle);
  float outward = abs(aSlot.x - uMarkHalf.x) / uMarkHalf.y;
  float band = exp(-pow((outward - uSheen.x) / uSheen.y, 2.0));
  light += uSheen.z * band * landed;
  float glow = glint * 0.35;
  float focus = nearness * nearing;

  // ITS WING: which, and which side of the body.
  float side = aSlot.x >= uMarkHalf.x ? 1.0 : -1.0;
  bool antenna = part == 2;
  vec2 rightLeft = part == 1 ? uWing.zw : uWing.xy;
  vec2 rightLeftAhead = part == 1 ? uWingAhead.zw : uWingAhead.xy;
  float wing = antenna ? 0.0 : (side > 0.0 ? rightLeft.x : rightLeft.y);
  float wingAhead = antenna ? 0.0 : (side > 0.0 ? rightLeftAhead.x : rightLeftAhead.y);
  vec2 body = uMark + uBody;

  // The three ways a letter is drawn: in the air and onto the mark (flat,
  // as it always was), POSED with its wing, or THROWN.
  bool calm = uCalm > 0.5;
  bool thrown = since > 0.0 && !calm;
  bool posed = !thrown && settle > 0.0 && !calm;

  vec2 delta = vec2(0.0);   // its way on the screen over the shutter
  vec2 across2 = vec2(1.0); // the screen's px a px of its own drawing, each way, before its turn
  float lens = 1.0;
  vec3 centre3 = vec3(0.0);
  float behind = 1.0;

  if (calm) {
    // Reduced motion: no flight. It fades off its line and onto its slot,
    // and off it again when the others would be thrown.
    position = settle > 0.0 ? slot : onLine;
    angle = settle > 0.0 ? aSlot.z : 0.0;
    size = settle > 0.0 ? abs(aSlot.w) : 1.0;
    face = vec2(settle > 0.0 && mirrored ? -1.0 : 1.0, 1.0);
    focus = 0.0;
    glow = 0.0;
    light = 0.8 * (settle > 0.0 ? settle : 1.0 - fall);
    if (since > 0.0) light *= 1.0 - smoothstep(0.0, 0.4 * uBurst.w, since);
  } else if (posed) {
    // ON THE MARK, WITH ITS WING. Its centre seen now and a shutter later
    // (the wings' pose ahead: the scroll and the clock moved on by it),
    // for its streak; its corners posed one by one below.
    vec2 rel = slot - body;
    vec3 now3 = wingPoint(rel, side, wing, uPose.x, uPose.z);
    vec3 ahead3 = wingPoint(rel, side, wingAhead, uPoseAhead.x, uPose.z);
    delta = (seen(ahead3, uPoseAhead.y) - seen(now3, uPose.y)) * settle;
    lens = lensAt(now3.z);
    across2 = vec2(max(abs(cos(wing)), 0.25), 1.0) * lens * (1.0 + uPose.z);
    // THE WING'S LIGHT: darker as it turns from the light, a flash as it
    // passes the light's angle (each wing at its own moment: the yaw
    // parts them); the antennae do not beat. And as the moth gathers, its
    // letters brighten and gather a glow.
    float wingGlint = antenna ? 0.0 : pow(max(cos(wing - uWingLight.x), 0.0), uWingLight.y) * uWingLight.z;
    light *= mix(1.0, max(cos(wing), 0.0), uWingLight.w);
    light += wingGlint + uCharge.x * uPose.w;
    glow += wingGlint * 0.35 + uCharge.y * uPose.w;
  } else if (thrown) {
    // THROWN. From where it was held as it let go — its wing at the
    // throw's angle then — flown on in three dimensions.
    vec2 rel = uMark + aSlot.xy - body;
    float released = throwAngle(aBurst.x);
    vec3 start = wingPoint(rel, side, antenna ? 0.0 : released, 0.0, uThrowPose.y);
    bool toward = aBurst.w > 0.0;
    float strength = abs(aBurst.w);
    float kick = toward
      ? mix(uToward.x, uToward.y, r5) + uLens.w * clamp(outward, 0.0, 1.0)
      : -mix(uStar.x, uStar.y, r5);
    float pace = toward ? mix(uToward.z, uToward.w, strength) : -mix(uStar.z, uStar.w, strength);
    float paceSettle = toward ? 0.0 : uStarLook.x;
    float sway = r6 * TAU;
    // Thrown at the eye, a letter's path bends down; a star hangs.
    float sink = toward ? uBurst.z : 0.0;
    centre3 = thrownAt(since, uTime, start, kick, pace, paceSettle, sway, sink);
    float toLens = centre3.z / uLens.x;
    if (toLens >= uLens.y || (!toward && since >= uStarLook.y) || (toward && since >= uBurst.w)) {
      off();
      return;
    }
    vec3 ahead3 = thrownAt(since + uBlastRate * uTumble.y, uTime + uTumble.y, start, kick, pace, paceSettle, sway, sink);
    position = seen(centre3, uThrowPose.x) + layer;
    delta = seen(ahead3, uThrowPose.x) - seen(centre3, uThrowPose.x);
    lens = lensAt(centre3.z);
    size = abs(aSlot.w) * (1.0 + uThrowPose.y);
    across2 = vec2(lens);
    // ITS TUMBLE: turning in the plane and over, faster the harder it
    // was thrown; glinting as its face meets the light.
    // A star slows its tumble as it comes to hang.
    float spun = uTumble.x * (toward ? since : uStarLook.x * (1.0 - exp(-since / uStarLook.x)));
    angle = aSlot.z + (r6 * 2.0 - 1.0) * 0.5 * spun;
    float tumbleYaw = (r2 * 2.0 - 1.0) * spun;
    float tumbleTip = (r3 * 2.0 - 1.0) * 0.7 * spun;
    face = vec2(cos((mirrored ? PI : 0.0) + tumbleYaw), cos(tumbleTip));
    float flicked = pow(max(cos(tumbleTip + tumbleYaw * 0.5 - uGlint.x), 0.0), uGlint.y) * uGlint.z;
    // ITS LIGHT: ignited toward white as it lets go, cooling to its ember
    // with a glow round it while hot, flickering unevenly as it dies;
    // toward the eye its light spread as it nears (and gone at the lens),
    // away it dims with the distance; all of it out by its life's end.
    float heat = exp2(-since / uHeat.x);
    float ignite = uHeat.y * exp(-pow(since / uTumble.z, 2.0));
    float cooled = uHeat.w + (1.0 - uHeat.w) * heat;
    float flicker = 1.0 - (1.0 - heat) * 0.35 * (0.5 + 0.5 * sin(uTime * 9.0 + r4 * TAU) * sin(uTime * 9.0 * PHI + r1 * TAU));
    if (toward) {
      float reach = (1.0 - smoothstep(uLens.z, uLens.y, toLens)) / (1.0 + 0.08 * (lens - 1.0));
      float end = 1.0 - smoothstep(0.8 * uBurst.w, uBurst.w, since);
      light = (0.8 * cooled * flicker * mix(0.3, 1.0, abs(face.x * face.y)) + flicked * heat) * reach * end + ignite * end;
      glow = (uHeat.z * heat + 0.05 + flicked * 0.35) * reach * end + ignite * 0.2 * end;
      // SHARP UNTIL IT IS CLOSE — a letter, read, flying at the eye — then
      // out of focus as it nears the lens.
      focus = smoothstep(0.35, 0.85, toLens);
    } else {
      // A STAR: hanging small in the dark as its ignition cools, then
      // glowing and SCINTILLATING as the promise's stars do — a steady
      // light, and over it sharp flashes on two periods a golden ratio
      // apart, its own (uneven, never a pulse) — and fading out over the
      // last of its life, as the works closes over it.
      float hangs = smoothstep(0.04, 0.25, since);
      float period = mix(uTwinkle.x, uTwinkle.y, r6);
      float beat = uTime / period + r4;
      float twinkle = pow(max(sin(TAU * beat), 0.0), 24.0) + 0.6 * pow(max(sin(TAU * beat * PHI + r2 * TAU), 0.0), 40.0);
      float fades = 1.0 - smoothstep(0.55 * uStarLook.y, uStarLook.y, since);
      float burning = 0.8 * cooled * flicker * mix(0.3, 1.0, abs(face.x * face.y));
      float starry = 0.65 + uStarLook.z * twinkle;
      light = (mix(burning, starry, hangs) * fades + ignite) * exp(toLens / 1.6);
      glow = (mix(uHeat.z * heat + 0.05, uStarLook.w * (0.45 + twinkle), hangs) * fades + ignite * 0.2) * exp(toLens / 1.6);
      // Small and nearly sharp: a point of light that is still a letter.
      focus = 0.35 * smoothstep(0.0, 0.8, -toLens);
    }
    // In front of the works once past its plane.
    behind = toward ? 1.0 - smoothstep(uWorks.z - uWorks.w, uWorks.z + uWorks.w, toLens) : 1.0;
  }

  // THE STREAK: its way over the shutter, at most 8x its height on the
  // screen and a fifth of the screen; in its own drawing, its way turned
  // back by its turn, undone of its foreshortening, size and face; its
  // quad grown by half the streak each way, so the smear has room (reads
  // outside the cell are dropped in the fragment stage).
  vec2 sized = face * size;
  float height = max(aCell.y * size * lens * 0.45, 1.0);
  float streak = length(delta);
  float most = min(height * 8.0, 0.2 * uScreen);
  if (streak > most) {
    delta *= most / streak;
    streak = most;
  }
  if (streak < 0.5) {
    delta = vec2(0.0);
    streak = 0.0;
  }
  vec2 inLetter = transpose(turned(angle)) * (delta / across2);
  vec2 smear = inLetter / (sign(sized) * max(abs(sized), vec2(0.2)));
  vec2 inCell = q * aCell.xy + (q * 2.0 - 1.0) * abs(smear) * 0.5;

  // The corner, about the letter's centre: flipped, sized, turned — and
  // then, on the mark, posed with its wing; thrown, seen through the lens.
  vec2 local = turned(angle) * ((inCell - aCell.zw) * sized);
  vec2 world;
  if (posed) {
    vec2 onMark = position + local;
    vec2 posedAt = seen(wingPoint(onMark - body, side, wing, uPose.x, uPose.z), uPose.y);
    world = mix(onMark, posedAt, settle);
  } else if (thrown) {
    world = position + local * lens;
  } else {
    world = position + local;
  }

  gl_Position = vec4(world.x / uView.x * 2.0 - 1.0, 1.0 - world.y / uView.y * 2.0, 0.0, 1.0);
  vec2 uvPerPx = (aUv.zw - aUv.xy) / aCell.xy;
  vUv = aUv.xy + inCell * uvPerPx;
  vCell = aUv;
  vSmear = smear * uvPerPx;
  vStreak = streak;
  // Out of focus as it recedes or nears; and a little soft while it
  // streaks, so the exposure's samples run together.
  vFocus = max(focus, streak > 1.0 ? 0.3 : 0.0);
  // The streak read every 2 screen px, or as far apart as its blur is
  // wide (a soft letter's samples run together anyway: 1.5 of its blur's
  // sigma apart is still smooth); at most 32 reads, and a letter nearer
  // than twice its size at most 12 — the GPU's cost is its area times
  // its reads, and a near letter's area grows as the lens squared (read
  // every 2px, the burst held the GPU 300ms a frame at 1440).
  float blur = 3.2 * size * lens * vFocus;
  vSpacing = max(max(2.0, 1.5 * blur), streak / (lens > 2.0 ? 12.0 : 32.0));
  vLight = light;
  vGlow = glow;
  vBehind = behind;
  vY = world.y;
}
`;

export const LETTERS_FRAG = /* glsl */ `#version 300 es
precision highp float;

uniform sampler2D uAtlas;
uniform vec4 uWorks; // the works' top on the canvas (px), its edge (px), -, -

in vec2 vUv;
in vec4 vCell;
in vec2 vSmear;
in float vStreak;
in float vSpacing;
in float vFocus;
in float vLight;
in float vGlow;
in float vBehind;
in float vY;
in float vFlash;

out vec4 outColor;

// SMEAR SAMPLES: at most 32 (vSpacing keeps a streak under it); a letter
// that is not moving reads once.
const int SMEAR_MOST = 32;

// The atlas at a point, nothing outside the letter's own cell (its
// neighbours there).
vec3 readCell(vec2 uv, vec2 dx, vec2 dy) {
  vec2 inside = step(vCell.xy, uv) * step(uv, vCell.zw);
  return textureGrad(uAtlas, uv, dx, dy).rgb * inside.x * inside.y;
}

void main() {
  // BEHIND THE WORKS, hidden under its top edge as the stage under it is
  // (a pixel's ramp: the edge antialiased).
  float covered = vBehind * smoothstep(uWorks.x, uWorks.x + uWorks.y, vY);
  if (vFlash > 0.5) {
    // THE FLASH, on the stars' glare: a core and a power-law tail, eased to
    // nothing at its edge (promise.css: (1 + r/0.15)^-2 (1 - r^2)^2).
    float r = min(length(vUv * 2.0 - 1.0), 1.0);
    float edge = 1.0 - r * r;
    float light = vLight / ((1.0 + r / 0.15) * (1.0 + r / 0.15)) * edge * edge * (1.0 - covered);
    outColor = vec4(vec3(light), light);
    return;
  }
  // Its level by its size on the screen (a landed letter is drawn from a
  // finer copy than the screen's), named, never left to texture().
  vec2 dx = dFdx(vUv);
  vec2 dy = dFdy(vUv);
  vec3 copies;
  if (vStreak < 1.0) {
    copies = readCell(vUv, dx, dy);
  } else {
    // THE EXPOSURE: the letter averaged along its streak.
    int count = int(clamp(ceil(vStreak / vSpacing), 2.0, float(SMEAR_MOST)));
    copies = vec3(0.0);
    for (int k = 0; k < SMEAR_MOST; k += 1) {
      if (k >= count) break;
      float along = float(k) / float(count - 1) - 0.5;
      copies += readCell(vUv + vSmear * along, dx, dy);
    }
    copies /= float(count);
  }
  // Out of focus as a mix of the atlas's three copies: sharp to a little
  // soft over the first half, to its softest over the second.
  float a = vFocus < 0.5
    ? mix(copies.r, copies.g, vFocus * 2.0)
    : mix(copies.g, copies.b, vFocus * 2.0 - 1.0);
  // Its light, toward white; and its softest copy laid round it as glow.
  float alpha = (a * min(1.0, vLight) + copies.b * vGlow) * (1.0 - covered);
  outColor = vec4(vec3(min(alpha, 1.0)), min(alpha, 1.0));
}
`;
