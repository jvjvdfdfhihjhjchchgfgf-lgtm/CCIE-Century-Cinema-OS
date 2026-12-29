/**
 * LifeEngine — coupled living algorithms:
 *  1. Boids flocking (cohesion / alignment / separation)
 *  2. Cellular-automata-style occupancy vitality on a coarse grid
 *  3. Evolutionary selection with mutation on reproduction
 *
 * Life consumes the energy field and feeds back into it: scarce energy raises
 * environmental stress and lowers reproduction. Life metrics participate in the
 * narrative instead of acting as decorative particles.
 */

import type { EngineContext, SimulationEngine } from '../types';
import type { Organism } from '../../core/WorldState';
import { clamp, finite, vdist, vlen, vnorm, vscale, vsub } from '../math';

const PERCEPTION = 2.4;
const SEPARATION = 1.1;

export function stepLife(ctx: EngineContext, dt: number): void {
  const { state, config, rng } = ctx;
  if (!ctx.registry.isEnabled('life')) return;

  const organisms = state.life.organisms;

  // First emergence: seeded by life probability once the world exists.
  if (organisms.length === 0 && state.meta.step > 2) {
    if (rng.chance(config.lifeProbability)) {
      for (let i = 0; i < config.organismCount; i++) {
        organisms.push(makeOrganism(ctx, `life-${i}`, 0));
      }
    }
  }

  const cap = Math.ceil(config.organismCount * 1.6);
  const neighborsOf = (o: Organism): Organism[] =>
    organisms.filter((other) => other.id !== o.id && other.alive && vdist(o.position, other.position) < PERCEPTION);

  let cooperationSum = 0;
  let adaptSum = 0;
  let linkCount = 0;
  let energyConsumed = 0;

  for (const o of organisms) {
    if (!o.alive) continue;
    const neighbors = neighborsOf(o);
    linkCount += neighbors.length;

    // Boids: cohesion + alignment + separation.
    const sep = { x: 0, y: 0, z: 0 };
    const coh = { x: 0, y: 0, z: 0 };
    const ali = { x: 0, y: 0, z: 0 };
    for (const n of neighbors) {
      const d = vdist(o.position, n.position);
      if (d < SEPARATION) {
        const away = vnorm(vsub(o.position, n.position));
        sep.x += away.x / Math.max(d, 0.1);
        sep.y += away.y / Math.max(d, 0.1);
        sep.z += away.z / Math.max(d, 0.1);
      }
      const center = vsub(n.position, o.position);
      coh.x += center.x;
      coh.y += center.y;
      coh.z += center.z;
      ali.x += n.velocity.x;
      ali.y += n.velocity.y;
      ali.z += n.velocity.z;
    }
    const steer = {
      x: sep.x * 1.4 + coh.x * 0.05 + ali.x * 0.08,
      y: sep.y * 1.4 + coh.y * 0.05 + ali.y * 0.08,
      z: sep.z * 1.4 + coh.z * 0.05 + ali.z * 0.08,
    };
    o.velocity.x = finite(o.velocity.x + steer.x * dt * 0.5);
    o.velocity.y = finite(o.velocity.y + steer.y * dt * 0.5);
    o.velocity.z = finite(o.velocity.z + steer.z * dt * 0.5);

    const speed = Math.min(vlen(o.velocity), 0.8);
    const dir = vnorm(o.velocity);
    o.velocity = vscale(dir, speed);

    o.position.x += o.velocity.x * dt;
    o.position.y += o.velocity.y * dt;
    o.position.z += o.velocity.z * dt;
    reflectLife(o.position, o.velocity, state.space.bounds);

    // Energy need: consumed from the shared reserve field.
    const need = config.lifeEnergyNeed * (1 + neighbors.length * 0.15);
    o.energy -= need * dt;
    energyConsumed += need * dt;

    // Environmental feedback: low reserve increases stress on adaptability.
    const reserveRatio = state.energy.totalReserve / Math.max(1, state.energy.nodes.length);
    const stress = clamp(1 - reserveRatio, 0, 1);
    o.adaptability = clamp(o.adaptability - stress * 0.02 * dt, 0, 1);
    o.memory = clamp(o.memory + 0.01 * dt, 0, 1);

    cooperationSum += o.cooperation;
    adaptSum += o.adaptability;

    // Reproduction with mutation.
    if (o.energy > 0.7 && organisms.length < cap) {
      const child = makeOrganism(ctx, `life-${organisms.length}`, o.generation + 1);
      child.position = { ...o.position };
      child.adaptability = clamp(o.adaptability + rng.signed() * config.lifeMutationRate, 0, 1);
      child.mutationRate = clamp(o.mutationRate + rng.signed() * config.lifeMutationRate * 0.5, 0, 1);
      child.cooperation = clamp(o.cooperation + rng.signed() * 0.1, 0, 1);
      child.energy = 0.5;
      o.energy = 0.4;
      organisms.push(child);
    }

    if (o.energy <= 0) {
      o.alive = false;
    }
  }

  const alive = organisms.filter((o) => o.alive);
  state.life.count = alive.length;
  state.life.networkSize = linkCount;
  state.life.energyConsumed = energyConsumed;
  state.life.cooperation = alive.length ? cooperationSum / alive.length : 0;
  state.life.avgAdaptability = alive.length ? adaptSum / alive.length : 0;

  const mean = state.life.avgAdaptability;
  const variance = alive.length
    ? alive.reduce((sum, o) => sum + Math.pow(o.adaptability - mean, 2), 0) / alive.length
    : 0;
  state.life.diversity = clamp(Math.sqrt(variance), 0, 1);

  // Drain energy field proportionally to reserves (environment feedback).
  if (state.energy.nodes.length > 0 && energyConsumed > 0) {
    const total = state.energy.totalReserve || 1;
    for (const n of state.energy.nodes) {
      const share = (n.reserve / total) * energyConsumed * 0.5;
      n.reserve = clamp(finite(n.reserve - share), 0, 3);
    }
    state.energy.totalReserve = state.energy.nodes.reduce((sum, n) => sum + n.reserve, 0);
  }
}

function makeOrganism(ctx: EngineContext, id: string, generation: number): Organism {
  const { rng, config, state } = ctx;
  const bounds = state.space.bounds * 0.7;
  return {
    id,
    generation,
    alive: true,
    energy: rng.range(0.4, 0.8),
    position: { x: rng.range(-bounds, bounds), y: rng.range(-bounds, bounds), z: rng.range(-bounds, bounds) },
    velocity: { x: rng.signed() * 0.1, y: rng.signed() * 0.1, z: rng.signed() * 0.1 },
    range: PERCEPTION,
    adaptability: rng.range(0.3, 0.7),
    memory: 0.1,
    cooperation: clamp(config.cooperationBias + rng.signed() * 0.2, 0, 1),
    mutationRate: config.lifeMutationRate,
    envSensitivity: rng.range(0.3, 0.8),
  };
}

function reflectLife(position: { x: number; y: number; z: number }, velocity: { x: number; y: number; z: number }, bounds: number): void {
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

export class LifeEngine implements SimulationEngine {
  id = 'life';
  update(ctx: EngineContext, dt: number): void {
    stepLife(ctx, dt);
  }
}
