/**
 * ─── Hero plates · the shores ───
 *
 *     npm run shores        (node scripts/hero-plates/shores.mjs)
 *
 * THE PREVIOUS SHORES, WIDENED (2026-11-28, the user: keep "our previous
 * colors … exactly", "the trees larger like our previous one", and the
 * forest expanded for wide screens and the camera's orbit). The middle is
 * the photograph backdrop.py made from assets/sources/plates/forest.png on
 * 2026-10-24 (kept in assets/sources/plates/forest-built/: its depth came
 * from Depth Anything, which this machine cannot run), every pixel of it as
 * it was. Two sides are added to it:
 *
 *   LEFT    the photograph's own columns backdrop.py cropped off (0–430 of
 *           forest.png: no frame looked past its right edge, so none could
 *           look that far left), made as backdrop.py made the rest
 *   RIGHT   past the photograph's right edge, the user's wide frame of the
 *           same scene (assets/sources/tree.png, 4344 × 1448): the same
 *           forest drawn again and continued, its right bank registered
 *           onto the photograph's tree by tree (WIDE), its greys put to the
 *           photograph's by the registered pixels themselves, and joined
 *           along the seam where the two differ least
 *
 * It reached 0.408 of the view (tan) either side of the lens's axis; now
 * 0.52, room for the camera's orbit about the stone (stage/motion.ts) and
 * for wider screens. It writes what backdrop.py wrote, in the same form:
 *
 *     public/hero/backdrop/plate.webp   the shores, B&W, at the photograph's
 *                                       own resolution
 *     public/hero/backdrop/depth.webp   at half the plate's size, lossless:
 *                                       red/green the inverse depth (12 bits
 *                                       of 16, high byte first), blue LAND
 *     components/hero/stage/backdrop.json
 *                                       how the plate sits in the camera
 *
 * The new depth follows backdrop.py's rules without its model: each
 * column's bank at its waterline's distance (the line hand-drawn, refined by
 * mirror symmetry), what stands solidly darker than the fog round it held
 * within TREE_SPREAD of its bank, the fog and the sky far — which is what
 * the model's word came to wherever a tree stood on a bank.
 */

import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const BUILT = join(ROOT, "assets", "sources", "plates", "forest-built");
const FOREST = join(ROOT, "assets", "sources", "plates", "forest.png");
const WIDE_SOURCE = join(ROOT, "assets", "sources", "tree.png");
const OUT_DIR = join(ROOT, "public", "hero", "backdrop");
const GEOMETRY = join(ROOT, "components", "hero", "stage", "backdrop.json");

/* ── The previous build's own numbers (backdrop.py) ──────────────────────── */
const EYE = 1.23; // CAMERA.eyeHeight, metres
const SKY_ROWS = 160; // the fog it continued above the photograph's top edge
const SOURCE_HORIZON = 1205; // the horizon's row in forest.png
const CROP_X = 430; // the columns of forest.png it cropped off the left
/* The left bank's waterline through the fog, (x, row) in forest.png:
   backdrop.py SHORE, its first points. */
const LEFT_SHORE = [[0, 1282], [300, 1272], [520, 1265], [700, 1262], [1000, 1258]];
const REFINE = 26; // rows either side of the drawn line the symmetry may move it
const EDGE = 1.5; // a bank's waterline, px: a line
const TREE_SPREAD = 1.25; // how much farther than its bank a solid tree may stand
const DEPTH_NEAR = 5.0;
const DEPTH_FAR = 900.0;

/* ── The wide frame on the photograph ─────────────────────────────────────
 * REGISTERED (2026-11-28): its right bank against the photograph's, plate
 * columns 3000–3666, by normalised correlation of their band-passed light,
 * coarse to fine — 0.73 at an eighth of the size, 0.58 at full (its trees
 * are drawn again, not copied). A plate pixel (X, Y) is the wide frame's
 * (sx·X + tx, sy·Y + ty): the frame draws the bank 13% smaller across and
 * 21% smaller up than the photograph does. */
const WIDE = { sx: 0.8865, tx: 636, sy: 0.826, ty: -222 };
/* Its right bank's waterline, (x, row) in the wide frame, refined there by
   the same symmetry. */
const WIDE_SHORE = [[3300, 956], [3444, 958], [3700, 968], [3844, 980], [4144, 982], [4344, 985]];
/* The columns of the photograph's right edge the wide frame overlaps, where
   the seam is sought, and how wide it is feathered (px). */
