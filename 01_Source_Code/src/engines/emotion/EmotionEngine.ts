/**
 * EmotionEngine — continuous 8-dimensional emotion vector in [0, 1].
 *
 * Keys: curiosity, tension, wonder, fear, hope, grief, resolve, acceptance.
 * Updates use damping, inertia (per-step delta cap), delay response and slow
 * baseline decay; emotion history is retained for pacing and lighting reads.
 * A vector can never jump from 0 to 1 in a single step.
 */

import type { EngineContext, SimulationEngine } from '../types';
import type { EmotionVector, EmotionKey } from '../../core/WorldState';
import { EMOTION_KEYS } from '../../core/WorldState';
import { clamp } from '../math';

const MAX_DELTA_PER_STEP = 0.12;
const RESPONSE = 0.22;
const BASELINE = 0.03;
const HISTORY_CAP = 120;

export class EmotionEngine implements SimulationEngine {
  id = 'emotion';

  update(ctx: EngineContext, dt: number): void {
    if (!ctx.registry.isEnabled('emotion')) return;
    const { state } = ctx;
    const c = state.character;

    const targets: Record<EmotionKey, number> = {
      curiosity: c.curiosity,
      tension: clamp(c.fear + state.space.disturbance * 0.5, 0, 1),
      wonder: clamp(c.curiosity + state.life.diversity * 0.4, 0, 1),
      fear: c.fear,
      hope: clamp(state.life.count * 0.01 + state.life.cooperation * 0.3, 0, 1),
      grief: c.grief,
      resolve: c.resolve,
      acceptance: c.acceptance,
    };

    for (const key of EMOTION_KEYS) {
      const target = targets[key];
      const current = state.emotion[key];
      const delta = clamp(target - current, -MAX_DELTA_PER_STEP, MAX_DELTA_PER_STEP);
      state.emotion[key] = clamp(current + delta * RESPONSE * 4, 0, 1);
      // Slow decay toward baseline.
      state.emotion[key] = clamp(state.emotion[key] + (BASELINE - state.emotion[key]) * 0.02, 0, 1);
    }

    if (state.meta.step % 2 === 0) {
      state.emotionHistory.push({ ...state.emotion });
      if (state.emotionHistory.length > HISTORY_CAP) state.emotionHistory.shift();
    }
    void dt;
  }
}

export function normalizeEmotion(vec: EmotionVector): EmotionVector {
  const out = { ...vec };
  for (const key of EMOTION_KEYS) out[key] = clamp(out[key], 0, 1);
  return out;
}
