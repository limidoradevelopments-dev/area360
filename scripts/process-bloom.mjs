/**
 * ─── process-bloom ───
 *
 * npm run process-bloom: the process's flower, from its source
 * (assets/sources/process/flower-bloom-8x.webp: the user's footage of a
 * cosmos opening, twelve frames of 2136 × 3824, grey on a black ground),
 * as what its scene reads (components/process/bloom):
 *
 *   THE FRAMES — public/process/bloom/frames.webp: the twelve, a quarter of
 *   their size (534 × 956: the footage was made at an eighth and drawn up
 *   eight times, so a quarter holds every detail it has, twice), one under
 *   another, a strip the scene lays as the layers of one texture. KEYED OFF
 *   THEIR GROUND: the footage's black is not the page's (it wanders from 3
 *   to 9 of 255, darker at the foot) — so the ground under the flower is
 *   worked out (each cell's darkest quarter, followed in from the border
 *   through what is dark, and filled under the flower as a soap film fills
 *   a wire: Laplace's), taken off, and the last few levels of it cut on a
 *   soft step. What is left is the flower's own light over nothing; the
 *   scene lays it over the page's night.
 *
 *   THE WAY EACH PIXEL GOES — public/process/bloom/flow.webp: from each
 *   frame to the next and back (the optical flow: Horn & Schunck's, 1981,
 *   coarse to fine with the second frame warped toward the first at every
 *   level and the field median-filtered after each warp, as Sun, Roth &
 *   Black's "Secrets of optical flow", 2010, have it). The footage is twelve
 *   frames 180 ms apart and a petal swings a tenth of the picture between
 *   two of them, so a picture between two frames is never a crossfade (it
 *   showed both petals, a ghost): each frame is carried part of the way
 *   along its flow toward the other, and the two met there are mixed.
 *   A quarter of the frames' size (134 × 239: at an eighth, until
 *   2026-12-11, the petals' edges stood doubled between frames), lossless,
 *   forward then backward, one pair a layer; red and green the way (a level
 *   a frame's pixel, 128 none). NO "HOW SURE" WITH IT (tried, 2026-12-11:
 *   the forward–backward check of Sundaram, Brox & Keutzer, 2010, as Super
 *   SloMo's visibility, Jiang et al. 2018 — left out and made again from
 *   its neighbours, an in-between as sharp as a real frame; seen moving,
 *   the two frames traded places along its yes-or-no edges and the petals
 *   tore there).
 *
 *   THE OUTLINE — public/process/bloom/shape.webp (2026-12-18, the user, of
 *   a slow scroll through the bud: "that previous image and the next frame
 *   has a overlap … no previous frames showing anymore, even if he's slowly
 *   scrolling"): each frame's SIGNED DISTANCE TO ITS OWN OUTLINE, in its px
 *   (negative inside), where its light crosses `OUTLINE`. The flow carries
 *   the two frames onto each other, but never their outlines exactly — the
 *   bud's petals a few px apart, its crack opening 10 — and wherever one is
 *   petal and the other night, a mix drew the petal at half its light: the
 *   frame before seen through the one after, a ghost. With the distance the
 *   scene morphs the outline itself (shaders/bloom.ts): one edge, moving.
 *   Worked out on a mask SS times finer than the frame (its light drawn up
 *   bilinearly: the line falls between pixels, never on their grid), stored
 *   at HALF the frames' size (a distance is smooth: bilinear between its
 *   texels it holds the outline to 0.1 px on average), ±`SHAPE.range` px at
 *   `SHAPE.step`, lossless — measured on every pair, the two frames' outlines
 *   never stand more than 16 px apart where both are past them, so nothing
 *   clamped can flip at once.
 *
 *   THE STILL — public/process/bloom/still.webp: the open flower keyed and
 *   laid on the page's night (#0A0A0A), for a page with no scene (no
 *   WebGL2, no scripting): a plain picture the stylesheet places.
 *
 *   AND WHAT THE SCENE FRAMES BY — components/process/bloom/bloom.json:
 *   each frame's head (the flower without its stem), measured: its box,
 *   which places the bud and the open flower as the stylesheet draws them;
 *   its TRACK, the camera's way between them (2026-12-11: the box's edges
 *   are whichever petal stands out furthest, and they jumped as one swung
 *   out — the camera followed them in a zig-zag): the head's centre of
 *   light and the span holding 98% of it, smoothed across the frames; the
 *   open flower's disc, which the dive goes into; and THE PACE, how far
 *   along the opening each frame stands by how much the picture changes on
 *   the screen to reach it (the footage's frames are 180 ms apart, but one
 *   pair moves the flower 3.5 times as far as another: scrolled at an even
 *   pace, it lurched and crawled), which the scene opens it by.
 *
 * Re-run whenever the footage changes or a number here does.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createRequire } from "node:module";

const root = path.resolve(import.meta.dirname, "..");
const require = createRequire(import.meta.url);
const sharp = require("sharp");
const at = (p) => path.join(root, p);

const SOURCE = at("assets/sources/process/flower-bloom-8x.webp");
const SHIPPED = at("public/process/flower-bloom-8x.webp");
/* The footage was first laid in public/: 2.3 MB the site would serve and
   nothing reads. Kept with the other sources instead. */