const SEAM = 192;
const FEATHER = 6;
const FOG_FEATHER = 48;
/* Its tone is taken from the photograph over these plate columns. */
const TONE_FROM = 3000;
/* WebP: backdrop.py's own. The middle, already encoded once at it, loses
   ~50 dB more: nothing the film's grain would not cover. */
const WEBP_QUALITY = 92;

const log = (...a) => console.log(" ", ...a);
/* ── Image helpers (Float32, row-major) ──────────────────────────────────── */
const img = (w, h, fill = 0) => ({ w, h, d: new Float32Array(w * h).fill(fill) });

function gaussKernel(sigma) {
  const r = Math.max(1, Math.ceil(3 * sigma));
  const k = new Float32Array(2 * r + 1);
  let s = 0;
  for (let i = -r; i <= r; i++) s += k[i + r] = Math.exp(-(i * i) / (2 * sigma * sigma));
  for (let i = 0; i < k.length; i++) k[i] /= s;
  return { k, r };
}
/** Separable Gaussian, edges replicated (cv2's reflect is within a pixel of it). */
function gauss(a, sx, sy = sx) {
  const { w, h } = a;
  let src = a.d;
  if (sx > 0) {
    const { k, r } = gaussKernel(sx);
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      const row = y * w;
      for (let x = 0; x < w; x++) {
        let s = 0;
        for (let i = -r; i <= r; i++) s += k[i + r] * src[row + Math.min(w - 1, Math.max(0, x + i))];
        out[row + x] = s;
      }
    }
    src = out;
  }
  if (sy > 0) {
    const { k, r } = gaussKernel(sy);
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let s = 0;
        for (let i = -r; i <= r; i++) s += k[i + r] * src[Math.min(h - 1, Math.max(0, y + i)) * w + x];
        out[y * w + x] = s;
      }
    src = out;
  }
  return { w, h, d: src === a.d ? a.d.slice() : src };
}
function gauss1(arr, sigma) {
  return gauss({ w: arr.length, h: 1, d: Float32Array.from(arr) }, sigma, 0).d;
}
/** Box mean of radius r (edges: the mean of what is inside). */
function box(a, r) {
  const { w, h } = a;
  const t = new Float32Array(w * h), o = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    let s = 0, n = 0;
    const row = y * w;
    for (let x = 0; x < Math.min(r, w); x++) { s += a.d[row + x]; n++; }
    for (let x = 0; x < w; x++) {
      if (x + r < w) { s += a.d[row + x + r]; n++; }
      if (x - r - 1 >= 0) { s -= a.d[row + x - r - 1]; n--; }
      t[row + x] = s / n;
    }
  }
  for (let x = 0; x < w; x++) {
    let s = 0, n = 0;
    for (let y = 0; y < Math.min(r, h); y++) { s += t[y * w + x]; n++; }
    for (let y = 0; y < h; y++) {
      if (y + r < h) { s += t[(y + r) * w + x]; n++; }
      if (y - r - 1 >= 0) { s -= t[(y - r - 1) * w + x]; n--; }
      o[y * w + x] = s / n;
    }
  }
  return { w, h, d: o };
}
/** Area mean down by an integer factor (cv2.INTER_AREA). */
function down(a, f) {
  const w = Math.floor(a.w / f), h = Math.floor(a.h / f);
  const o = img(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let j = 0; j < f; j++) for (let i = 0; i < f; i++) s += a.d[(y * f + j) * a.w + x * f + i];
      o.d[y * w + x] = s / (f * f);
    }
  return o;
}
/** Bilinear, the sample grid's centres aligned (cv2.resize). */
function resize(a, w, h) {
  const o = img(w, h);
  const sx = a.w / w, sy = a.h / h;
  for (let y = 0; y < h; y++) {
    const fy = Math.min(a.h - 1, Math.max(0, (y + 0.5) * sy - 0.5));
    const y0 = Math.floor(fy), y1 = Math.min(a.h - 1, y0 + 1), b = fy - y0;
    for (let x = 0; x < w; x++) {
      const fx = Math.min(a.w - 1, Math.max(0, (x + 0.5) * sx - 0.5));
      const x0 = Math.floor(fx), x1 = Math.min(a.w - 1, x0 + 1), c = fx - x0;
      const p = a.d[y0 * a.w + x0] * (1 - c) + a.d[y0 * a.w + x1] * c;
      const q = a.d[y1 * a.w + x0] * (1 - c) + a.d[y1 * a.w + x1] * c;
      o.d[y * w + x] = p * (1 - b) + q * b;
    }
  }
  return o;
}
/** Grey dilation by a square of side 2r + 1. */
function dilate(a, r) {
  const { w, h } = a;
  const t = new Float32Array(w * h), o = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let m = -Infinity;
      for (let i = Math.max(0, x - r); i <= Math.min(w - 1, x + r); i++) m = Math.max(m, a.d[y * w + i]);
      t[y * w + x] = m;
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let m = -Infinity;
      for (let j = Math.max(0, y - r); j <= Math.min(h - 1, y + r); j++) m = Math.max(m, t[j * w + x]);
      o[y * w + x] = m;
    }
  return { w, h, d: o };
}
const median5 = (arr) => arr.map((_, i) => {
  const v = [];
  for (let k = -2; k <= 2; k++) v.push(arr[Math.min(arr.length - 1, Math.max(0, i + k))]);
  return v.sort((p, q) => p - q)[2];
});
const interp = (x, xs, ys) => {
  if (x <= xs[0]) return ys[0];
  if (x >= xs[xs.length - 1]) return ys[ys.length - 1];
  let i = 1;
  while (xs[i] < x) i++;
  const t = (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
  return ys[i - 1] + t * (ys[i] - ys[i - 1]);
};
const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };


