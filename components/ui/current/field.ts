/**
 * ─── The current · the field ───
 *
 * The water over one picture, worked out on the CPU: a small grid of where
 * the water goes (`v`) and how far the picture under it has been taken (`d`),
 * a cell ~24 px across at 1920. The hand pushes the water; the water cannot
 * pile up, so it turns back round the push (a pressure, as any fluid sum:
 * Stam, "Stable Fluids", SIGGRAPH 1999); the picture is carried with it,
 * pulled back to itself the while. What a shader is given is `out`: how far
 * the picture has been taken at each cell, CSS px across and down.
 *
 * WHY THE CPU. A picture's whole grid is ~2000 cells and a hand stirs a few
 * hundred of them: well under a millisecond, where the same on the GPU is
 * five programs, six targets and their first draws, for nothing seen. The
 * field is sent as one small texture a frame and nothing is ever read back.
 * The works' pictures, a work's own page and the closing portrait each keep
 * one of these.
 *
 * ONLY WHERE IT MOVES: the sums run over a window round what is stirred,
 * grown by the hand and drawn in as the water stills; at rest `live` is false
 * and nothing runs.
 *
 * Nothing allocated once it is sized.
 */

import { CURRENT } from "./motion";

/** How far past its σ the hand still pushes, and how many cells the window
 *  keeps round what is stirred. */
const REACH = 2.6;
const ROOM = 3;

export interface FieldScale {
  /** The hand's reach, how much of its speed the water takes, and the
   *  picture's reach: times CURRENT's. */
  readonly hand?: number;
  readonly take?: number;
  readonly reach?: number;
}

export class CurrentField {
  /** The grid, and a cell's side, CSS px. */
  cols = 1;
  rows = 1;
  cell = 1;
  /** How far the picture is taken, CSS px: across, down, a pair a cell, row by
   *  row from the top. */
  out = new Float32Array(2);
  /** Whether anything is moved or moving; where (cells, half open). */
  live = false;
  readonly window = { x0: 0, y0: 0, x1: 0, y1: 0 };

  private vx = new Float32Array(1);
  private vy = new Float32Array(1);
  private dx = new Float32Array(1);
  private dy = new Float32Array(1);
  private ax = new Float32Array(1);
  private ay = new Float32Array(1);
  private p = new Float32Array(1);
  private q = new Float32Array(1);
  private div = new Float32Array(1);

  /* The hand: where it is (its pointer), where the water has it, whether it
     is in the water. */
  private toX = 0;
  private toY = 0;
  private atX = 0;
  private atY = 0;
  private held = false;

  private unit = 16;
  private readonly handScale: number;
  private readonly take: number;
  private readonly reachScale: number;

  constructor(scale: FieldScale = {}) {
    this.handScale = scale.hand ?? 1;
    this.take = CURRENT.take * (scale.take ?? 1);
    this.reachScale = scale.reach ?? 1;
  }

  /** The longest a streak can be, CSS px (what a canvas keeps round its
   *  picture). */
  get reach(): number {
    return CURRENT.reachPrint * this.reachScale * this.unit;
  }

  /** Over `width` × `height` CSS px, a print unit `unit` px. Stilled. */
  size(width: number, height: number, unit: number): void {
    this.unit = unit;
    this.cell = CURRENT.cellPrint * this.handScale * unit;
    this.cols = Math.max(4, Math.ceil(width / this.cell));
    this.rows = Math.max(4, Math.ceil(height / this.cell));
    const n = this.cols * this.rows;
    if (this.vx.length < n) {
      for (const name of ["vx", "vy", "dx", "dy", "ax", "ay", "p", "q", "div"] as const) this[name] = new Float32Array(n);
    }
    if (this.out.length !== n * 2) this.out = new Float32Array(n * 2);
    this.clear();
  }

  /** All still, the hand out of the water. */
  clear(): void {
    for (const list of [this.vx, this.vy, this.dx, this.dy, this.p, this.q, this.out]) list.fill(0);
    this.live = false;
    this.held = false;
    this.window.x0 = this.window.y0 = this.window.x1 = this.window.y1 = 0;
  }

  /** The hand at (x, y), CSS px. Out of the water until now, it is put in
   *  there: a hand arriving has not yet moved it. */
  hand(x: number, y: number): void {
    this.toX = x;
    this.toY = y;
    if (this.held) return;
    this.held = true;
    this.atX = x;
    this.atY = y;
  }

  /** The picture moved under the hand, not the hand over it: it is carried
   *  (`x`, `y`) CSS px, and nothing is stirred. */
  ride(x: number, y: number): void {
    this.toX += x;
    this.toY += y;
    this.atX += x;
    this.atY += y;
  }

  /** The hand out of the water: what it left goes on and stills. */
  lift(): void {
    this.held = false;
  }

