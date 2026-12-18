/**
 * ─── work-images ───
 *
 * npm run work-images: every work's pictures, from their sources, as the
 * browser asks for them (2026-12-15, with Dry Joint).
 *
 *   assets/sources/works/<slug>/<name>.(png|jpg|webp)   the user's pictures,
 *                                                       named as they will be
 *                                                       found (SEO: what is in
 *                                                       the picture, the work
 *                                                       first)
 *   public/media/works/<slug>/<name>-<width>.webp       each at a ladder of
 *                                                       widths
 *   components/works/pictures.json                      each one's size,
 *                                                       widths, version and
 *                                                       placeholder
 *
 * WHAT next/image DOES ON A SERVER, DONE ONCE HERE: a static export has no
 * image server (next.config `images.unoptimized`; its docs: the default
 * loader cannot run under `output: "export"`), so each picture is made at
 * every width a screen may ask for, and the page offers them all as a
 * srcset with the box's `sizes` (works/content.ts `workImage`, WorkCard,
 * WorkPictures). A phone then takes a 640 or 960 file for a card a 1920
 * window draws at 455 px, where every visitor took the one 2000-wide file:
 * the bytes, and above all the DECODE — a picture decoded at four times the
 * pixels it is drawn at was what held the works' first frames (AGENTS.md,
 * THE WORKS: the 2822-wide PNG, up to 425 ms).
 *
 * WEBP AT 92, NOT AVIF (measured on Dry Joint's eight, 2026-12-15, at 1280
 * wide, SSIM of the light against the source, sharp's decoders): 92 keeps
 * every 8 × 8 block at 0.91 or better (the screens' small type was the
 * first to go: 0.71–0.76 at 85 and 90), 0.985–0.993 on the whole; AVIF at
 * the same SSIM was ~30% smaller but took twice as long to decode (31–118
 * ms against 16–56), and decoding is what this page cannot spare while the
 * works rise over the moth's blast. 92 is also Kavi Klavis's cover's.
 * `smartSubsample` keeps the colour edges of the screens' type.
 *
 * THE LADDER: 640, 960, 1280, 1600, 2048 and the picture's own width (up to
 * MOST), a step of ~1.3–1.5 (Next's own device sizes are 640…2048 on much
 * the same steps), so the browser never takes more than about half again
 * the pixels it draws; a rung within 10% of the top is left out. A source
 * already WebP is never encoded again at its own size: that rung is its
 * bytes.
 *
 * TRIMMED: a design tool's export leaves a row of half-transparent pixels
 * on an edge (four of Dry Joint's eight); the picture is cut to the box its
 * opaque pixels hold, so no hairline of the page shows through its edge.
 * And CUT, by hand, where an edge is wrong in the picture itself: Kavi
 * Klavis's cover ends in a near-white column and a light one (200 and 87
 * against the fog's 58, under a half-transparent one), a bright hairline
 * down the right of its page's first picture (seen 2026-12-04).
 *
 * THE PLACEHOLDER: the picture at PLACEHOLDER px across, blurred there,
 * inline in the page as the picture's own background (~250 bytes), so its
 * box holds a soft copy of it while the file comes and is decoded, never an
 * empty grey that pops. Blurred BEFORE it is encoded: at 24 px and no blur,
 * WebP's blocks showed as squares when the browser drew it up to the card
 * (a PNG had none, at four times the bytes). Not an SVG blur over it, as
 * next/image lays one: that filter is run again wherever the card's layer
 * is drawn, under the moth's blast.
 *
 * VERSIONED: every URL carries ?v=<a hash of its bytes>, so the host serves
 * them immutable (public/_headers, /media/works/*) and a picture made again
 * is a new URL. Never change a file in public/media/works by hand: change its
 * source and run this.
 *
 * Files this made before that it no longer makes are removed; anything else
 * in public/media/works (a film, say) is left as it is.
 *
 * NOT IN public/works (2026-12-18): /works/<slug> is a page, and since the
 * works' pages turn without a reload (ui/turning.ts) its folder holds the
 * payloads Next reads for the turn (out/works/<slug>/__next.*.txt), which
 * must never be cached as immutable as the pictures are.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const root = path.resolve(import.meta.dirname, "..");
const require = createRequire(import.meta.url);
const sharp = require("sharp");
const at = (...p) => path.join(root, ...p);

const SOURCES = at("assets/sources/works");
const OUT = at("public/media/works");
const MANIFEST = at("components/works/pictures.json");

const LADDER = [640, 960, 1280, 1600, 2048];
/** The widest file made: a 5K screen's column at 2x. */
const MOST = 2880;
/** A ladder rung this near the top is left out. */
const NEAR = 0.9;
const WEBP = { quality: 92, effort: 6, smartSubsample: true };
/** The night, under anything half transparent left inside the picture. */
const NIGHT = "#0A0A0A";
const PLACEHOLDER = { width: 32, blur: 1.2, quality: 80 };
const MADE = /-\d+\.webp$/;
/** Pixels cut off a picture's edges after its trim, by its name. */
const CUT = {
  "kavi-klavis/kavi-klavis-stone-in-a-misty-lake": { right: 2 },
  /* Detro Signal's boards (2026-12-18): where the export's concrete ground
     stopped short of its edge, a flat band of its grey shows (~125 against
     the texture's ~146), a darker strip along the picture's edge. */
  "detro-signal/detro-signal-trace-animation-frames": { bottom: 11 },
  "detro-signal/detro-signal-latency-chart-studies": { top: 4, bottom: 4 },
  "detro-signal/detro-signal-website-home-page": { left: 2 },
};
const PICTURE = /\.(png|jpe?g|webp)$/i;