/* ── Reading ─────────────────────────────────────────────────────────────── */
/** An image's luma as OpenCV's IMREAD_GRAYSCALE takes it (BT.601, its
 *  fixed point), 0–1: backdrop.py read the photograph so. */
async function luma(path) {
  const { data, info } = await sharp(path).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const o = img(info.width, info.height);
  const c = info.channels;
  for (let i = 0; i < o.d.length; i++) {
    const r = data[i * c], g = data[i * c + (c > 1 ? 1 : 0)], b = data[i * c + (c > 2 ? 2 : 0)];
    o.d[i] = ((r * 4899 + g * 9617 + b * 1868 + 8192) >> 14) / 255;
  }
  return o;
}
function region(a, x0, y0, w, h) {
  const o = img(w, h);
  for (let y = 0; y < h; y++) o.d.set(a.d.subarray((y0 + y) * a.w + x0, (y0 + y) * a.w + x0 + w), y * w);
  return o;
}
function bilinear(a, x, y) {
  const fx = Math.min(a.w - 1, Math.max(0, x)), fy = Math.min(a.h - 1, Math.max(0, y));
  const x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(a.w - 1, x0 + 1), y1 = Math.min(a.h - 1, y0 + 1);
  const u = fx - x0, v = fy - y0;
  return (a.d[y0 * a.w + x0] * (1 - u) + a.d[y0 * a.w + x1] * u) * (1 - v) + (a.d[y1 * a.w + x0] * (1 - u) + a.d[y1 * a.w + x1] * u) * v;
}

/* ── backdrop.py's steps ─────────────────────────────────────────────────── */
/** Sparks: a pixel far brighter than its 5×5 median, in dark foliage, put
 *  back to the median (an upscaler's tell; backdrop.py despeckle). */
function despeckle(a) {
  const { w, h } = a;
  const u8 = Uint8Array.from(a.d, (v) => Math.min(255, Math.max(0, Math.round(v * 255))));
  const med = new Float32Array(w * h);
  const win = new Uint8Array(25);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let n = 0;
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) win[n++] = u8[Math.min(h - 1, Math.max(0, y + j)) * w + Math.min(w - 1, Math.max(0, x + i))];
      win.sort();
      med[y * w + x] = win[12] / 255;
    }
  const spark = new Uint8Array(w * h);
  for (let i = 0; i < spark.length; i++) spark[i] = a.d[i] - med[i] > 0.07 && med[i] < 0.35 ? 1 : 0;
  const o = { w, h, d: a.d.slice() };
  let n = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let hit = 0;
      for (let j = -1; j <= 1 && !hit; j++) for (let i = -1; i <= 1; i++) if (spark[Math.min(h - 1, Math.max(0, y + j)) * w + Math.min(w - 1, Math.max(0, x + i))]) { hit = 1; break; }
      if (hit) { o.d[y * w + x] = med[y * w + x]; n++; }
    }
  log(`despeckle  ${n} px`);
  return o;
}

/** The waterline of columns [x0, x1) (rows), from a hand-drawn guide
 *  refined by mirror symmetry: in still water what stands on the bank repeats
 *  upside down below it (backdrop.py shoreline). */