if (!fs.existsSync(SOURCE) && fs.existsSync(SHIPPED)) {
  fs.mkdirSync(path.dirname(SOURCE), { recursive: true });
  fs.renameSync(SHIPPED, SOURCE);
  console.log("process-bloom: the footage moved to assets/sources/process/");
}

const OUT = at("public/process/bloom");
fs.mkdirSync(OUT, { recursive: true });

const meta = await sharp(SOURCE).metadata();
const FRAMES = meta.pages;
/* A quarter of the footage. */
const W = Math.round(meta.width / 4);
const H = Math.round((meta.pageHeight ?? meta.height) / 4);
/* The flow's own working size (the footage's own detail) and its stored
   size, a quarter: each stored px the mean of 2 × 2 working px. */
const FW = Math.round(W / 2);
const FH = Math.round(H / 2);
const STORE = 2;
const SW = Math.round(FW / STORE);
const SH = Math.round(FH / STORE);
const QUALITY = 90;

/* ── The frames, grey, a quarter of their size ── */
async function frame(i) {
  const { data } = await sharp(SOURCE, { page: i })
    .removeAlpha()
    .greyscale()
    .resize(W, H, { kernel: "lanczos3" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  return Float32Array.from(data);
}

/* ── The ground under each ── */
const CELL = 16;
/* Dark enough to be ground: a cell's darkest quarter under this (the
   ground's own wander is 3 to 9; a petal in shadow is over 20). */
const GROUND = 13;
/* Taken off on a soft step: under `CUT[0]` over the ground nothing, whole
   from `CUT[1]` (the footage's noise and the compression's are ~2 levels). */
const CUT = [1.5, 6];

function ground(L) {
  const cw = Math.ceil(W / CELL);
  const ch = Math.ceil(H / CELL);
  const cell = new Float32Array(cw * ch);
  const values = [];
  for (let cy = 0; cy < ch; cy++) {
    for (let cx = 0; cx < cw; cx++) {
      values.length = 0;
      for (let y = cy * CELL; y < Math.min(H, (cy + 1) * CELL); y++) {
        for (let x = cx * CELL; x < Math.min(W, (cx + 1) * CELL); x++) values.push(L[y * W + x]);
      }
      values.sort((a, b) => a - b);
      cell[cy * cw + cx] = values[Math.floor(values.length * 0.25)];
    }
  }
  /* Followed in from the border through what is dark. */
  const known = new Uint8Array(cw * ch);
  const queue = [];
  for (let cy = 0; cy < ch; cy++) {
    for (let cx = 0; cx < cw; cx++) {
      const edge = cx === 0 || cy === 0 || cx === cw - 1 || cy === ch - 1;
      if (edge && cell[cy * cw + cx] < GROUND) {
        known[cy * cw + cx] = 1;
        queue.push(cy * cw + cx);
      }
    }
  }
  while (queue.length) {
    const i = queue.pop();
    const cx = i % cw;
    const cy = (i - cx) / cw;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cx + dx;
      const y = cy + dy;
      if (x < 0 || y < 0 || x >= cw || y >= ch) continue;
      const j = y * cw + x;
      if (!known[j] && cell[j] < GROUND) {
        known[j] = 1;
        queue.push(j);
      }
    }
  }
  /* Under the flower, as a soap film: each unknown cell the mean of its
     neighbours, until it holds still. */
  let mean = 0;
  let count = 0;
  for (let i = 0; i < cell.length; i++) if (known[i]) {
      mean += cell[i];
      count++;
    }
  mean /= Math.max(1, count);
  for (let i = 0; i < cell.length; i++) if (!known[i]) cell[i] = mean;
  for (let pass = 0; pass < 800; pass++) {
    for (let cy = 0; cy < ch; cy++) {
      for (let cx = 0; cx < cw; cx++) {
        const i = cy * cw + cx;
        if (known[i]) continue;
        let s = 0;
        let n = 0;
        for (const [ok, j] of [
          [cx > 0, i - 1],
          [cx < cw - 1, i + 1],
          [cy > 0, i - cw],
          [cy < ch - 1, i + cw],
        ]) {
          if (!ok) continue;
          s += cell[j];
          n++;
        }
        cell[i] = s / n;
      }
    }
  }
  /* Smoothed twice, and read back at every pixel between the cells'
     middles. */
  const smooth = (src) => {
    const out = new Float32Array(src.length);
    for (let cy = 0; cy < ch; cy++) {
      for (let cx = 0; cx < cw; cx++) {
        let s = 0;
        let n = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const x = cx + dx;
            const y = cy + dy;
            if (x < 0 || y < 0 || x >= cw || y >= ch) continue;
            s += src[y * cw + x];
            n++;
          }
        }
        out[cy * cw + cx] = s / n;
      }
    }
    return out;
  };
  const field = smooth(smooth(cell));
  const B = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    const gy = Math.min(ch - 1, Math.max(0, (y + 0.5) / CELL - 0.5));
    const y0 = Math.floor(gy);
    const y1 = Math.min(ch - 1, y0 + 1);
    const fy = gy - y0;
    for (let x = 0; x < W; x++) {
      const gx = Math.min(cw - 1, Math.max(0, (x + 0.5) / CELL - 0.5));
      const x0 = Math.floor(gx);
      const x1 = Math.min(cw - 1, x0 + 1);
      const fx = gx - x0;
      const top = field[y0 * cw + x0] * (1 - fx) + field[y0 * cw + x1] * fx;
      const foot = field[y1 * cw + x0] * (1 - fx) + field[y1 * cw + x1] * fx;
      B[y * W + x] = Math.min(GROUND, top * (1 - fy) + foot * fy);
    }
  }
  return B;
}

