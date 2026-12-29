/**
 * GenesisEngine — seeded initial conditions.
 *
 * Produces macro / meso / micro structure descriptors, matter bodies and energy
 * nodes deterministically from the seed. The same seed + configuration rebuilds
 * an identical initial world. This is an artistic approximate model, not a
 * precise cosmology simulation.
 */

import type { EngineContext, SimulationEngine } from '../types';
import type { MatterBody, EnergyNode, Vec3 } from '../../core/WorldState';
import { clamp, finite } from '../math';

function randomPoint(rng: EngineContext['rng'], bounds: number): Vec3 {
  return {
    x: rng.range(-bounds, bounds),
    y: rng.range(-bounds, bounds),
    z: rng.range(-bounds, bounds),
  };
}

export function initGenesis(ctx: EngineContext): void {
  const { state, rng, config } = ctx;
  const s = state.space;

  s.gravity = config.gravity;
  s.entropyGrowth = config.entropyGrowth;
  s.infoDensity = config.infoDensity;
  s.lifeProbability = config.lifeProbability;
  s.causalComplexity = config.causalGraphComplexity;
  s.vacuumFluctuation = config.vacuumFluctuation;
  s.stability = config.spatialStability;
  s.scale = config.spatialScale;
  s.bounds = 12;
  s.density = finite(config.matterDistribution * config.initialEnergyDensity, 0.5);
  s.disturbance = 0;

  // Matter bodies
  const bodies: MatterBody[] = [];
  for (let i = 0; i < config.bodyCount; i++) {
    const mass = finite(rng.range(0.4, 2.4), 1);
    bodies.push({
      id: `body-${i}`,
      mass,
      radius: finite(0.18 + mass * 0.08, 0.25),
      position: randomPoint(rng, s.bounds),
      velocity: { x: rng.signed() * 0.05, y: rng.signed() * 0.05, z: rng.signed() * 0.05 },
      merged: false,
    });
  }
  state.matter.bodies = bodies;
  state.matter.count = bodies.length;
  state.matter.totalMass = bodies.reduce((sum, b) => sum + b.mass, 0);

  // Energy nodes
  const nodes: EnergyNode[] = [];
  for (let i = 0; i < config.nodeCount; i++) {
    const reserve = finite(config.initialEnergyDensity * rng.range(0.5, 1.4), 0.8);
    nodes.push({
      id: `energy-${i}`,
      reserve,
      input: 0,
      output: 0,
      threshold: finite(rng.range(1.0, 1.6), 1.2),
      stability: finite(rng.range(0.6, 1), 0.8),
      decay: config.energyDecay,
      reach: finite(rng.range(2.5, 4.5), 3.5),
      position: randomPoint(rng, s.bounds * 0.7),
      overloaded: false,
    });
  }
  state.energy.nodes = nodes;
  state.energy.totalReserve = nodes.reduce((sum, n) => sum + n.reserve, 0);

  // Structure descriptors consumed by rendering
  state.structure.macro = [
    `spatial-scale=${s.scale.toFixed(2)}`,
    `cluster-density=${s.density.toFixed(2)}`,
    `bounds=${s.bounds.toFixed(1)}`,
  ];
  state.structure.meso = [
    `filament-nodes=${nodes.length}`,
    `causal-complexity=${s.causalComplexity.toFixed(2)}`,
    `info-density=${s.infoDensity.toFixed(2)}`,
  ];
  state.structure.micro = [
    `vacuum-fluctuation=${s.vacuumFluctuation.toFixed(2)}`,
    `entropy-growth=${s.entropyGrowth.toFixed(2)}`,
    `seed=${state.meta.seed}`,
  ];

  state.space.stability = clamp(s.stability, 0, 1);
  ctx.bus.emit('genesis:initialized', { bodies: bodies.length, nodes: nodes.length });
}

export class GenesisEngine implements SimulationEngine {
  id = 'genesis';
  private initialized = false;

  update(ctx: EngineContext): void {
    if (this.initialized) return;
    this.initialized = true;
    initGenesis(ctx);
  }
}
