/**
 * ─── The current · a program, and its field's texture ───
 *
 * COMPILED OFF THE MAIN THREAD where the driver can (KHR_parallel_shader_
 * compile): no status is asked for until it says it is done — asked at once,
 * the page waits on the compile (the hero's rule: hero/stage/gl.ts).
 */

import type { CurrentField } from "./field";

export interface CurrentProgram<Uniform extends string> {
  readonly handle: WebGLProgram;
  readonly at: Record<Uniform, WebGLUniformLocation | null>;
  ready(): boolean;
  dispose(): void;
}

/** `onReady` once it can be drawn with (never, if it would not link: the
 *  pictures are then simply the pictures). */
export function makeProgram<Uniform extends string>(
  gl: WebGL2RenderingContext,
  sources: readonly [vertex: string, fragment: string],
  uniforms: readonly Uniform[],
  onReady: () => void,
): CurrentProgram<Uniform> | null {
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const handle = gl.createProgram();
  const shaders = [gl.createShader(gl.VERTEX_SHADER), gl.createShader(gl.FRAGMENT_SHADER)];
  if (!handle || !shaders[0] || !shaders[1]) return null;
  shaders.forEach((shader, k) => {
    if (!shader) return;
    gl.shaderSource(shader, sources[k]);
    gl.compileShader(shader);
    gl.attachShader(handle, shader);
  });
  gl.linkProgram(handle);

  const at = {} as Record<Uniform, WebGLUniformLocation | null>;
  let linked = false;
  let disposed = false;
  let poll = 0;
  const check = () => {
    poll = 0;
    if (disposed || gl.isContextLost()) return;
    if (parallel && !gl.getProgramParameter(handle, parallel.COMPLETION_STATUS_KHR)) {
      poll = requestAnimationFrame(check);
      return;
    }
    if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
      if (process.env.NODE_ENV !== "production") console.error("current:", gl.getProgramInfoLog(handle), ...shaders.map((s) => s && gl.getShaderInfoLog(s)));
      return;
    }
    for (const name of uniforms) at[name] = gl.getUniformLocation(handle, name);
    linked = true;
    onReady();
  };
  poll = requestAnimationFrame(check);

  return {
    handle,
    at,
    ready: () => linked,
    dispose() {
      disposed = true;
      cancelAnimationFrame(poll);
      gl.deleteProgram(handle);
      for (const shader of shaders) gl.deleteShader(shader);
    },
  };
}

/** The field on the GPU: a texel a cell, sent whole each frame (~20 KB). */
export class FieldTexture {
  readonly texture: WebGLTexture | null;
  private cols = 0;
  private rows = 0;

  constructor(private readonly gl: WebGL2RenderingContext) {
    this.texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  /** Sends it, bound to the active unit, and tells the program its grid. */
  send(field: CurrentField, grid: WebGLUniformLocation | null): void {
    const { gl } = this;
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    /* What an uploaded picture may have left set. */
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (this.cols !== field.cols || this.rows !== field.rows) {
      this.cols = field.cols;
      this.rows = field.rows;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, field.cols, field.rows, 0, gl.RG, gl.FLOAT, field.out);
    } else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, field.cols, field.rows, gl.RG, gl.FLOAT, field.out);
    gl.uniform3f(grid, 1 / field.cell, 1 / field.cols, 1 / field.rows);
  }

  dispose(): void {
    this.gl.deleteTexture(this.texture);
  }
}