const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function key(L) {
  const B = ground(L);
  const F = new Float32Array(W * H);
  for (let i = 0; i < F.length; i++) {
    const over = L[i] - B[i];
    F[i] = Math.max(0, over) * smoothstep(CUT[0], CUT[1], over);
  }
  return F;
}

/* ── The flow ── */

function downsample(src, w, h) {
  const w2 = Math.max(1, Math.round(w / 2));
  const h2 = Math.max(1, Math.round(h / 2));
  const out = new Float32Array(w2 * h2);
  for (let y = 0; y < h2; y++) {
    for (let x = 0; x < w2; x++) {
      let s = 0;
      let n = 0;
      for (let dy = 0; dy < 2; dy++) {
        for (let dx = 0; dx < 2; dx++) {
          const sx = Math.min(w - 1, x * 2 + dx);
          const sy = Math.min(h - 1, y * 2 + dy);
          s += src[sy * w + sx];
          n++;
        }
      }
      out[y * w2 + x] = s / n;
    }
  }
  return { data: out, w: w2, h: h2 };
}

function blur(src, w, h, sigma) {
  const r = Math.ceil(sigma * 3);
  const k = [];
  let sum = 0;
  for (let i = -r; i <= r; i++) {
    const v = Math.exp(-(i * i) / (2 * sigma * sigma));
    k.push(v);
    sum += v;
  }
  for (let i = 0; i < k.length; i++) k[i] /= sum;
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let i = -r; i <= r; i++) s += src[y * w + Math.min(w - 1, Math.max(0, x + i))] * k[i + r];
      tmp[y * w + x] = s;
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let i = -r; i <= r; i++) s += tmp[Math.min(h - 1, Math.max(0, y + i)) * w + x] * k[i + r];
      out[y * w + x] = s;
    }
  }
  return out;
}

function sample(src, w, h, x, y) {
  x = Math.min(w - 1, Math.max(0, x));
  y = Math.min(h - 1, Math.max(0, y));
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(w - 1, x0 + 1);
  const y1 = Math.min(h - 1, y0 + 1);
  const fx = x - x0;
  const fy = y - y0;
  const top = src[y0 * w + x0] * (1 - fx) + src[y0 * w + x1] * fx;
  const foot = src[y1 * w + x0] * (1 - fx) + src[y1 * w + x1] * fx;
  return top * (1 - fy) + foot * fy;
}

