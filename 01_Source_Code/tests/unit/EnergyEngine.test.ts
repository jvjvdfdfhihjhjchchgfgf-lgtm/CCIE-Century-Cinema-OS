import { describe, it, expect } from 'vitest';
import { makeSim, FIXED_DT } from '../helpers';
import { stepEnergy } from '../../src/engines/energy/EnergyEngine';
import type { EnergyNode } from '../../src/core/WorldState';

function twoNodeContext(reserveA: number, reserveB: number) {
  const sim = makeSim('energy-seed');
  const ctx = sim.context();
  const nodeA: EnergyNode = {
    id: 'a', reserve: reserveA, input: 0, output: 0, threshold: 2, stability: 1, decay: 0.02, reach: 4,
    position: { x: 0, y: 0, z: 0 }, overloaded: false,
  };
  const nodeB: EnergyNode = {
    id: 'b', reserve: reserveB, input: 0, output: 0, threshold: 2, stability: 1, decay: 0.02, reach: 4,
    position: { x: 0, y: 0, z: 0 }, overloaded: false,
  };
  ctx.state.energy.nodes = [nodeA, nodeB];
  return { ctx, nodeA, nodeB };
}

describe('EnergyEngine reserve law E_next = E + incoming − outgoing − decay', () => {
  it('applies transfer, outgoing and decay per node', () => {
    const { ctx, nodeA, nodeB } = twoNodeContext(1, 0.8);
    const dt = 0.1;
    stepEnergy(ctx, dt);

    const exchange = Math.min(1, 0.8) * 0.12 * dt;
    const expectedA = 1 + exchange - exchange - 0.02 * 1 * dt;
    const expectedB = 0.8 + exchange - exchange - 0.02 * 0.8 * dt;
    expect(nodeA.reserve).toBeCloseTo(expectedA, 10);
    expect(nodeB.reserve).toBeCloseTo(expectedB, 10);
    expect(ctx.state.energy.totalReserve).toBeCloseTo(nodeA.reserve + nodeB.reserve, 10);
    expect(Number.isFinite(ctx.state.energy.balance)).toBe(true);
  });

  it('stays finite (no NaN / Infinity) across a parameter sweep', () => {
    for (let reserve = 0; reserve <= 2; reserve += 0.25) {
      for (const decay of [0, 0.01, 0.05, 0.2]) {
        const sim = makeSim(`sweep-${reserve}-${decay}`);
        const ctx = sim.context();
        ctx.config.energyDecay = decay;
        ctx.state.energy.nodes = [
          { id: 'x', reserve, input: 0, output: 0, threshold: 3, stability: 1, decay, reach: 4, position: { x: 0, y: 0, z: 0 }, overloaded: false },
          { id: 'y', reserve: reserve * 0.5, input: 0, output: 0, threshold: 3, stability: 1, decay, reach: 4, position: { x: 1, y: 0, z: 0 }, overloaded: false },
        ];
        stepEnergy(ctx, FIXED_DT);
        for (const n of ctx.state.energy.nodes) {
          expect(Number.isFinite(n.reserve)).toBe(true);
          expect(n.reserve).toBeGreaterThanOrEqual(0);
        }
        expect(Number.isFinite(ctx.state.energy.totalReserve)).toBe(true);
      }
    }
  });
});
