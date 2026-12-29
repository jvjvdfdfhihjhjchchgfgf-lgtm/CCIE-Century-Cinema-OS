/**
 * EnergyEngine — node reserve bookkeeping with the law
 *
 *     E_next = E + incoming − outgoing − decay
 *
 * Energy flows between nodes within reach; reserves decay over time. An over-
 * threshold node fires a real cross-module chain (star overload → spatial
 * disturbance → causality rewire → character perception anomaly → director
 * shot change → audio tension → narrative crisis), wired in Simulator through
 * the event bus. Energy change alters downstream world state, not just brightness.
 */

import type { EngineContext, SimulationEngine } from '../types';
import type { EnergyNode } from '../../core/WorldState';
import { clamp, finite, vdist } from '../math';

const TRANSFER_RATE = 0.12;

export function stepEnergy(ctx: EngineContext, dt: number): void {
  const { state, config } = ctx;
  if (!ctx.registry.isEnabled('energy')) return;

  const nodes = state.energy.nodes;
  let totalIn = 0;
  let totalOut = 0;
  let totalDecay = 0;
  const before = state.energy.totalReserve;

  for (const n of nodes) {
    n.input = 0;
    n.output = 0;
  }

  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i];
      const b = nodes[j];
      const d = vdist(a.position, b.position);
      if (d <= Math.min(a.reach, b.reach)) {
        const exchange = Math.min(a.reserve, b.reserve) * TRANSFER_RATE * dt;
        a.input += exchange;
        b.output += exchange;
        b.input += exchange;
        a.output += exchange;
      }
    }
  }

  for (const n of nodes) {
    const decay = n.decay * n.reserve * dt;
    const next = n.reserve + n.input - n.output - decay;
    n.reserve = clamp(finite(next, 0), 0, 3);
    totalIn += n.input;
    totalOut += n.output;
    totalDecay += decay;

    if (!n.overloaded && n.reserve > n.threshold) {
      n.overloaded = true;
      state.energy.overloadCount += 1;
      state.energy.thresholdFired = true;
      ctx.bus.emit('energy:overload', {
        nodeId: n.id,
        reserve: n.reserve,
        threshold: n.threshold,
      });
    } else if (n.overloaded && n.reserve < n.threshold * 0.6) {
      n.overloaded = false;
    }
  }

  state.energy.input = totalIn;
  state.energy.output = totalOut;
  state.energy.decay = totalDecay;
  state.energy.totalReserve = nodes.reduce((sum, n) => sum + n.reserve, 0);
  state.energy.balance = finite(state.energy.totalReserve - before);
  void config;
}

export class EnergyEngine implements SimulationEngine {
  id = 'energy';
  update(ctx: EngineContext, dt: number): void {
    stepEnergy(ctx, dt);
  }
}