function shoreline(a, guidePoints, x0, x1) {
  const { w } = a;
  const xs = guidePoints.map(([x]) => x), ys = guidePoints.map(([, y]) => y);
  const s = gauss(region(a, Math.max(0, x0 - 16), 0, Math.min(w, x1 + 16) - Math.max(0, x0 - 16), a.h), 4, 0.6);
  const off = Math.max(0, x0 - 16);
  const n = x1 - x0, K = 48;
  const guide = new Float32Array(n), best = new Float32Array(n), score = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    const x = x0 + k;
    guide[k] = best[k] = interp(x, xs, ys);
    const lo = Math.floor(guide[k]) - REFINE, hi = Math.floor(guide[k]) + REFINE;
    let top = -2;
    for (let y = lo; y <= hi; y++) {
      let ma = 0, mb = 0;
      for (let q = 1; q <= K; q++) { ma += s.d[(y - q) * s.w + x - off]; mb += s.d[(y + q) * s.w + x - off]; }
      ma /= K; mb /= K;
      let ab = 0, aa = 0, bb = 0;
      for (let q = 1; q <= K; q++) {
        const p = s.d[(y - q) * s.w + x - off] - ma, r = s.d[(y + q) * s.w + x - off] - mb;
        ab += p * r; aa += p * p; bb += r * r;
      }
      let c = (ab / (Math.sqrt(aa * bb) + 1e-7)) * Math.min(1, Math.sqrt(aa / K) / 0.006);
      c -= 0.004 * Math.abs(y - guide[k]);
      if (c > top) { top = c; best[k] = y; }
    }
    score[k] = top;
  }
  const trust = gauss1(Array.from(score, (c) => Math.min(1, Math.max(0, (c - 0.2) / 0.4))), 12);
  const line = Array.from(guide, (g, k) => trust[k] * best[k] + (1 - trust[k]) * g);
  log(`shoreline  columns ${x0}–${x1}: symmetry trusted on ${trust.filter((v) => v > 0.5).length} of ${n}`);
  return gauss1(median5(line), 2.5);
}

/** Inverse depth (1/m) and land (0–1) for an image region whose waterline
 *  is `line` (one row a column) and horizon `horizon`, at `focal` px a tan
 *  (backdrop.py metric_depth, the model's part left out: see the top). */
function depthOf(a, line, horizon, focal) {
  const { w, h } = a;
  const smoothLine = gauss1(line, 28);
  const invShore = Float32Array.from(smoothLine, (l) => Math.max(l - horizon, 1) / (EYE * focal));
  let fog = dilate(down(a, 4), 25);
  fog = gauss(resize(fog, w, h), 40);
  const inv = img(w, h), land = img(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const f = Math.max(fog.d[i], 1e-3);
      const solid = Math.min(1, Math.max(0, (f - a.d[i]) / (0.25 * f)));
      inv.d[i] = Math.min(1 / DEPTH_NEAR, Math.max(1 / DEPTH_FAR, (invShore[x] * solid) / TREE_SPREAD));
      land.d[i] = Math.min(1, Math.max(0, 1 - (y - line[x]) / EDGE));
    }
  const snapped = resize(guided(down(a, 2), down(inv, 2), 6, 4e-4), w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const v = land.d[i] > 0.5 ? Math.min(snapped.d[i], invShore[x] * 1.02) : invShore[x];
      inv.d[i] = Math.min(1 / DEPTH_NEAR, Math.max(1 / DEPTH_FAR, v));
    }
  return { inv, land, banks: Array.from(invShore, (v) => 1 / v) };
}

/** He et al.'s guided filter: src, with its edges taken from guide. */
function guided(g, src, r, eps) {
  const n = g.d.length;
  const mul = (a, b) => ({ w: a.w, h: a.h, d: a.d.map((v, i) => v * b.d[i]) });
  const mi = box(g, r), mp = box(src, r);
  const gp = box(mul(g, src), r), gg = box(mul(g, g), r);
  const A = img(g.w, g.h), B = img(g.w, g.h);
  for (let i = 0; i < n; i++) {
    const cov = gp.d[i] - mi.d[i] * mp.d[i];
    const v = gg.d[i] - mi.d[i] * mi.d[i];
    A.d[i] = cov / (v + eps);
    B.d[i] = mp.d[i] - A.d[i] * mi.d[i];
  }
  const a = box(A, r), b = box(B, r);
  const o = img(g.w, g.h);
  for (let i = 0; i < n; i++) o.d[i] = a.d[i] * g.d[i] + b.d[i];
  return o;
}

/* ── The wide frame ──────────────────────────────────────────────────────── */
/** Its own vignette out: its sky falls 23% toward its sides, its trees
 *  ~10%; the sky lifted all the way, a dark pixel by a third of it in the
 *  exponent. */