/** The box a picture's fully opaque pixels hold. */
async function opaqueBox(file, meta) {
  if (!meta.hasAlpha) return null;
  const { data, info } = await sharp(file).extractChannel(3).raw().toBuffer({ resolveWithObject: true });
  let top = info.height;
  let bottom = -1;
  let left = info.width;
  let right = -1;
  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      if (data[y * info.width + x] !== 255) continue;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
      if (x < left) left = x;
      if (x > right) right = x;
    }
  }
  if (bottom < 0) return null;
  const box = { left, top, width: right - left + 1, height: bottom - top + 1 };
  return box.width === info.width && box.height === info.height ? null : box;
}

const manifest = {};
for (const slug of fs.readdirSync(SOURCES).sort()) {
  const from = path.join(SOURCES, slug);
  if (!fs.statSync(from).isDirectory()) continue;
  const to = path.join(OUT, slug);
  fs.mkdirSync(to, { recursive: true });
  const made = new Set();

  for (const file of fs.readdirSync(from).filter((f) => PICTURE.test(f)).sort()) {
    const source = path.join(from, file);
    const name = file.replace(PICTURE, "");
    const meta = await sharp(source).metadata();
    const cut = CUT[`${slug}/${name}`];
    let box = await opaqueBox(source, meta);
    if (cut) {
      const whole = box ?? { left: 0, top: 0, width: meta.width, height: meta.height };
      box = {
        left: whole.left + (cut.left ?? 0),
        top: whole.top + (cut.top ?? 0),
        width: whole.width - (cut.left ?? 0) - (cut.right ?? 0),
        height: whole.height - (cut.top ?? 0) - (cut.bottom ?? 0),
      };
    }
    /* The whole picture once, opaque, in sRGB: every rung is cut from it. */
    let picture = sharp(source);
    if (box) picture = picture.extract(box);
    const { data, info } = await picture
      .flatten({ background: NIGHT })
      .toColourspace("srgb")
      .raw()
      .toBuffer({ resolveWithObject: true });
    const raw = { raw: { width: info.width, height: info.height, channels: info.channels } };
    const top = Math.min(info.width, MOST);
    const widths = [...LADDER.filter((w) => w < top * NEAR), top];
    const verbatim = !box && /\.webp$/i.test(file) && top === info.width;

    const hash = crypto.createHash("sha1");
    const files = [];
    for (const width of widths) {
      const bytes =
        verbatim && width === info.width
          ? fs.readFileSync(source)
          : await sharp(data, raw).resize({ width, kernel: "lanczos3" }).webp(WEBP).toBuffer();
      const out = `${name}-${width}.webp`;
      fs.writeFileSync(path.join(to, out), bytes);
      made.add(out);
      hash.update(bytes);
      files.push(`${width} ${(bytes.length / 1024).toFixed(0)}KB`);
    }

    const tiny = await sharp(data, raw)
      .resize({ width: PLACEHOLDER.width, kernel: "lanczos3" })
      .blur(PLACEHOLDER.blur)
      .webp({ quality: PLACEHOLDER.quality, effort: 6 })
      .toBuffer();
    manifest[`${slug}/${name}`] = {
      width: info.width,
      height: info.height,
      widths,
      version: hash.digest("hex").slice(0, 10),
      placeholder: `data:image/webp;base64,${tiny.toString("base64")}`,
    };
    console.log(`work-images: ${slug}/${name} ${info.width} × ${info.height}${box ? " (trimmed)" : ""}: ${files.join(", ")}`);
  }

  for (const old of fs.readdirSync(to)) {
    if (MADE.test(old) && !made.has(old)) {
      fs.rmSync(path.join(to, old));
      console.log(`work-images: removed ${slug}/${old}`);
    }
  }
}

fs.writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`work-images: ${Object.keys(manifest).length} pictures → ${path.relative(root, MANIFEST)}`);
