/**
 * ─── Stone · its turn, on the CPU ───
 *
 * The stone's turn on its upright axis (stage/motion.ts TURN), as the
 * shaders take it (shaders/stone.ts stoneTurnXZ / stoneUnturnXZ): a turn in
 * the plan's own square — the cube the stretched diamond plays — carried
 * through its stretch. For whatever the CPU lays round the stone: the rects
 * its slots are drawn over (stone.ts), the flowers' boxes (bloom/bloom.ts),
 * the hand's ripples cut by it and thrown back off it (water/touch.ts).
 * Nothing allocated: each writes into the pair it is given.
 */

import { STONE } from "./optics";

const A = STONE.plan.across;
const B = STONE.plan.along;

/** A point on the water relative to the plan's centre (m), from the stone at
 *  rest to as it stands turned by `turn` (radians). */
export function turnXZ(x: number, z: number, turn: number, out: [number, number]): [number, number] {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const nx = x / A;
  const nz = z / B;
  out[0] = (nx * c + nz * s) * A;
  out[1] = (nz * c - nx * s) * B;
  return out;
}

/** And back: as it stands → at rest. */
export function unturnXZ(x: number, z: number, turn: number, out: [number, number]): [number, number] {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const nx = x / A;
  const nz = z / B;
  out[0] = (nx * c - nz * s) * A;
  out[1] = (nz * c + nx * s) * B;
  return out;
}