function flatten(t) {
  const { w, h } = t;
  const sky = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const v = [];
    for (let y = 10; y < 60; y++) v.push(t.d[y * w + x]);
    v.sort((p, q) => p - q);
    sky[x] = v[v.length >> 1];
  }
  const level = gauss1(sky, 120);
  const mid = level.slice(1800, 2700).sort((p, q) => p - q)[450];
  const o = img(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const v = t.d[y * w + x];
      const weight = Math.min(1, Math.max(0.35, v / level[x]));
      o.d[y * w + x] = v * Math.pow(mid / level[x], weight);
    }
  return o;
}

/** The fog's level round every pixel, at a quarter of the size: the
 *  light of the sky beside a tree (as depthOf takes it). */
function fogLevel(a) {
  return gauss(dilate(down(a, 4), 25), 10);
}
const atFog = (fog, x, y) => Math.max(1e-3, bilinear(fog, (x + 0.5) / 4 - 0.5, (y + 0.5) / 4 - 0.5));

/** Its greys → the photograph's, AS SHARES OF EACH ONE'S OWN FOG: the wide
 *  frame's sky is flat and lighter where the photograph's darkens toward
 *  its top right corner, so a grey for a grey made a band in the sky where
 *  they met. Each pixel's light over the fog round it, frame against
 *  photograph, from the registered pixels themselves: the median share of
 *  the photograph at each share of the frame over the overlap, made
 *  monotone (pooled where it turns back) and filled between. The extension
 *  is then the photograph's own fog at its edge, continued, times that. */
function toneFrom(P, fogP, landP, wide, fogW) {
  const N = 140; // shares 0–1.4, by hundredths
  const bins = Array.from({ length: N }, () => []);
  for (let Y = 0; Y < P.h; Y++) {
    const ty = WIDE.sy * Y + WIDE.ty;
    if (ty < 0 || ty > wide.h - 1) continue;
    for (let X = TONE_FROM; X < P.w - 6; X++) {
      if (bilinear(landP, X / 2, Y / 2) < 0.5) continue; // the photograph's own lake: not the stage's
      const tx = WIDE.sx * X + WIDE.tx;
      const r = bilinear(wide, tx, ty) / atFog(fogW, tx, ty);
      const k = Math.min(N - 1, Math.round(r * 100));
      bins[k].push(P.d[Y * P.w + X] / atFog(fogP, X, Y));
    }
  }
  let xs = [], ys = [], ws = [];
  for (let k = 0; k < N; k++) {
    if (bins[k].length < 30) continue;
    const v = bins[k].sort((p, q) => p - q);
    xs.push(k / 100); ys.push(v[v.length >> 1]); ws.push(v.length);
  }
  const blocks = xs.map((x, i) => ({ x: [x], y: ys[i], w: ws[i] }));
  for (let i = 1; i < blocks.length; i++) {
    if (blocks[i].y < blocks[i - 1].y) {
      const a = blocks[i - 1], b = blocks[i];
      blocks.splice(i - 1, 2, { x: a.x.concat(b.x), y: (a.y * a.w + b.y * b.w) / (a.w + b.w), w: a.w + b.w });
      i = Math.max(0, i - 2);
    }
  }
  xs = []; ys = [];
  for (const b of blocks) for (const x of b.x) { xs.push(x); ys.push(b.y); }
  log(`tone       the frame's shares of its fog ${xs[0].toFixed(2)}–${xs[xs.length - 1].toFixed(2)} → the photograph's ${ys[0].toFixed(2)}–${ys[ys.length - 1].toFixed(2)}`);
  return (r) => (r <= xs[0] ? ys[0] * (r / xs[0]) : r >= xs[xs.length - 1] ? ys[ys.length - 1] + (r - xs[xs.length - 1]) : interp(r, xs, ys));
}

/** The seam through the overlap, row by row (Efros & Freeman's minimum
 *  error boundary cut, image quilting, 2001): the path, one column a row
 *  and a step of at most one, along which the two pictures differ least —
 *  through the dark of the forest and the even fog, never across a crown. */
