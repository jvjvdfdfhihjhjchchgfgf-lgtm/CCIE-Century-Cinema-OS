/** Small numerical helpers shared by engines (pure, node-safe). */

import type { Vec3 } from '../core/WorldState';

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function finite(value: number, fallback = 0): number {
  return Number.isFinite(value) ? value : fallback;
}

export function vadd(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function vsub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

export function vscale(a: Vec3, s: number): Vec3 {
  return { x: a.x * s, y: a.y * s, z: a.z * s };
}

export function vlen(a: Vec3): number {
  return Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
}

export function vdist(a: Vec3, b: Vec3): number {
  return vlen(vsub(a, b));
}

export function vnorm(a: Vec3): Vec3 {
  const l = vlen(a);
  if (l < 1e-9) return { x: 0, y: 0, z: 0 };
  return vscale(a, 1 / l);
}
