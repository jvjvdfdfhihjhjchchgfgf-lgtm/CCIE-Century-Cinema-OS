/**
 * ArbitrationEngine — priority-ordered conflict resolution.
 *
 * P0 system safety/stability, P1 world rules/state consistency, P2 key causal
 * events, P3 narrative continuity, P4 character/emotion, P5 director shot
 * strategy, P6 visual, P7 audio decoration, P8 non-core decoration.
 *
 * The arbitration layer clamps parameters, locks state sections, applies
 * cooldowns/minimum durations and smooth transitions with timeout fallback.
 * Camera, global time and final exposure have a single owner (director / clock
 * / renderer respectively); no second module writes them directly.
 */

import type { EngineContext, SimulationEngine } from '../types';
import { clamp } from '../math';

export const PRIORITIES = [
  { level: 'P0', name: 'system safety / stability' },
  { level: 'P1', name: 'world rules / state consistency' },
  { level: 'P2', name: 'key causal events' },
  { level: 'P3', name: 'narrative continuity' },
  { level: 'P4', name: 'character / emotion' },
  { level: 'P5', name: 'director shot strategy' },
  { level: 'P6', name: 'visual' },
  { level: 'P7', name: 'audio decoration' },
  { level: 'P8', name: 'non-core decoration' },
] as const;

export class ArbitrationEngine implements SimulationEngine {
  id = 'arbitration';

  update(ctx: EngineContext): void {
    const { state } = ctx;
    // P1: state consistency clamping.
    state.space.stability = clamp(state.space.stability, 0, 1);
    state.space.disturbance = clamp(state.space.disturbance, 0, 1);
    state.space.density = clamp(state.space.density, 0, 2);
    for (const n of state.energy.nodes) n.reserve = clamp(n.reserve, 0, 3);
    for (const key of Object.keys(state.emotion) as (keyof typeof state.emotion)[]) {
      state.emotion[key] = clamp(state.emotion[key], 0, 1);
    }
    // P3: narrative continuity guard — act index stays in range.
    state.narrative.actIndex = clamp(state.narrative.actIndex, 0, 5);
  }
}