function seamThrough(P, R, xa, xb) {
  const w = xb - xa, h = P.h;
  const cost = img(w, h);
  for (let y = 0; y < h; y++)
    for (let k = 0; k < w; k++) {
      const d = P.d[y * P.w + xa + k] - R(xa + k, y);
      cost.d[y * w + k] = d * d;
    }
  const c = box(cost, 2);
  const acc = new Float32Array(w * h), from = new Int8Array(w * h);
  // Kept off the overlap's own ends, so the feather has room either side.
  const lo = FEATHER + 2, hi = w - FEATHER - 3;
  for (let k = 0; k < w; k++) acc[k] = k < lo || k > hi ? Infinity : c.d[k];
  for (let y = 1; y < h; y++)
    for (let k = 0; k < w; k++) {
      if (k < lo || k > hi) { acc[y * w + k] = Infinity; continue; }
      let m = acc[(y - 1) * w + k], s = 0;
      if (acc[(y - 1) * w + k - 1] < m) { m = acc[(y - 1) * w + k - 1]; s = -1; }
      if (acc[(y - 1) * w + k + 1] < m) { m = acc[(y - 1) * w + k + 1]; s = 1; }
      acc[y * w + k] = m + c.d[y * w + k];
      from[y * w + k] = s;
    }
  let k = lo;
  for (let q = lo; q <= hi; q++) if (acc[(h - 1) * w + q] < acc[(h - 1) * w + k]) k = q;
  const seam = new Float32Array(h);
  for (let y = h - 1; y >= 0; y--) { seam[y] = xa + k; k += from[y * w + k]; }
  return gauss1(seam, 1.5);
}

/* ── Depth bytes ─────────────────────────────────────────────────────────── */
const encode = (inv) => Math.min(65535, Math.max(0, Math.round(inv * DEPTH_NEAR * 4095) * 16));
const decode = (q) => q / (16 * 4095) / DEPTH_NEAR;

