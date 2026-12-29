/**
 * PhysicsEngine — softened gravity, inertia, collision/merge and local density.
 *
 * Artistic approximate physical model (NOT a precise cosmology simulation).
 * Pair interactions use a spatial grid bucket instead of all-pairs O(n²).
 * Force: F = G · m1 · m2 / (r² + eps); close bodies receive repulsion and may
 * merge. Velocity integrates inertia; positions follow fixed-timestep motion.
 */

import type { EngineContext, SimulationEngine } from '../types';
import type { MatterBody, Vec3 } from '../../core/WorldState';
import { clamp, finite, vdist, vnorm, vscale, vsub } from '../math';

const CELL = 2.6;

function cellKey(x: number, y: number, z: number): string {
  return `${Math.floor(x / CELL)},${Math.floor(y / CELL)},${Math.floor(z / CELL)}`;
}

export function stepPhysics(ctx: EngineContext, dt: number): void {
  const { state, config } = ctx;
  if (!ctx.registry.isEnabled('physics')) return;

  const bodies = state.matter.bodies;
  const active = bodies.filter((b) => !b.merged);
  const eps = config.softeningEps;
  const G = config.gravity;

  const grid = new Map<string, MatterBody[]>();
  for (const b of active) {
    const key = cellKey(b.position.x, b.position.y, b.position.z);
    const list = grid.get(key) ?? [];
    list.push(b);
    grid.set(key, list);
  }

  const neighbors = (b: MatterBody): MatterBody[] => {
    const out: MatterBody[] = [];
    const cx = Math.floor(b.position.x / CELL);
    const cy = Math.floor(b.position.y / CELL);
    const cz = Math.floor(b.position.z / CELL);
    for (let ix = cx - 1; ix <= cx + 1; ix++) {
      for (let iy = cy - 1; iy <= cy + 1; iy++) {
        for (let iz = cz - 1; iz <= cz + 1; iz++) {
          const list = grid.get(`${ix},${iy},${iz}`);
          if (list) out.push(...list);
        }
      }
    }
    return out;
  };

  const processed = new Set<string>();
  for (const a of active) {
    for (const b of neighbors(a)) {
      if (a.id === b.id) continue;
      const pairKey = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
      if (processed.has(pairKey)) continue;
      processed.add(pairKey);

      const diff = vsub(b.position, a.position);
      const d = Math.max(vdist(a.position, b.position), 1e-6);
      const r2 = d * d;
      const force = (G * a.mass * b.mass) / (r2 + eps);
      const dir = vnorm(diff);

      const accelA = vscale(dir, (force / a.mass) * dt);
      const accelB = vscale(dir, (-force / b.mass) * dt);
      a.velocity = vaddSafe(a.velocity, accelA);
      b.velocity = vaddSafe(b.velocity, accelB);

      const contact = a.radius + b.radius;
      if (d < contact * 1.15) {
        const overlap = contact - d;
        const push = vscale(dir, overlap * 0.5 * dt);
        a.velocity = vaddSafe(a.velocity, vscale(push, -1));
        b.velocity = vaddSafe(b.velocity, push);
      }

      if (d < contact * 0.7 && a.mass > 0 && b.mass > 0) {
        mergeBodies(a, b);
      }
    }
  }

  // Integrate motion inside bounds with gentle boundary reflection.
  const bounds = state.space.bounds;
  for (const b of active) {
    b.position.x += b.velocity.x * dt;
    b.position.y += b.velocity.y * dt;
    b.position.z += b.velocity.z * dt;
    reflect(b.position, b.velocity, bounds);
    b.velocity.x = finite(b.velocity.x);
    b.velocity.y = finite(b.velocity.y);
    b.velocity.z = finite(b.velocity.z);
  }

  const alive = state.matter.bodies.filter((b) => !b.merged);
  state.matter.count = alive.length;
  state.matter.totalMass = alive.reduce((sum, b) => sum + b.mass, 0);
  const volume = (4 / 3) * Math.PI * Math.pow(bounds, 3) || 1;
  state.matter.localDensity = clamp(state.matter.totalMass / volume, 0, 2);
}

function vaddSafe(a: Vec3, b: Vec3): Vec3 {
  return { x: finite(a.x + b.x), y: finite(a.y + b.y), z: finite(a.z + b.z) };
}

function mergeBodies(a: MatterBody, b: MatterBody): void {
  const totalMass = a.mass + b.mass;
  const px = (a.position.x * a.mass + b.position.x * b.mass) / totalMass;
  const py = (a.position.y * a.mass + b.position.y * b.mass) / totalMass;
  const pz = (a.position.z * a.mass + b.position.z * b.mass) / totalMass;
  a.position = { x: px, y: py, z: pz };
  a.velocity = {
    x: (a.velocity.x * a.mass + b.velocity.x * b.mass) / totalMass,
    y: (a.velocity.y * a.mass + b.velocity.y * b.mass) / totalMass,
    z: (a.velocity.z * a.mass + b.velocity.z * b.mass) / totalMass,
  };
  a.mass = totalMass;
  a.radius = Math.cbrt(Math.pow(a.radius, 3) + Math.pow(b.radius, 3));
  b.merged = true;
}

function reflect(position: Vec3, velocity: Vec3, bounds: number): void {
  const axes: ('x' | 'y' | 'z')[] = ['x', 'y', 'z'];
  for (const axis of axes) {
    if (position[axis] > bounds) {
      position[axis] = bounds;
      velocity[axis] = -Math.abs(velocity[axis]) * 0.8;
    } else if (position[axis] < -bounds) {
      position[axis] = -bounds;
      velocity[axis] = Math.abs(velocity[axis]) * 0.8;
    }
  }
}

export class PhysicsEngine implements SimulationEngine {
  id = 'physics';
  update(ctx: EngineContext, dt: number): void {
    stepPhysics(ctx, dt);
  }
}
