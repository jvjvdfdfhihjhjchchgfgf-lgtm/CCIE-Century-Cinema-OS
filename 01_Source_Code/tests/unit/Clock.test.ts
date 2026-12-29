import { describe, it, expect } from 'vitest';
import { SimulationClock } from '../../src/core/SimulationClock';

describe('SimulationClock pause and scale', () => {
  it('pause freezes simulation advance on every driven layer', () => {
    const clock = new SimulationClock();
    clock.pause();
    clock.advance(0.5);
    expect(clock.simTime).toBe(0);
    expect(clock.narrativeTime).toBe(0);
    expect(clock.subjectiveTime).toBe(0);
    expect(clock.causalTime).toBe(0);
  });

  it('time scale multiplies the advance correctly', () => {
    const clock = new SimulationClock();
    clock.setScale(2);
    clock.advance(0.5);
    expect(clock.simTime).toBeCloseTo(1, 10);
    expect(clock.causalTime).toBeCloseTo(1, 10);
  });

  it('snapshot restores clock state', () => {
    const clock = new SimulationClock();
    clock.setScale(0.5);
    clock.advance(0.3);
    const snap = clock.snapshot();
    clock.advance(1);
    clock.restore(snap);
    expect(clock.simTime).toBeCloseTo(0.15, 10);
    expect(clock.scale).toBe(0.5);
    expect(clock.paused).toBe(false);
  });
});