async function main() {
  /* The previous shores, as they were. */
  const built = JSON.parse(readFileSync(join(BUILT, "backdrop.json"), "utf8"));
  const P = await luma(join(BUILT, "plate.webp"));
  const Draw = await sharp(join(BUILT, "depth.webp")).raw().toBuffer({ resolveWithObject: true });
  const dw = Draw.info.width, dh = Draw.info.height, dc = Draw.info.channels;
  const invP = img(dw, dh), landP = img(dw, dh);
  for (let i = 0; i < dw * dh; i++) {
    invP.d[i] = decode(Draw.data[i * dc] * 256 + Draw.data[i * dc + 1]);
    landP.d[i] = Draw.data[i * dc + 2] / 255;
  }
  const H = P.h;
  log(`previous   ${P.w}×${H}, its depth ${dw}×${dh}`);

  /* ── LEFT: the photograph's own columns 0–CROP_X, and the overlap. ── */
  const forest = await luma(FOREST);
  const LW = 1000; // columns worked on: the left bank, room for the filters
  const srcRows = H - SKY_ROWS;
  const left = despeckle(region(forest, 0, 0, LW, srcRows + 80));
  const lineL = shoreline(left, LEFT_SHORE, 0, LW);
  // backdrop.py extend_sky over the whole photograph: the trend of its top
  // rows, and the top's own level smoothed across.
  let up = 0, dn = 0;
  for (let y = 0; y < 40; y++) for (let x = 0; x < forest.w; x++) up += forest.d[y * forest.w + x];
  for (let y = 80; y < 120; y++) for (let x = 0; x < forest.w; x++) dn += forest.d[y * forest.w + x];
  const trend = (up - dn) / (40 * forest.w) / 80;
  const topRow = new Float32Array(forest.w);
  for (let x = 0; x < forest.w; x++) { let s = 0; for (let y = 0; y < 24; y++) s += forest.d[y * forest.w + x]; topRow[x] = s / 24; }
  const base = gauss1(topRow, 160);
  const plateL = img(LW, H);
  for (let i = 0; i < SKY_ROWS; i++) {
    const k = SKY_ROWS - i;
    const f = smoothstep(0, 1, k / SKY_ROWS);
    for (let x = 0; x < LW; x++) plateL.d[i * LW + x] = Math.min(1, Math.max(0, left.d[x] * (1 - f) + base[x] * f + trend * k * 0.5));
  }
  plateL.d.set(left.d.subarray(0, srcRows * LW), SKY_ROWS * LW);
  // Laid onto the previous build at the overlap: each row's difference
  // there (the fog the build continued from slightly other rows) taken out.
  const offset = new Float32Array(H);
  for (let y = 0; y < H; y++) {
    let s = 0;
    for (let x = CROP_X; x < CROP_X + 64; x++) s += P.d[y * P.w + x - CROP_X] - plateL.d[y * LW + x];
    offset[y] = s / 64;
  }
  const offs = gauss1(offset, 6);
  for (let y = 0; y < H; y++) for (let x = 0; x < LW; x++) plateL.d[y * LW + x] = Math.min(1, Math.max(0, plateL.d[y * LW + x] + offs[y]));
  log(`left       ${CROP_X} columns of the photograph; the fog above it ${(Math.max(...offs.slice(0, SKY_ROWS).map(Math.abs)) * 255).toFixed(1)} levels off the build's at most`);
  const dl = depthOf(region(left, 0, 0, LW, srcRows), lineL, SOURCE_HORIZON, built.texelsPerTan);
  const invL = img(LW, H, 1 / DEPTH_FAR), landL = img(LW, H, 1);
  invL.d.set(dl.inv.d, SKY_ROWS * LW);
  landL.d.set(dl.land.d, SKY_ROWS * LW);

  /* ── RIGHT: the wide frame past the photograph's edge. ── */
  const flat = flatten(await luma(WIDE_SOURCE));
  const fogP = fogLevel(P);
  const XA = P.w - SEAM;
  const XE = Math.floor((flat.w - 4 - WIDE.tx) / WIDE.sx);
  /* The photograph's fog at its right edge, row by row: continued across
     the extension, it carries the sky's own gradient on. */
  const edgeFog = Float32Array.from({ length: H }, (_, y) => atFog(fogP, P.w - 40, y));
  const mapper = (wide, fogW, tone) => (X, Y) => {
    const ty = WIDE.sy * Y + WIDE.ty;
    if (ty < 0) return edgeFog[Y] * tone(1); // over the frame's top: its fog, as fog
    const tx = WIDE.sx * X + WIDE.tx;
    return Math.min(1, edgeFog[Y] * tone(bilinear(wide, tx, ty) / atFog(fogW, tx, ty)));
  };
  /* NOT SOFTENED: beside the photograph's at the seam its trees look the
     crisper, but measured over the overlap (each pixel's light against its
     four neighbours, the forest's rows) the wide frame carries 0.78 of the
     photograph's fine detail as it is, and every blur tried (0.6 to 2 px)
     took more away. What reads as crisp is the mist: the photograph's trees
     stand in their haze, which its tone, taken against each one's own fog
     (toneFrom), carries over on average. */
  const fogW = fogLevel(flat);
  const R = mapper(flat, fogW, toneFrom(P, fogP, landP, flat, fogW));
  const wide = flat;
  const seam = seamThrough(P, R, XA, P.w);
  /* Feathered by FEATHER across the forest, wider where the seam crosses
     the fog (up to FOG_FEATHER): two fogs meet without a line, two crowns
     must not double. */
  const feather = Float32Array.from({ length: H }, (_, y) => {
    const x = Math.round(seam[y]);
    const fogness = smoothstep(0.82, 0.97, P.d[y * P.w + x] / atFog(fogP, x, y));
    return Math.min(FEATHER + (FOG_FEATHER - FEATHER) * fogness, seam[y] - XA - 1, P.w - seam[y] - 1);
  });
  const featherS = gauss1(feather, 8);
  for (let y = 0; y < H; y++) feather[y] = Math.max(2, featherS[y]);
  const RW = XE - XA;
  const plateR = img(RW, H);
  for (let y = 0; y < H; y++) for (let k = 0; k < RW; k++) plateR.d[y * RW + k] = R(XA + k, y);
  // Its waterline: the frame's right bank's, carried onto the plate.
  const lineW = shoreline(wide, WIDE_SHORE, 3300, wide.w);
  const lineR = Array.from({ length: RW }, (_, k) => {
    const tx = WIDE.sx * (XA + k) + WIDE.tx;
    return (interp(tx, lineW.map((_, i) => 3300 + i), Array.from(lineW)) - WIDE.ty) / WIDE.sy;
  });
  const dr = depthOf(plateR, lineR, built.horizonRow, built.texelsPerTan);
  log(`right      ${XE - P.w} columns of the wide frame past the edge; its banks ${Math.min(...dr.banks).toFixed(0)}–${Math.max(...dr.banks.slice(SEAM)).toFixed(0)} m`);

  /* ── Assembled. ── */
  const W = CROP_X + XE;
  const plate = img(W, H);
  const inv = img(W, H), land = img(W, H);
  const prevInv = (x, y) => bilinear(invP, (x + 0.5) / 2 - 0.5, (y + 0.5) / 2 - 0.5);
  const prevLand = (x, y) => bilinear(landP, (x + 0.5) / 2 - 0.5, (y + 0.5) / 2 - 0.5);
  for (let y = 0; y < H; y++)
    for (let c = 0; c < W; c++) {
      const i = y * W + c;
      const X = c - CROP_X; // the previous plate's column
      if (X < 0) {
        plate.d[i] = plateL.d[y * LW + c]; inv.d[i] = invL.d[y * LW + c]; land.d[i] = landL.d[y * LW + c];
      } else if (X < 64) {
        const b = smoothstep(0, 64, X + 0.5);
        plate.d[i] = plateL.d[y * LW + c] * (1 - b) + P.d[y * P.w + X] * b;
        inv.d[i] = invL.d[y * LW + c] * (1 - b) + prevInv(X, y) * b;
        land.d[i] = landL.d[y * LW + c] * (1 - b) + prevLand(X, y) * b;
      } else if (X < XA) {
        plate.d[i] = P.d[y * P.w + X]; inv.d[i] = prevInv(X, y); land.d[i] = prevLand(X, y);
      } else {
        const k = X - XA;
        const a = X < P.w ? smoothstep(seam[y] - feather[y], seam[y] + feather[y], X) : 1;
        const p = X < P.w ? P.d[y * P.w + X] : 0;
        plate.d[i] = p * (1 - a) + plateR.d[y * RW + k] * a;
        inv.d[i] = (X < P.w ? prevInv(X, y) : 0) * (1 - a) + dr.inv.d[y * RW + k] * a;
        land.d[i] = (X < P.w ? prevLand(X, y) : 0) * (1 - a) + dr.land.d[y * RW + k] * a;
      }
    }

  const grey = Buffer.alloc(W * H);
  for (let i = 0; i < grey.length; i++) grey[i] = Math.min(255, Math.max(0, Math.round(plate.d[i] * 255)));
  const platePath = join(OUT_DIR, "plate.webp");
  await sharp(grey, { raw: { width: W, height: H, channels: 1 } }).webp({ quality: WEBP_QUALITY, effort: 6 }).toFile(platePath);

  /* The depth at half size: the previous build's own bytes wherever both
     columns of a texel are the previous build's alone, so its depth is
     not resampled; the rest halved by area. */
  const DW = Math.round(W / 2), DH = Math.round(H / 2);
  const packed = Buffer.alloc(DW * DH * 3);
  let nearest = 0;
  for (let j = 0; j < DH; j++)
    for (let k = 0; k < DW; k++) {
      const o = (j * DW + k) * 3;
      const X0 = 2 * k - CROP_X;
      if (X0 >= 64 && X0 + 1 < XA) {
        const src = (j * dw + X0 / 2) * dc;
        packed[o] = Draw.data[src]; packed[o + 1] = Draw.data[src + 1]; packed[o + 2] = Draw.data[src + 2];
        continue;
      }
      let si = 0, sl = 0, n = 0;
      for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) {
        const y = 2 * j + b, x = 2 * k + a;
        if (y < H && x < W) { si += inv.d[y * W + x]; sl += land.d[y * W + x]; n++; }
      }
      const q = encode(si / n);
      packed[o] = (q >> 8) & 255; packed[o + 1] = q & 255; packed[o + 2] = Math.round((sl / n) * 255);
      if (sl / n > 0.5) nearest = Math.max(nearest, si / n);
    }
  const depthPath = join(OUT_DIR, "depth.webp");
  await sharp(packed, { raw: { width: DW, height: DH, channels: 3 } }).webp({ lossless: true, effort: 6 }).toFile(depthPath);

  const hash = createHash("sha256");
  for (const p of [platePath, depthPath]) hash.update(readFileSync(p));
  const geometry = {
    plate: [W, H],
    depth: [DW, DH],
    horizonRow: built.horizonRow,
    centerColumn: Math.round((built.centerColumn + CROP_X) * 100) / 100,
    texelsPerTan: built.texelsPerTan,
    depthNear: DEPTH_NEAR,
    depthFar: DEPTH_FAR,
    nearest: Math.min(built.nearest, Math.round(10 / nearest) / 10),
    version: hash.digest("hex").slice(0, 10),
  };
  writeFileSync(GEOMETRY, JSON.stringify(geometry, null, 2) + "\n");
  const reach = Math.min(geometry.centerColumn, W - geometry.centerColumn) / geometry.texelsPerTan;
  for (const p of [platePath, depthPath]) log(`wrote      ${p.split(/[\\/]/).pop()}  ${(readFileSync(p).length / 1024).toFixed(0)} KB`);
  log(`wrote      backdrop.json  ${JSON.stringify(geometry)}`);
  log(`reach      ${reach.toFixed(3)} of a tan either side of the lens's axis (it was ${(Math.min(built.centerColumn, P.w - built.centerColumn) / built.texelsPerTan).toFixed(3)})`);
}

await main();
