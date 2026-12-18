/**
 * ─── cta-images ───
 *
 * npm run cta-images: the closing section's two drawings, from their
 * sources (components/cta).
 *
 *   THE PORTRAIT — assets/sources/cta/portrait.png (the user's, 1024 ×
 *   1536) as one grey WebP, public/cta/portrait.webp: the picture its scene
 *   reads (cta/portrait/engine.ts) and, where there is no scene, the still
 *   the stylesheet blurs. Grey, because the page's pictures are and the
 *   scene reads one channel; its own size, because the scene blurs it
 *   across a twentieth of its width: finer is never seen. 1.6 MB → 54 KB.
 *
 *   THE RING — the pen's stroke round "Book a call", drawn from the user's
 *   frame (the same hand: in from the left along the foot, round the right,
 *   over the top, down the left, and out along the foot as the brush runs
 *   dry): its ink one file, public/cta/ring.svg, that every ring on the
 *   page points at (in the page itself it was ~5 KB twice, in the markup
 *   and in React's copy of it), and the pen's way along it, components/
 *   cta/ring.json. The ink is not a stroke: its edge wanders, it
 *   swells where the hand leans and splits into bristles where it runs
 *   out, from a seeded noise, so it is the same drawing on every run. The
 *   way is what draws it in (HandRing's masks). IN TWO PARTS, met at the
 *   top of the ring: its end crosses over its beginning, and drawn in by
 *   one way the crossing would show the end before the hand had got there.
 *
 * Re-run whenever the portrait changes or a number here does.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const root = path.resolve(import.meta.dirname, "..");
const require = createRequire(import.meta.url);
const sharp = require("sharp");
const at = (p) => path.join(root, p);

/* ── The portrait ── */
const QUALITY = 90;
fs.mkdirSync(at("public/cta"), { recursive: true });
const portrait = await sharp(at("assets/sources/cta/portrait.png"))
  .flatten({ background: "#0A0A0A" })
  .greyscale()
  .webp({ quality: QUALITY, effort: 6 })
  .toFile(at("public/cta/portrait.webp"));
console.log(`cta-images: portrait.webp ${portrait.width} × ${portrait.height}, ${portrait.size} bytes`);

/* ── The ring ── */

/* Its box, and the pen's way through it, read off the user's frame at six
   times its size (the ellipse ~210 px across there). */
const BOX = { w: 1240, h: 410 };
const WAY = [
  [4, 343], [210, 341], [420, 339], [640, 333], [830, 321], [980, 306], [1110, 280],
  [1192, 243], [1221, 200], [1192, 152], [1104, 99], [968, 52], [810, 22], [640, 9], [440, 19],
  [270, 50], [112, 100], [34, 142], [8, 184], [34, 232], [116, 274], [260, 317], [420, 352],
  [580, 374], [740, 390], [920, 397],
];

/* How wide the ink is along the way (0 to 1): in as a hair, swelling round
   the right, leaning over the left and the foot, out as it dries. */
const INK = [
  [0, 1], [0.1, 3], [0.24, 5], [0.34, 10], [0.42, 13], [0.55, 13], [0.66, 17], [0.74, 18],
  [0.8, 17], [0.86, 20], [0.91, 22], [0.955, 11], [1, 2],
];

/* Where the brush splits: each bristle a strand beside the way (its
   offset, its width, where along the way it runs). */
const BRISTLES = [
  [-9, 3.4, 0.84, 0.945], [9, 3, 0.82, 0.93], [-4, 4, 0.93, 0.965], [5, 3, 0.94, 0.975],
  [0, 2.4, 0.962, 0.985], [-3, 1.8, 0.972, 1], [3, 1.4, 0.98, 0.998], [7, 1.6, 0.51, 0.575], [-8, 1.6, 0.44, 0.485],
];
/* The body of the stroke ends here: past it, only bristles. */
const BODY_ENDS = 0.95;

let state = 0x5eed1e;
const random = () => {
  state ^= state << 13;
  state ^= state >>> 17;
  state ^= state << 5;
  return (state >>> 0) / 4294967296;
};
/** Smooth noise along a line: random heights `pitch` apart, eased between. */
function noise(pitch) {
  const heights = Array.from({ length: Math.ceil(1 / pitch) + 3 }, () => random() * 2 - 1);
  return (t) => {
    const x = t / pitch;
    const i = Math.floor(x);
    const f = x - i;
    const s = f * f * (3 - 2 * f);
    return heights[i] * (1 - s) + heights[i + 1] * s;
  };
}

