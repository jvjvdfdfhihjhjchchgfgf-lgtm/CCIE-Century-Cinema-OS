/**
 * TemporalEngine — shared time-controller wrapper.
 *
 * Near the final acts the simulation slows: sim time eases down, subjective
 * time stretches, particles and camera ease into slow movement; past causal
 * events surface as afterimages for the renderer. All perturbation originates
 * from the shared SimulationClock; no independent timers are created here.
 */

import type { EngineContext, SimulationEngine } from '../types';
import { clamp } from '../math';

export class TemporalEngine implements SimulationEngine {
  id = 'temporal';

  update(ctx: EngineContext, dt: number): void {
    if (!ctx.registry.isEnabled('temporal')) return;
    const act = ctx.state.narrative.actIndex;
    // Acts 5–6 slow motion; earlier acts keep normal flow.
    const targetScale = act >= 4 ? Math.max(0.25, 1 - 0.18 * (act - 3)) : 1;
    ctx.clock.setScale(clamp(targetScale, 0.25, 1.5));
    void dt;
  }
}