function median(src, w, h) {
  const out = new Float32Array(src.length);
  const v = new Float32Array(25);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let n = 0;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          v[n++] = src[Math.min(h - 1, Math.max(0, y + dy)) * w + Math.min(w - 1, Math.max(0, x + dx))];
        }
      }
      out[y * w + x] = v.sort()[12];
    }
  }
  return out;
}

/* Smoothness: how much the field may bend to follow a pixel, on light from
   0 to 1. Under it a petal's flat face is carried as its edges are. */
const ALPHA = 0.06;
const WARPS = 4;
const ITERATIONS = 120;
const LEVELS = 5;

/** The way each pixel of `a` goes to reach `b`, in their px. */
function flow(a, b, w, h) {
  const pyramid = [{ a, b, w, h }];
  for (let l = 1; l < LEVELS; l++) {
    const p = pyramid[l - 1];
    const da = downsample(p.a, p.w, p.h);
    const db = downsample(p.b, p.w, p.h);
    pyramid.push({ a: da.data, b: db.data, w: da.w, h: da.h });
  }
  let U = null;
  let V = null;
  for (let l = LEVELS - 1; l >= 0; l--) {
    const { w: lw, h: lh } = pyramid[l];
    const A = blur(pyramid[l].a, lw, lh, 1);
    const Bimg = blur(pyramid[l].b, lw, lh, 1);
    if (!U) {
      U = new Float32Array(lw * lh);
      V = new Float32Array(lw * lh);
    } else {
      /* Up from the coarser level: twice the size, twice the way. */
      const pw = pyramid[l + 1].w;
      const ph = pyramid[l + 1].h;
      const nu = new Float32Array(lw * lh);
      const nv = new Float32Array(lw * lh);
      for (let y = 0; y < lh; y++) {
        for (let x = 0; x < lw; x++) {
          const sx = ((x + 0.5) * pw) / lw - 0.5;
          const sy = ((y + 0.5) * ph) / lh - 0.5;
          nu[y * lw + x] = sample(U, pw, ph, sx, sy) * (lw / pw);
          nv[y * lw + x] = sample(V, pw, ph, sx, sy) * (lh / ph);
        }
      }
      U = nu;
      V = nv;
    }
    const Ix = new Float32Array(lw * lh);
    const Iy = new Float32Array(lw * lh);
    const It = new Float32Array(lw * lh);
    const warped = new Float32Array(lw * lh);
    for (let warp = 0; warp < WARPS; warp++) {
      for (let y = 0; y < lh; y++) {
        for (let x = 0; x < lw; x++) {
          const i = y * lw + x;
          warped[i] = sample(Bimg, lw, lh, x + U[i], y + V[i]);
        }
      }
      for (let y = 0; y < lh; y++) {
        for (let x = 0; x < lw; x++) {
          const i = y * lw + x;
          const xm = Math.max(0, x - 1);
          const xp = Math.min(lw - 1, x + 1);
          const ym = Math.max(0, y - 1);
          const yp = Math.min(lh - 1, y + 1);
          Ix[i] = 0.25 * (A[y * lw + xp] - A[y * lw + xm] + warped[y * lw + xp] - warped[y * lw + xm]);
          Iy[i] = 0.25 * (A[yp * lw + x] - A[ym * lw + x] + warped[yp * lw + x] - warped[ym * lw + x]);
          It[i] = warped[i] - A[i];
        }
      }
      const u0 = U.slice();
      const v0 = V.slice();
      const a2 = ALPHA * ALPHA;
      for (let it = 0; it < ITERATIONS; it++) {
        for (let y = 0; y < lh; y++) {
          for (let x = 0; x < lw; x++) {
            const i = y * lw + x;
            const xm = x > 0 ? i - 1 : i;
            const xp = x < lw - 1 ? i + 1 : i;
            const ym = y > 0 ? i - lw : i;
            const yp = y < lh - 1 ? i + lw : i;
            const ub = 0.25 * (U[xm] + U[xp] + U[ym] + U[yp]);
            const vb = 0.25 * (V[xm] + V[xp] + V[ym] + V[yp]);
            const ix = Ix[i];
            const iy = Iy[i];
            const t = (ix * (ub - u0[i]) + iy * (vb - v0[i]) + It[i]) / (a2 + ix * ix + iy * iy);
            U[i] = ub - ix * t;
            V[i] = vb - iy * t;
          }
        }
      }
      U = median(U, lw, lh);
      V = median(V, lw, lh);
    }
  }
  return { U, V };
}

