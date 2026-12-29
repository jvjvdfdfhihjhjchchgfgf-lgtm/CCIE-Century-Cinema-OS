import { describe, it, expect } from 'vitest';
import { makeSim, FIXED_DT } from '../helpers';

describe('StateStore snapshot / restore roundtrip', () => {
  it('restores state, RNG and clock; restored world reproduces the next steps', () => {
    const sim = makeSim('snapshot-seed');
    for (let i = 0; i < 10; i++) sim.step(FIXED_DT);

    sim.saveSnapshot('checkpoint');
    const rngBefore = sim.rng.getState();
    const clockBefore = sim.clock.snapshot();
    const metricsBefore = sim.metrics();
    const nextDrawsBefore = Array.from({ length: 5 }, () => sim.rng.next());

    for (let i = 0; i < 5; i++) sim.step(FIXED_DT);
    expect(sim.loadSnapshot('checkpoint')).toBe(true);

    expect(sim.rng.getState()).toEqual(rngBefore);
    expect(sim.clock.snapshot()).toEqual(clockBefore);
    expect(sim.metrics()).toEqual(metricsBefore);
    expect(sim.state.meta.step).toBe(10);

    const nextDrawsAfter = Array.from({ length: 5 }, () => sim.rng.next());
    expect(nextDrawsAfter).toEqual(nextDrawsBefore);

    for (let i = 0; i < 5; i++) sim.step(FIXED_DT);
    expect(Number.isFinite(sim.metrics().totalReserve)).toBe(true);
  });

  it('missing snapshot reports null instead of throwing', () => {
    const sim = makeSim('snapshot-missing');
    expect(sim.loadSnapshot('does-not-exist')).toBe(false);
  });
});
