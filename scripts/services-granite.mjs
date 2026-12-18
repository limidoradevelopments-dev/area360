/**
 * ─── services-granite ───
 *
 * npm run services-granite: writes the services' stone, public/services/
 * stone.svg — the hero's granite at dusk, HONED (2026-11-29, the user: the
 * stone "reads like a dust … make it intentional"; a honed face is ground
 * smooth and matte, its pattern even and muted): one SVG image the seals
 * draw (ServiceSeal), its noises in the seals' own units, each read as a
 * light or a shade by its strength over the stone's tone, which the seal
 * lays under it — a quiet grain a few units across (no longer a speck a
 * pixel), the broad relief, a mid mottling, and soft dark flecks, fewer
 * and larger. No pale crystals: alone in the dark they read as dust.
 * It covers the seal's box and STONE_REACH round it every way: the stone
 * the carving wears through runs past the box (it has no edge of its own). One file, drawn once a size by the browser and kept for every
 * seal. Tune a number here and run it.
 */
import fs from "node:fs";
import path from "node:path";

/* The seal's box and how far the stone may reach past it, its units
   (ServiceSeal SLAB and STONE_REACH). */
const SLAB = 160;
const REACH = 40;
const SIZE = SLAB + 2 * REACH;

const light = (g, o) => `0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 ${g} 0 0 0 ${o}`;
const shade = (g, o) => `0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 ${g} 0 0 0 ${o}`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
<filter id="g" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="0.2" numOctaves="2" seed="4" result="n"/>
<feColorMatrix in="n" values="${light(0.21, -0.11)}" result="a"/>
<feColorMatrix in="n" values="${shade(-0.26, 0.125)}" result="b"/>
<feTurbulence type="fractalNoise" baseFrequency="0.016 0.024" numOctaves="3" seed="9" result="r"/>
<feColorMatrix in="r" values="${light(0.22, -0.1)}" result="c"/>
<feColorMatrix in="r" values="${shade(-0.3, 0.13)}" result="d"/>
<feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="17" result="m"/>
<feColorMatrix in="m" values="${light(0.19, -0.095)}" result="g1"/>
<feColorMatrix in="m" values="${shade(-0.21, 0.1)}" result="g2"/>
<feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="21"/>
<feColorMatrix values="${shade(-1.5, 0.52)}" result="e"/>
<feMerge><feMergeNode in="c"/><feMergeNode in="d"/><feMergeNode in="g1"/><feMergeNode in="g2"/><feMergeNode in="a"/><feMergeNode in="b"/><feMergeNode in="e"/></feMerge>
<feComposite in2="SourceGraphic" operator="in"/>
</filter>
<rect width="${SIZE}" height="${SIZE}" filter="url(#g)"/>
</svg>
`;
const out = path.join(process.cwd(), "public", "services", "stone.svg");
fs.writeFileSync(out, svg);
console.log(`services-granite: wrote ${path.relative(process.cwd(), out)} (${svg.length} bytes)`);