/* ── The head of each frame: the flower without its stem ── */
const HEAD_LIGHT = 40;

function head(F) {
  /* A stem is a column a few px wide; a row of the head is wider. */
  let x0 = W;
  let x1 = 0;
  let y0 = H;
  let y1 = 0;
  for (let y = 0; y < H; y++) {
    let row0 = W;
    let row1 = -1;
    let lit = 0;
    for (let x = 0; x < W; x++) {
      if (F[y * W + x] > HEAD_LIGHT) {
        lit++;
        row0 = Math.min(row0, x);
        row1 = Math.max(row1, x);
      }
    }
    if (lit < W * 0.04) continue;
    x0 = Math.min(x0, row0);
    x1 = Math.max(x1, row1);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  return { x0: x0 / W, x1: x1 / W, y0: y0 / H, y1: y1 / H };
}

/* ── The head's track: its centre of light and the span holding 98% of it
   across (the rows head() counts as head), which no one petal moves ── */
function track(F) {
  const cols = new Float64Array(W);
  let mass = 0;
  let mx = 0;
  let my = 0;
  for (let y = 0; y < H; y++) {
    let lit = 0;
    for (let x = 0; x < W; x++) if (F[y * W + x] > HEAD_LIGHT) lit++;
    if (lit < W * 0.04) continue;
    for (let x = 0; x < W; x++) {
      const v = F[y * W + x];
      mass += v;
      mx += v * x;
      my += v * y;
      cols[x] += v;
    }
  }
  const at = (share) => {
    let sum = 0;
    for (let x = 0; x < W; x++) {
      sum += cols[x];
      if (sum >= mass * share) return x;
    }
    return W - 1;
  };
  return [(mx / mass + 0.5) / W, (my / mass + 0.5) / H, (at(0.99) - at(0.01)) / W];
}

/* Smoothed across the frames ([1, 2, 1] twice, the first and last frame
   held: they are where the stylesheet places the bud and the open flower),
   the span never narrowing (the camera never pushes back in). */
function smoothTrack(rows) {
  let out = rows.map((r) => [...r]);
  for (let pass = 0; pass < 2; pass++) {
    out = out.map((r, i) => (i === 0 || i === out.length - 1 ? r : r.map((v, j) => (out[i - 1][j] + 2 * v + out[i + 1][j]) / 4)));
  }
  for (let i = 1; i < out.length; i++) out[i][2] = Math.max(out[i][2], out[i - 1][2]);
  return out;
}

/* The open flower's disc: the dark florets in the head's middle, as one
   region (from its darkest point, through what is darker than a petal in
   shade), its middle and the radius of a round of its area. Its darkest
   point alone sat on its rim. */
const FLORETS = 75;

function disc(L, box) {
  const small = blur(L, W, H, 3);
  const cx = (box.x0 + box.x1) / 2;
  const cy = box.y0 + (box.y1 - box.y0) * 0.5;
  const x0 = Math.floor((cx - 0.15) * W);
  const x1 = Math.ceil((cx + 0.15) * W);
  const y0 = Math.floor((cy - 0.12) * H);
  const y1 = Math.ceil((cy + 0.12) * H);
  let best = Infinity;
  let seed = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const v = small[y * W + x];
      if (v < best) {
        best = v;
        seed = y * W + x;
      }
    }
  }
  const seen = new Uint8Array(W * H);
  const queue = [seed];
  seen[seed] = 1;
  let area = 0;
  let sx = 0;
  let sy = 0;
  while (queue.length) {
    const i = queue.pop();
    const x = i % W;
    const y = (i - x) / W;
    area++;
    sx += x;
    sy += y;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < x0 || ny < y0 || nx >= x1 || ny >= y1) continue;
      const j = ny * W + nx;
      if (!seen[j] && small[j] < FLORETS) {
        seen[j] = 1;
        queue.push(j);
      }
    }
  }
  return { x: (sx / area + 0.5) / W, y: (sy / area + 0.5) / H, r: Math.sqrt(area / Math.PI) / W };
}

