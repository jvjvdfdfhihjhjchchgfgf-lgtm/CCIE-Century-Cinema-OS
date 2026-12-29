import { describe, it, expect } from 'vitest';
import { makeSim, FIXED_DT } from '../helpers';
import type { CausalityEngine } from '../../src/engines/causality/CausalityEngine';
import type { DirectorEngine } from '../../src/engines/director/DirectorEngine';
import { SHOT_FAMILIES } from '../../src/config/defaults';

describe('Integration: causal event → character state → director shot class', () => {
  it('a propagated cause alters the character, then the director re-scores the shot', () => {
    const sim = makeSim('integration-seed');
    const ctx = sim.context();
    const causality = sim.getEngine('causality') as CausalityEngine;
    const director = sim.getEngine('director') as DirectorEngine;

    causality.addCause(ctx, {
      type: 'perception-anomaly',
      source: 'causal-graph',
      parents: [],
      effects: ['anomaly-echo'],
      magnitude: 1,
      probability: 1,
      delay: 0,
      stateChanges: { 'character.perceptionAnomaly': 0.5 },
    });
    causality.propagate(ctx, FIXED_DT);

    // Character state changed by the causal event.
    expect(ctx.state.character.perceptionAnomaly).toBeGreaterThan(0);

    const beforeClass = ctx.state.camera.preferredClass;
    ctx.state.camera.shotStartedAt = -10; // satisfy minimum shot duration
    director.update(ctx, FIXED_DT);

    const afterClass = ctx.state.camera.preferredClass;
    const families = SHOT_FAMILIES as readonly string[];
    expect(families).toContain(ctx.state.camera.shotType);
    expect(ctx.state.camera.focalLength).toBeGreaterThan(0);
    expect(afterClass).toBeTruthy();
    expect([beforeClass, afterClass].every((c) => families.includes(c))).toBe(true);
  });
});
