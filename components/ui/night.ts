/**
 * ─── The night a scene lays its ground on ───
 *
 * A scene's canvas draws the page's black where it has nothing to show, and
 * must draw it EXACTLY (a level off reads as a box round it). It reads the
 * ground from its stylesheet's token, never from a background: the
 * sections a scene stands in may be drawn on nothing (the process and the
 * closing call, one under the other: process.css, cta.css).
 */

/** The grey of the colour token `name` on `element`, 0 to 1 (one channel:
 *  the dark system is grey); the page's night if it cannot be read. */
export function nightOf(element: HTMLElement, name: string): number {
  const ground = getComputedStyle(element).getPropertyValue(name).trim();
  const hex = /^#([\da-f])[\da-f]{2}$/i.exec(ground) ?? /^#([\da-f]{2})/i.exec(ground);
  if (hex) return parseInt(hex[1].length === 1 ? hex[1] + hex[1] : hex[1], 16) / 255;
  const [red] = ground.match(/[\d.]+/g) ?? [];
  return red === undefined ? 10 / 255 : Number(red) / 255;
}