/* ── The outline: the signed distance to where a frame's light crosses
   `OUTLINE` ── */

/* Over the ground's last noise (the key cuts it on a soft step to 6) and
   under the flower's dimmest part, so the outline is the flower's against
   the night, never a dim fold inside it: at 18 levels the bud's dim foot was
   an outline of its own, and its morph cut dark cracks through the petals. */
const OUTLINE = 5;
/* The mask's fineness, a frame px; what is stored: ±range px at step. */
const SS = 4;
const SHAPE = { range: 24, step: 0.25 };

/* Felzenszwalb & Huttenlocher's distance transform of a sampled function,
   one line (squared distances; "Distance transforms of sampled functions",
   2012). */
function edtLine(f, n, d, v, z) {
  let k = 0;
  v[0] = 0;
  z[0] = -Infinity;
  z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) {
      k--;
      s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    d[q] = (q - v[k]) * (q - v[k]) + f[v[k]];
  }
}

/** The squared distance from each cell to the nearest one set. */
function edt(on, w, h) {
  const g = new Float64Array(w * h);
  for (let i = 0; i < w * h; i++) g[i] = on[i] ? 0 : 1e20;
  const n = Math.max(w, h);
  const f = new Float64Array(n);
  const d = new Float64Array(n);
  const v = new Int32Array(n);
  const z = new Float64Array(n + 1);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = g[y * w + x];
    edtLine(f, h, d, v, z);
    for (let y = 0; y < h; y++) g[y * w + x] = d[y];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = g[y * w + x];
    edtLine(f, w, d, v, z);
    for (let x = 0; x < w; x++) g[y * w + x] = d[x];
  }
  return g;
}

/** The signed distance to F's outline, frame px, negative inside: on a mask
 *  SS times finer (F drawn up bilinearly), each frame px the mean of its
 *  cells', each cell's half a cell either side of the line between two. */
function outline(F) {
  const w = W * SS;
  const h = H * SS;
  const inside = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const fy = Math.min(H - 1, Math.max(0, (y + 0.5) / SS - 0.5));
    const y0 = Math.floor(fy);
    const y1 = Math.min(H - 1, y0 + 1);
    const ty = fy - y0;
    for (let x = 0; x < w; x++) {
      const fx = Math.min(W - 1, Math.max(0, (x + 0.5) / SS - 0.5));
      const x0 = Math.floor(fx);
      const x1 = Math.min(W - 1, x0 + 1);
      const tx = fx - x0;
      const top = F[y0 * W + x0] * (1 - tx) + F[y0 * W + x1] * tx;
      const foot = F[y1 * W + x0] * (1 - tx) + F[y1 * W + x1] * tx;
      inside[y * w + x] = top * (1 - ty) + foot * ty >= OUTLINE ? 1 : 0;
    }
  }
  const toInside = edt(inside, w, h);
  const toOutside = edt(
    inside.map((v) => 1 - v),
    w,
    h,
  );
  const D = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let s = 0;
      for (let dy = 0; dy < SS; dy++) {
        for (let dx = 0; dx < SS; dx++) {
          const i = (y * SS + dy) * w + x * SS + dx;
          s += inside[i] ? 0.5 - Math.sqrt(toOutside[i]) : Math.sqrt(toInside[i]) - 0.5;
        }
      }
      D[y * W + x] = s / (SS * SS * SS);
    }
  }
  return D;
}

/* ── Made ── */
const keyed = [];
const heads = [];
for (let i = 0; i < FRAMES; i++) {
  const L = await frame(i);
  const F = key(L);
  keyed.push(F);
  heads.push(head(F));
  if (i === FRAMES - 1) heads.disc = disc(L, heads[i]);
}

const toBytes = (F) => Uint8Array.from(F, (v) => Math.max(0, Math.min(255, Math.round(v))));

const strip = Buffer.alloc(W * H * FRAMES);
keyed.forEach((F, i) => strip.set(toBytes(F), i * W * H));
const frames = await sharp(strip, { raw: { width: W, height: H * FRAMES, channels: 1 } })
  .webp({ quality: QUALITY, effort: 6 })
  .toFile(path.join(OUT, "frames.webp"));
console.log(`process-bloom: frames.webp ${W} × ${H} × ${FRAMES}, ${frames.size} bytes`);