  /** Whether the hand still has somewhere to be followed to. */
  get followed(): boolean {
    return this.held && Math.hypot(this.toX - this.atX, this.toY - this.atY) > 0.05;
  }

  /** `seconds` on; returns whether anything is still moving. */
  update(seconds: number): boolean {
    if (!this.live && !this.followed) return false;
    const whole = Math.min(seconds, CURRENT.longest);
    if (whole <= 0) return true;
    /* Equal steps, near enough one length at any frame rate: a leftover kept
       for the next frame would make the streaks tremble. */
    const steps = Math.ceil(whole / CURRENT.step);
    for (let k = 0; k < steps; k += 1) this.step(whole / steps);
    this.settle();
    return this.live || this.followed;
  }

  private step(h: number): void {
    const { vx, vy, dx, dy, ax, ay, cols, rows, cell } = this;
    const w = this.window;

    /* ── The hand, and the way it went in this step ── */
    if (this.held) {
      const near = 1 - Math.exp(-CURRENT.follow * h);
      const fromX = this.atX;
      const fromY = this.atY;
      this.atX += (this.toX - fromX) * near;
      this.atY += (this.toY - fromY) * near;
      const wayX = this.atX - fromX;
      const wayY = this.atY - fromY;
      const way = Math.hypot(wayX, wayY);
      if (way > 1e-3) {
        const most = CURRENT.fastest * this.unit * h;
        const taken = (this.take * Math.min(1, most / way)) / h;
        const goX = wayX * taken;
        const goY = wayY * taken;
        const sigma = CURRENT.handPrint * this.handScale * this.unit;
        const reach = sigma * REACH;
        const x0 = Math.max(1, Math.floor((Math.min(fromX, this.atX) - reach) / cell));
        const x1 = Math.min(cols - 1, Math.ceil((Math.max(fromX, this.atX) + reach) / cell));
        const y0 = Math.max(1, Math.floor((Math.min(fromY, this.atY) - reach) / cell));
        const y1 = Math.min(rows - 1, Math.ceil((Math.max(fromY, this.atY) + reach) / cell));
        if (x1 > x0 && y1 > y0) {
          this.open(x0, y0, x1, y1);
          const grip = 1 - Math.exp(-CURRENT.grip * h);
          const least = 1 / (2 * sigma * sigma);
          for (let j = y0; j < y1; j += 1) {
            const cy = (j + 0.5) * cell - fromY;
            for (let i = x0; i < x1; i += 1) {
              const cx = (i + 0.5) * cell - fromX;
              /* From the way it went, not from its end: no beads. */
              const along = Math.max(0, Math.min(1, (cx * wayX + cy * wayY) / (way * way)));
              const ox = cx - wayX * along;
              const oy = cy - wayY * along;
              const share = Math.exp(-(ox * ox + oy * oy) * least) * grip;
              const k = j * cols + i;
              vx[k] += (goX - vx[k]) * share;
              vy[k] += (goY - vy[k]) * share;
            }
          }
        }
      }
    }
    if (!this.live) return;

    /* ── The water carries itself on, turns back round the push, stills ── */
    this.carry(vx, vy, h);
    const still = Math.exp(-CURRENT.still * h);
    for (let j = w.y0; j < w.y1; j += 1) {
      for (let k = j * cols + w.x0, end = j * cols + w.x1; k < end; k += 1) {
        vx[k] = ax[k] * still;
        vy[k] = ay[k] * still;
      }
    }
    this.turnBack();

    /* ── The picture goes with it, and comes back ── */
    this.carry(dx, dy, h);
    const pull = 1 / (this.reach * this.reach);
    for (let j = w.y0; j < w.y1; j += 1) {
      for (let k = j * cols + w.x0, end = j * cols + w.x1; k < end; k += 1) {
        const x = ax[k] + vx[k] * h;
        const y = ay[k] + vy[k] * h;
        const back = Math.exp(-CURRENT.back * (1 + (x * x + y * y) * pull) * h);
        dx[k] = x * back;
        dy[k] = y * back;
      }
    }
  }

  /** The window grown to hold these cells, with room round them. */
  private open(x0: number, y0: number, x1: number, y1: number): void {
    const w = this.window;
    const a = Math.max(1, x0 - ROOM);
    const b = Math.max(1, y0 - ROOM);
    const c = Math.min(this.cols - 1, x1 + ROOM);
    const d = Math.min(this.rows - 1, y1 + ROOM);
    if (!this.live) {
      w.x0 = a;
      w.y0 = b;
      w.x1 = c;
      w.y1 = d;
      this.live = true;
      return;
    }
    w.x0 = Math.min(w.x0, a);
    w.y0 = Math.min(w.y0, b);
    w.x1 = Math.max(w.x1, c);
    w.y1 = Math.max(w.y1, d);
  }

