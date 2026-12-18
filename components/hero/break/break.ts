/**
 * ─── Break · the frame break, drawn by the scene ───
 *
 * A call to act over the hero breaks the frame round it (ui/FrameBreak: the
 * frame and the word cut through the word's middle — once, or in three
 * strata — thrown pulse by pulse and home, and other pieces of the frame
 * broken round it). The page measures the layer and hands its break over
 * (ui/frameBreakCore.ts frameBreakSurface), and the scene — the one thing
 * behind it that knows its own pixels — draws it here, in every browser:
 * after the film and the rain, the region round the word is COPIED ON THE
 * GPU (copyTexSubImage2D: GPU memory to GPU memory, never the CPU) and drawn
 * back over itself, the strata and then each piece, by one small program
 * (shaders/break.ts), scissored to what it draws. The word, a page's text,
 * is not in the scene: the page moves that.
 *
 * ONLY WHERE NEEDED, ONLY WHILE IT BREAKS: its own chunk, fetched and its
 * program compiled once the arrival is over and only where a pointer hovers
 * (engine.ts prepareBreak); nothing
 * copied or drawn between beats or without a hand.
 */

import { FRAME_SHARD, type FrameBreakFrame } from "@/components/ui/frameBreakCore";
import { FRAME_BREAK } from "@/components/ui/motion";

import { createProgram, createTarget, deleteTarget, programsLinked, type Program } from "../stage/gl";
import { BREAK_FRAG } from "./shaders/break";

const UNIFORMS = ["uFrame", "uCopy", "uLayer", "uCuts", "uShift", "uSoft", "uFrom", "uTo", "uFeather", "uEcho", "uPiece"] as const;

/* The copy's texture unit: any, the context's binding cache (gl.ts
   sendChangedStateOnly) keeps every pass's own straight. */
const UNIT = 0;

/* A stratum's ends fade over this share of its length, and the outer
   strata over this share of their height from the layer's top and foot:
   mirror frame-break.css --size-frame-break-feather (22%) and
   --size-frame-break-fade (70%). */
const FEATHER = 0.22;
const FADE = 0.7;

/* The copy's first size, shares of the canvas's width: a burst's furthest
   ring round the Contact, which stands near the right edge, reaches ~960 ×
   580 px at 1920 (the copy grows past it, should another ask for more). */
const WARM_COPY = [0.5, 0.3] as const;

export class BreakPass {
  private readonly gl: WebGL2RenderingContext;
  private readonly vao: WebGLVertexArrayObject;
  private readonly program: Program;
  private copy: WebGLTexture | null = null;
  private copyW = 0;
  private copyH = 0;

  /**
   * Compiles its program (on the browser's own threads: gl.ts
   * programsLinked) and resolves with the pass once it can draw — or with
   * null if its owner went in the meantime (`alive`), its program let go.
   */
  static async create(gl: WebGL2RenderingContext, vao: WebGLVertexArrayObject, alive: () => boolean): Promise<BreakPass | null> {
    const pass = new BreakPass(gl, vao);
    try {
      await programsLinked(gl, alive);
    } catch (error) {
      pass.dispose();
      throw error;
    }
    if (!alive()) {
      pass.dispose();
      return null;
    }
    pass.warm();
    return pass;
  }

  private constructor(gl: WebGL2RenderingContext, vao: WebGLVertexArrayObject) {
    this.gl = gl;
    this.vao = vao;
    this.program = createProgram(gl, BREAK_FRAG, UNIFORMS);
  }