const NIGHT = 10;
const onNight = keyed[FRAMES - 1].map((v) => NIGHT + v * (1 - NIGHT / 255));
const still = await sharp(Buffer.from(toBytes(onNight)), { raw: { width: W, height: H, channels: 1 } })
  .webp({ quality: QUALITY, effort: 6 })
  .toFile(path.join(OUT, "still.webp"));
console.log(`process-bloom: still.webp ${still.size} bytes`);

/* The outlines, at half the frames' size (each texel the mean of 2 × 2 frame
   px, as the flow's working size), in a strip as the frames are. OF THE
   FRAMES AS THE SCENE READS THEM: frames.webp decoded, so the outline is
   exactly the edge it draws (and the encoder's smoothing keeps the film's
   grain from wiggling it: from the keyed light itself the file was 197 KB). */
const OW = Math.round(W / 2);
const OH = Math.round(H / 2);
const shapeStrip = Buffer.alloc(OW * OH * FRAMES);
const shipped = await sharp(path.join(OUT, "frames.webp")).extractChannel(0).raw().toBuffer();
for (let k = 0; k < FRAMES; k++) {
  const D = outline(Float32Array.from(shipped.subarray(k * W * H, (k + 1) * W * H)));
  for (let y = 0; y < OH; y++) {
    for (let x = 0; x < OW; x++) {
      let s = 0;
      for (let dy = 0; dy < 2; dy++) {
        for (let dx = 0; dx < 2; dx++) s += D[Math.min(H - 1, y * 2 + dy) * W + Math.min(W - 1, x * 2 + dx)];
      }
      const d = Math.max(-SHAPE.range, Math.min(SHAPE.range, s / 4));
      shapeStrip[(k * OH + y) * OW + x] = Math.round(128 + d / SHAPE.step);
    }
  }
}
const shapeFile = await sharp(shapeStrip, { raw: { width: OW, height: OH * FRAMES, channels: 1 } })
  .webp({ lossless: true, effort: 6 })
  .toFile(path.join(OUT, "shape.webp"));
console.log(`process-bloom: shape.webp ${OW} × ${OH} × ${FRAMES}, ${shapeFile.size} bytes`);

/* Forward pairs in the first layers, backward after them: the way in red
   and green (blue unused). */
const PAIRS = FRAMES - 1;
const flowStrip = Buffer.alloc(SW * SH * PAIRS * 2 * 3, 128);
const working = keyed.map((F) => downsample(Float32Array.from(F, (v) => v / 255), W, H).data);
/* Each layer's way at the stored size, in the frames' px (a working px is
   two of them): kept for the pace. */
const ways = [];
const store = (U, V, layer) => {
  const u = new Float32Array(SW * SH);
  const v = new Float32Array(SW * SH);
  for (let y = 0; y < SH; y++) {
    for (let x = 0; x < SW; x++) {
      let su = 0;
      let sv = 0;
      let n = 0;
      for (let dy = 0; dy < STORE; dy++) {
        for (let dx = 0; dx < STORE; dx++) {
          const wx = Math.min(FW - 1, x * STORE + dx);
          const wy = Math.min(FH - 1, y * STORE + dy);
          su += U[wy * FW + wx];
          sv += V[wy * FW + wx];
          n++;
        }
      }
      const i = y * SW + x;
      u[i] = (su / n) * 2;
      v[i] = (sv / n) * 2;
      const o = ((layer * SH + y) * SW + x) * 3;
      flowStrip[o] = Math.max(1, Math.min(255, Math.round(128 + u[i])));
      flowStrip[o + 1] = Math.max(1, Math.min(255, Math.round(128 + v[i])));
    }
  }
  ways[layer] = { u, v };
};
let reach = 0;
for (let k = 0; k < PAIRS; k++) {
  const forward = flow(working[k], working[k + 1], FW, FH);
  const backward = flow(working[k + 1], working[k], FW, FH);
  store(forward.U, forward.V, k);
  store(backward.U, backward.V, PAIRS + k);
  for (const f of [forward, backward]) for (let i = 0; i < f.U.length; i++) reach = Math.max(reach, Math.hypot(f.U[i], f.V[i]) * 2);
  console.log(`process-bloom: flow ${k} → ${k + 1}`);
}

const flowFile = await sharp(flowStrip, { raw: { width: SW, height: SH * PAIRS * 2, channels: 3 } })
  .webp({ lossless: true, effort: 6 })
  .toFile(path.join(OUT, "flow.webp"));