  /** Each cell takes what the water brings it: (`fx`, `fy`) read where the
   *  water there was a step ago, into (`ax`, `ay`). */
  private carry(fx: Float32Array, fy: Float32Array, h: number): void {
    const { vx, vy, ax, ay, cols, rows } = this;
    const w = this.window;
    const cells = h / this.cell;
    for (let j = w.y0; j < w.y1; j += 1) {
      for (let i = w.x0; i < w.x1; i += 1) {
        const k = j * cols + i;
        const x = Math.max(0, Math.min(cols - 1.001, i - vx[k] * cells));
        const y = Math.max(0, Math.min(rows - 1.001, j - vy[k] * cells));
        const i0 = x | 0;
        const j0 = y | 0;
        const s = x - i0;
        const t = y - j0;
        const n = j0 * cols + i0;
        const a = (1 - s) * (1 - t);
        const b = s * (1 - t);
        const c = (1 - s) * t;
        const d = s * t;
        ax[k] = fx[n] * a + fx[n + 1] * b + fx[n + cols] * c + fx[n + cols + 1] * d;
        ay[k] = fy[n] * a + fy[n + 1] * b + fy[n + cols] * c + fy[n + cols + 1] * d;
      }
    }
  }

  /** The water cannot pile up: the pressure the push raises, relaxed, and its
   *  slope taken off. */
  private turnBack(): void {
    const { vx, vy, div, cols } = this;
    const w = this.window;
    for (let j = w.y0; j < w.y1; j += 1) {
      for (let k = j * cols + w.x0, end = j * cols + w.x1; k < end; k += 1) {
        div[k] = (vx[k + 1] - vx[k - 1] + vy[k + cols] - vy[k - cols]) * 0.5;
      }
    }
    let p = this.p;
    let q = this.q;
    for (let pass = 0; pass < CURRENT.pressure; pass += 1) {
      for (let j = w.y0; j < w.y1; j += 1) {
        for (let k = j * cols + w.x0, end = j * cols + w.x1; k < end; k += 1) {
          q[k] = (p[k - 1] + p[k + 1] + p[k - cols] + p[k + cols] - div[k]) * 0.25;
        }
      }
      [p, q] = [q, p];
    }
    this.p = p;
    this.q = q;
    for (let j = w.y0; j < w.y1; j += 1) {
      for (let k = j * cols + w.x0, end = j * cols + w.x1; k < end; k += 1) {
        vx[k] -= (p[k + 1] - p[k - 1]) * 0.5;
        vy[k] -= (p[k + cols] - p[k - cols]) * 0.5;
      }
    }
  }

  /** What the shader is given, no streak longer than the reach; the window
   *  drawn in round what still moves; put down once nothing does. */
  private settle(): void {
    if (!this.live) return;
    const { vx, vy, dx, dy, p, q, out, cols } = this;
    const w = this.window;
    const most = 1 / (this.reach * this.reach);
    const small = CURRENT.asleep * CURRENT.asleep;
    /* Water that would not carry the picture that far before it stills. */
    const slow = small * CURRENT.still * CURRENT.still;
    let x0 = cols;
    let y0 = this.rows;
    let x1 = 0;
    let y1 = 0;
    for (let j = w.y0; j < w.y1; j += 1) {
      for (let i = w.x0; i < w.x1; i += 1) {
        const k = j * cols + i;
        const x = dx[k];
        const y = dy[k];
        const far = x * x + y * y;
        const share = 1 / Math.sqrt(1 + far * most);
        out[2 * k] = x * share;
        out[2 * k + 1] = y * share;
        if (far < small && vx[k] * vx[k] + vy[k] * vy[k] < slow) continue;
        if (i < x0) x0 = i;
        if (i >= x1) x1 = i + 1;
        if (j < y0) y0 = j;
        if (j >= y1) y1 = j + 1;
      }
    }
    const a = Math.max(1, x0 - ROOM);
    const b = Math.max(1, y0 - ROOM);
    const c = Math.min(cols - 1, x1 + ROOM);
    const d = Math.min(this.rows - 1, y1 + ROOM);
    /* What the window lets go of is put down: nothing waits there. */
    for (let j = w.y0; j < w.y1; j += 1) {
      for (let i = w.x0; i < w.x1; i += 1) {
        if (x1 > 0 && i >= a && i < c && j >= b && j < d) continue;
        const k = j * cols + i;
        vx[k] = vy[k] = dx[k] = dy[k] = p[k] = q[k] = 0;
        out[2 * k] = out[2 * k + 1] = 0;
      }
    }
    if (x1 === 0) {
      this.live = false;
      w.x0 = w.y0 = w.x1 = w.y1 = 0;
      return;
    }
    w.x0 = a;
    w.y0 = b;
    w.x1 = c;
    w.y1 = d;
  }
}