/* The way as a Catmull–Rom curve, walked at even steps. */
function curve(points, per = 24) {
  const out = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    for (let k = 0; k < per; k += 1) {
      const t = k / per;
      out.push([0, 1].map((a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t ** 3)));
    }
  }
  out.push(points[points.length - 1]);
  return out;
}
const fine = curve(WAY);
const lengths = [0];
for (let i = 1; i < fine.length; i += 1) lengths.push(lengths[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
const total = lengths[lengths.length - 1];
/** The point a share `t` along the way, and the way's normal there. */
function along(t) {
  const want = t * total;
  let i = lengths.findIndex((l) => l >= want);
  if (i < 1) i = 1;
  const f = (want - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
  const a = fine[i - 1];
  const b = fine[i];
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, nx: -(b[1] - a[1]) / d, ny: (b[0] - a[0]) / d };
}
const inkAt = (t) => {
  const i = Math.max(1, INK.findIndex(([x]) => x >= t));
  const [x0, w0] = INK[i - 1];
  const [x1, w1] = INK[i];
  const f = (t - x0) / (x1 - x0);
  return w0 + (w1 - w0) * f * f * (3 - 2 * f);
};

/* Whole units: a fifth of a pixel at the size it is drawn. */
const n = (v) => Math.round(v).toString();
/** A closed outline through its points, rounded at each (quadratics through
 *  the middles of its sides). */
function outline(points) {
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const first = mid(points[points.length - 1], points[0]);
  let d = `M${n(first[0])} ${n(first[1])}`;
  points.forEach((p, k) => {
    const m = mid(p, points[(k + 1) % points.length]);
    d += `Q${n(p[0])} ${n(p[1])} ${n(m[0])} ${n(m[1])}`;
  });
  return `${d}Z`;
}
/* Where the ring is met: over its top, where the stroke is one line. */
const MEETS = 0.5;
/** A strand of ink from `from` to `to` along the way, `offset` beside it. */
function strand(from, to, offset, width, steps, rough, parts = [[0, 1]]) {
  const left = noise(1 / Math.max(4, steps / 3));
  const right = noise(1 / Math.max(4, steps / 3));
  const one = [];
  const other = [];
  for (let k = 0; k <= steps; k += 1) {
    const u = k / steps;
    const p = along(from + (to - from) * u);
    const w = width(from + (to - from) * u, u) / 2;
    one.push([p.x + p.nx * (offset + w * (1 + rough * left(u))), p.y + p.ny * (offset + w * (1 + rough * left(u)))]);
    other.push([p.x + p.nx * (offset - w * (1 + rough * right(u))), p.y + p.ny * (offset - w * (1 + rough * right(u)))]);
  }
  /* Each part its own outline, a step into the next so no seam shows. */
  return parts.map(([a, b]) => {
    const i = Math.max(0, Math.round(a * steps) - 1);
    const j = Math.round(b * steps) + 1;
    return outline([...one.slice(i, j), ...other.slice(i, j).reverse()]);
  });
}
const meet = MEETS / BODY_ENDS;
const body = strand(0, BODY_ENDS, 0, (t, u) => inkAt(t) * (u > 0.985 ? 0.6 : 1), 72, 0.3, [[0, meet], [meet, 1]]);
const bristles = BRISTLES.map(([offset, width, from, to]) => ({
  from,
  d: strand(from, to, offset, (_, u) => width * Math.sin(Math.PI * Math.min(0.96, Math.max(0.04, u))) ** 0.5, 6, 0.5)[0],
}));

/** The way itself from `from` to `to`, for the mask that draws a part in. */
function penWay(from, to, steps) {
  const way = Array.from({ length: steps + 1 }, (_, k) => along(from + ((to - from) * k) / steps));
  let pen = `M${n(way[0].x)} ${n(way[0].y)}`;
  for (let k = 1; k < steps; k += 1) pen += `Q${n(way[k].x)} ${n(way[k].y)} ${n((way[k].x + way[k + 1].x) / 2)} ${n((way[k].y + way[k + 1].y) / 2)}`;
  return `${pen}L${n(way[steps].x)} ${n(way[steps].y)}`;
}
const ink = (k) => [body[k], ...bristles.filter((b) => (k === 0 ? b.from < MEETS : b.from >= MEETS)).map((b) => b.d)].join("");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BOX.w} ${BOX.h}">${[0, 1].map((k) => `<path id="ink-${k}" d="${ink(k)}"/>`).join("")}</svg>\n`;
/* Each part's way runs a hair past where they meet, so no seam shows. */
const ring = {
  src: "/cta/ring.svg",
  width: BOX.w,
  height: BOX.h,
  parts: [
    { id: "ink-0", from: 0, to: MEETS, pen: penWay(0, MEETS + 0.012, 16) },
    { id: "ink-1", from: MEETS, to: 1, pen: penWay(MEETS - 0.012, 1, 16) },
  ],
};
fs.writeFileSync(at("public/cta/ring.svg"), svg);
fs.writeFileSync(at("components/cta/ring.json"), `${JSON.stringify(ring, null, 2)}\n`);
console.log(`cta-images: ring.svg, ${svg.length} bytes; ring.json, ${JSON.stringify(ring).length}`);