console.log(`process-bloom: flow.webp ${SW} × ${SH} × ${PAIRS * 2}, ${flowFile.size} bytes, longest way ${reach.toFixed(1)} px`);

/* ── The track, smoothed ── */
const tracked = smoothTrack(keyed.map(track));

/* ── The pace ── how far the picture moves ON THE SCREEN from each frame to
   the next, the camera's own way included, at the desktop's stage (1920 ×
   1080: process.css, the bud's box 302 px across at 43% down, the open
   flower's 648 at 45%), the flower's pixels weighted by their light. The
   camera here is the scene's (engine.ts `frame`): the head's track placed
   where the boxes stand, drawn back as its span widens, the boxes' own
   offsets from it carried from the bud's to the open flower's. */
const STAGE = { w: 1920, h: 1080, bud: [302, 0.43], open: [648, 0.45] };
const headWidth = (h) => h.x1 - h.x0;
const centre = (h) => [(h.x0 + h.x1) / 2, (h.y0 + h.y1) / 2];
const first = tracked[0];
const last = tracked[FRAMES - 1];
const offFirst = centre(heads[0]).map((c, j) => c - first[j]);
const offLast = centre(heads[FRAMES - 1]).map((c, j) => c - last[j]);
const camera = tracked.map(([cx, cy, span]) => {
  const back = Math.log(span / first[2]) / Math.log(last[2] / first[2]);
  const budW = STAGE.bud[0] / headWidth(heads[0]);
  const openW = STAGE.open[0] / headWidth(heads[FRAMES - 1]);
  return {
    scale: budW * Math.pow(openW / budW, back),
    ax: cx + offFirst[0] + (offLast[0] - offFirst[0]) * back,
    ay: cy + offFirst[1] + (offLast[1] - offFirst[1]) * back,
    x: STAGE.w / 2,
    y: STAGE.h * (STAGE.bud[1] + (STAGE.open[1] - STAGE.bud[1]) * back),
  };
});
const onScreen = (c, x, y) => [c.x + (x / W - c.ax) * c.scale, c.y + (y / H - c.ay) * c.scale * (H / W)];
const change = [];
for (let k = 0; k < PAIRS; k++) {
  let moved = 0;
  let light = 0;
  for (let y = 0; y < SH; y++) {
    for (let x = 0; x < SW; x++) {
      const fx = ((x + 0.5) * W) / SW - 0.5;
      const fy = ((y + 0.5) * H) / SH - 0.5;
      const v = keyed[k][Math.round(fy) * W + Math.round(fx)];
      if (v < 15) continue;
      const i = y * SW + x;
      const [ax, ay] = onScreen(camera[k], fx, fy);
      const [bx, by] = onScreen(camera[k + 1], fx + ways[k].u[i], fy + ways[k].v[i]);
      moved += v * Math.hypot(bx - ax, by - ay);
      light += v;
    }
  }
  change.push(moved / light);
}
const pace = [0];
for (const c of change) pace.push(pace[pace.length - 1] + c);
console.log(`process-bloom: the picture's change from frame to frame, px at 1920: ${change.map((c) => c.toFixed(1)).join(" ")}`);

const round = (v) => Math.round(v * 10000) / 10000;
const hash = crypto.createHash("sha256");
hash.update(fs.readFileSync(path.join(OUT, "frames.webp")));
hash.update(fs.readFileSync(path.join(OUT, "flow.webp")));
hash.update(fs.readFileSync(path.join(OUT, "still.webp")));
hash.update(fs.readFileSync(path.join(OUT, "shape.webp")));
const json = {
  version: hash.digest("hex").slice(0, 10),
  frames: FRAMES,
  size: [W, H],
  flow: { size: [SW, SH], pairs: PAIRS },
  shape: { size: [OW, OH], range: SHAPE.range, step: SHAPE.step },
  heads: heads.map((h) => [round(h.x0), round(h.y0), round(h.x1), round(h.y1)]),
  track: tracked.map((t) => t.map(round)),
  pace: pace.map((p) => round(p / pace[PAIRS])),
  disc: [round(heads.disc.x), round(heads.disc.y), round(heads.disc.r)],
};
fs.writeFileSync(at("components/process/bloom/bloom.json"), `${JSON.stringify(json, null, 2)}\n`);
console.log("process-bloom: bloom.json", JSON.stringify(json));