  /**
   * ONE UNSEEN DRAW AT ONCE, so the first break does not pay for it.
   * Direct3D (every Windows browser) makes a program's executable on its
   * first draw, and a copy from the canvas its blit on the first copy:
   * measured on the first hover, 125–140 ms frames (2026-11-27; the
   * promise's letters paid the same: promise/assembly.ts). Here, ~4 s
   * before the call to act can be reached: a pixel copied from the canvas,
   * and the program drawn into a one-pixel target. The copy is made at
   * about a burst's size, so the first does not make it again.
   */
  private warm(): void {
    const gl = this.gl;
    /* THE TARGET FIRST, on this pass's own unit: making it binds its
       texture on the active unit, and made after the copy it took the
       copy's place there — the program read the target it drew into, a
       feedback loop, and the draw was refused, warming nothing. */
    gl.activeTexture(gl.TEXTURE0 + UNIT);
    const target = createTarget(gl, 1, 1, gl.RGBA8, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.ensureCopy(Math.ceil(WARM_COPY[0] * gl.drawingBufferWidth), Math.ceil(WARM_COPY[1] * gl.drawingBufferWidth));
    gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, 1, 1);
    const u = this.program.uniforms;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
    gl.viewport(0, 0, 1, 1);
    gl.bindVertexArray(this.vao);
    gl.useProgram(this.program.handle);
    gl.uniform1i(u.uFrame, UNIT);
    gl.uniform4f(u.uCopy, 0, 0, 1, 1);
    gl.uniform4f(u.uLayer, 0, 0, 1, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    deleteTarget(gl, target);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /**
   * Over the canvas's finished frame (bound), the break `f` (viewport CSS
   * px), on a canvas whose top-left stands at `originX`, `originY` in the
   * viewport, `scale` device px a CSS px, `width` × `height` device px.
   */
  draw(f: FrameBreakFrame, originX: number, originY: number, scale: number, width: number, height: number): void {
    const gl = this.gl;
    /* A box on the screen (CSS px) in the canvas's device px, from its foot. */
    const across = (x: number) => (x - originX) * scale;
    const up = (y: number) => height - (y - originY) * scale;
    const left = across(f.left);
    const w = f.width * scale;
    const h = f.height * scale;
    const bottom = up(f.top) - h;
    /* WHAT IS COPIED: the layer and every piece, each with what it can take
       its picture from — as far again as its throw, and two sigmas of its
       softness. */
    let reach = Math.abs(f.echoShift) + 2 * f.echoSoft;
    for (let i = 0; i < 3; i += 1) reach = Math.max(reach, Math.abs(f.shift[i]) + 2 * f.soft[i]);
    let minX = left - reach * scale;
    let maxX = left + w + reach * scale;
    let minY = bottom;
    let maxY = bottom + h;
    const { shards } = f;
    for (let j = 0; j < f.shardCount; j += 1) {
      const o = j * FRAME_SHARD;
      const aside = Math.abs(shards[o + 4]) * scale;
      const over = Math.abs(shards[o + 5]) * scale;
      minX = Math.min(minX, across(shards[o]) - aside);
      maxX = Math.max(maxX, across(shards[o] + shards[o + 2]) + aside);
      minY = Math.min(minY, up(shards[o + 1] + shards[o + 3]) - over);
      maxY = Math.max(maxY, up(shards[o + 1]) + over);
    }
    const cx0 = Math.max(0, Math.floor(minX) - 1);
    const cx1 = Math.min(width, Math.ceil(maxX) + 1);
    const cy0 = Math.max(0, Math.floor(minY) - 1);
    const cy1 = Math.min(height, Math.ceil(maxY) + 1);
    const cw = cx1 - cx0;
    const ch = cy1 - cy0;
    if (cw <= 0 || ch <= 0) return;

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.activeTexture(gl.TEXTURE0 + UNIT);
    this.ensureCopy(cw, ch);
    gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, cx0, cy0, cw, ch);

    const u = this.program.uniforms;
    gl.bindVertexArray(this.vao);
    gl.useProgram(this.program.handle);
    gl.uniform1i(u.uFrame, UNIT);
    gl.uniform4f(u.uCopy, cx0, cy0, cw, ch);
    gl.uniform4f(u.uLayer, left, bottom, w, h);
    gl.uniform2f(u.uCuts, f.cuts[0] * scale, f.cuts[1] * scale);
    gl.uniform3f(u.uShift, f.shift[0] * scale, f.shift[1] * scale, f.shift[2] * scale);
    gl.uniform3f(u.uSoft, f.soft[0] * scale, f.soft[1] * scale, f.soft[2] * scale);
    gl.uniform3f(u.uFrom, f.span[0], f.span[2], f.span[4]);
    gl.uniform3f(u.uTo, f.span[1], f.span[3], f.span[5]);
    gl.uniform2f(u.uFeather, FEATHER, FADE);
    gl.uniform3f(u.uEcho, f.echoShift * scale, f.echoSoft * scale, f.echoLight);
    gl.uniform3f(u.uPiece, 0, 1, 0);
    gl.viewport(0, 0, width, height);
    gl.enable(gl.SCISSOR_TEST);
    this.over(left, bottom, w, h, width, height);

    /* THE PIECES ROUND IT: each the program's foot stratum alone, over its
       own box, whole to its top and foot, blended over what stands there. */
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform2f(u.uCuts, 0, 0);
    gl.uniform3f(u.uFrom, 0, 0, 0);
    gl.uniform3f(u.uTo, 0, 0, 0);
    gl.uniform2f(u.uFeather, FRAME_BREAK.shards.feather, 1e-4);
    for (let j = 0; j < f.shardCount; j += 1) {
      const o = j * FRAME_SHARD;
      const pw = shards[o + 2] * scale;
      const ph = shards[o + 3] * scale;
      const px = across(shards[o]);
      const py = up(shards[o + 1]) - ph;
      const thrown = shards[o + 4] * scale;
      gl.uniform4f(u.uLayer, px, py, pw, ph);
      gl.uniform3f(u.uShift, thrown, thrown, thrown);
      gl.uniform3f(u.uPiece, shards[o + 5] * scale, shards[o + 6], 1);
      this.over(px, py, pw, ph, width, height);
    }
    gl.disable(gl.BLEND);
    /* The scene's own, as its other passes leave it. */
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.SCISSOR_TEST);
  }

  /* The program over one box (device px from the foot), where it is on the
     canvas. */
  private over(x: number, y: number, w: number, h: number, width: number, height: number): void {
    const gl = this.gl;
    const x0 = Math.max(0, Math.floor(x));
    const x1 = Math.min(width, Math.ceil(x + w));
    const y0 = Math.max(0, Math.floor(y));
    const y1 = Math.min(height, Math.ceil(y + h));
    if (x1 <= x0 || y1 <= y0) return;
    gl.scissor(x0, y0, x1 - x0, y1 - y0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* The copy's texture, bound on the active unit: grown, never shrunk (a
     fifth over, so a beat's wider throw does not remake it). */
  private ensureCopy(w: number, h: number): void {
    const gl = this.gl;
    if (this.copy && w <= this.copyW && h <= this.copyH) {
      gl.bindTexture(gl.TEXTURE_2D, this.copy);
      return;
    }
    if (this.copy) gl.deleteTexture(this.copy);
    this.copyW = Math.ceil(Math.max(w, this.copyW) * 1.2);
    this.copyH = Math.ceil(Math.max(h, this.copyH) * 1.2);
    const tex = gl.createTexture();
    if (!tex) throw new Error("break: texture allocation failed");
    this.copy = tex;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    /* RGB: the canvas has no alpha (engine.ts), and a copy's format may not
       ask for channels its source lacks. */
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, this.copyW, this.copyH, 0, gl.RGB, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  dispose(): void {
    const gl = this.gl;
    if (gl.isContextLost()) return;
    if (this.copy) gl.deleteTexture(this.copy);
    this.copy = null;
    gl.deleteProgram(this.program.handle);
  }
}
