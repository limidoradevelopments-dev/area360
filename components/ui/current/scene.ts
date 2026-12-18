/**
 * ─── The current over a scene ───
 *
 * For a scene that draws itself on a canvas of its own (the portrait the page
 * closes on: cta/portrait/engine.ts), in that scene's context: what it has
 * just drawn is copied on the GPU and laid back with the water's exposure
 * over it (shaders/scene.ts). Nothing is copied, sent or drawn while the
 * water is still: the scene then costs what it did.
 *
 * ITS LIFE IS THE ENGINE'S: the engine says where the hand is, how long a
 * frame took, and what strip it has drawn; it puts its own program back
 * after `draw`.
 */

import { printPx } from "../scale";

import { CurrentField, type FieldScale } from "./field";
import { FieldTexture, makeProgram } from "./program";
import { CURRENT_VERT } from "./shaders/current";
import { SCENE_FRAG, SCENE_UNIFORMS } from "./shaders/scene";

export interface SceneCurrent {
  readonly field: CurrentField;
  /** The scene's canvas: its CSS size, its px a CSS px. */
  size(width: number, height: number, scale: number): void;
  /** Its executables made, on a draw that shows nothing (Direct3D makes a
   *  program's, and a copy's, on its first): not on the hand's first move. */
  warm(): void;
  /** Lays the water over the strip the scene has just drawn, `top` to
   *  `bottom` CSS px down the canvas. Its own state left behind: the scene's
   *  program and its texture unit are the engine's to put back. */
  draw(top: number, bottom: number, seed: number): void;
  dispose(): void;
}

/** In the engine's own context, which must draw without an alpha channel.
 *  `night`: the page's black, 0 to 1. `onReady`: it may be warmed now. */
export function createSceneCurrent(gl: WebGL2RenderingContext, scale: FieldScale, night: number, onReady: () => void): SceneCurrent {
  const field = new CurrentField(scale);
  const fieldTexture = new FieldTexture(gl);
  const drawn = gl.createTexture();
  let drawnW = 0;
  let drawnH = 0;
  let cssH = 1;
  let px = 1;
  const program = makeProgram(gl, [CURRENT_VERT, SCENE_FRAG], SCENE_UNIFORMS, onReady);

  function keep(w: number, h: number): void {
    if (w <= drawnW && h <= drawnH) return;
    /* In steps: made again at every frame a stroke grows, it was a texture a
       frame. */
    drawnW = Math.max(drawnW, Math.min(gl.drawingBufferWidth, Math.ceil(w / 256) * 256));
    drawnH = Math.max(drawnH, Math.min(gl.drawingBufferHeight, Math.ceil(h / 256) * 256));
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, drawnW, drawnH, 0, gl.RGB, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  return {
    field,
    size(width, height, scale_) {
      cssH = height;
      px = scale_;
      field.size(width, height, printPx());
    },
    draw(top, bottom, seed) {
      if (!program?.ready()) return;
      const wide = gl.drawingBufferWidth;
      const high = gl.drawingBufferHeight;
      const w = field.window;
      /* What the water has taken, and as far round it as a streak reaches,
         inside the strip: past it is an older picture. */
      const from = Math.max(0, top);
      const to = Math.min(cssH, bottom);
      const box = (room: number) => {
        const x0 = Math.max(0, Math.floor((w.x0 * field.cell - room) * px));
        const x1 = Math.min(wide, Math.ceil((w.x1 * field.cell + room) * px));
        const y0 = Math.max(0, Math.floor((cssH - Math.min(to, w.y1 * field.cell + room)) * px));
        const y1 = Math.min(high, Math.ceil((cssH - Math.max(from, w.y0 * field.cell - room)) * px));
        return [x0, y0, x1 - x0, y1 - y0] as const;
      };
      const [x, y, width, height] = box(0);
      const [keptX, keptY, keptW, keptH] = box(field.reach);
      if (width <= 0 || height <= 0) return;

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, drawn);
      keep(keptW, keptH);
      gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, keptX, keptY, keptW, keptH);

      const { at } = program;
      gl.useProgram(program.handle);
      gl.uniform1i(at.uDrawn, 1);
      gl.uniform4f(at.uFrom, keptX, keptY, 1 / drawnW, 1 / drawnH);
      gl.uniform4f(at.uKept, 0.5 / drawnW, 0.5 / drawnH, (keptW - 0.5) / drawnW, (keptH - 0.5) / drawnH);
      gl.uniform1f(at.uPx, px);
      gl.uniform1f(at.uHigh, high);
      gl.uniform1f(at.uNight, night);
      gl.uniform1f(at.uSeed, seed);
      gl.activeTexture(gl.TEXTURE2);
      fieldTexture.send(field, at.uGrid);
      gl.uniform1i(at.uField, 2);
      gl.activeTexture(gl.TEXTURE0);
      gl.scissor(x, y, width, height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    warm() {
      const w = field.window;
      if (field.live) return;
      w.x1 = w.y1 = 1;
      this.draw(0, cssH, 0);
      w.x1 = w.y1 = 0;
    },
    dispose() {
      program?.dispose();
      fieldTexture.dispose();
      gl.deleteTexture(drawn);
    },
  };
}
