import { describe, it, expect } from 'vitest';
import { makeSim, FIXED_DT } from '../helpers';
import { EMOTION_KEYS, type EmotionVector } from '../../src/core/WorldState';

describe('EmotionEngine inertia and damping', () => {
  it('cannot jump from 0 to 1 in a single step', () => {
    const sim = makeSim('emotion-seed');
    sim.step(FIXED_DT);
    for (const value of Object.values(sim.state.emotion)) {
      expect(value).toBeLessThan(1);
    }
    expect(sim.state.emotion.curiosity).toBeGreaterThanOrEqual(0);
  });

  it('under constant stimulus the vector moves with bounded per-step delta and retains history', () => {
    const sim = makeSim('emotion-steady');
    for (let i = 0; i < 12; i++) sim.step(FIXED_DT);

    const history = sim.state.emotionHistory;
    expect(history.length).toBeGreaterThan(1);
    for (let i = 1; i < history.length; i++) {
      const prev: EmotionVector = history[i - 1];
      const cur: EmotionVector = history[i];
      for (const key of EMOTION_KEYS) {
        const delta = Math.abs(cur[key] - prev[key]);
        expect(delta).toBeLessThanOrEqual(0.22);
      }
    }
    // Curiosity responds upward from its initial zero baseline.
    expect(sim.state.emotion.curiosity).toBeGreaterThan(0);
  });
});
