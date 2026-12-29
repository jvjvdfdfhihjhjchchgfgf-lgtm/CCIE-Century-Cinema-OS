import { describe, it, expect } from 'vitest';
import { makeSim, FIXED_DT } from '../helpers';

describe('AlgorithmRegistry ablation produces observable metric changes', () => {
  it('disabling the life engine freezes life count versus the enabled baseline', () => {
    const enabled = makeSim('life-enabled', { lifeProbability: 1 });
    for (let i = 0; i < 18; i++) enabled.step(FIXED_DT);

    const disabled = makeSim('life-disabled', { lifeProbability: 1 });
    disabled.registry.disable('life');
    for (let i = 0; i < 18; i++) disabled.step(FIXED_DT);

    expect(enabled.state.life.count).toBeGreaterThan(0);
    expect(disabled.state.life.count).toBe(0);
  });

  it('disabling the energy engine holds reserve balance at zero', () => {
    const disabled = makeSim('energy-disabled');
    disabled.registry.disable('energy');
    disabled.step(FIXED_DT);
    expect(disabled.state.energy.balance).toBe(0);
    expect(disabled.state.energy.totalReserve).toBeGreaterThanOrEqual(0);

    const enabled = makeSim('energy-enabled');
    enabled.step(FIXED_DT);
    expect(Number.isFinite(enabled.state.energy.balance)).toBe(true);
  });

  it('registry check reports enabled dependencies and ordering', () => {
    const sim = makeSim('registry-check');
    const order = sim.registry.list().map((e) => e.id);
    const result = sim.registry.check(order);
    expect(result.ok).toBe(true);
    expect(result.missingDependencies).toEqual([]);
  });
});
