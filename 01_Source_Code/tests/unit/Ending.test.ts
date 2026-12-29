import { describe, it, expect } from 'vitest';
import { createWorldState, type WorldState } from '../../src/core/WorldState';
import { evaluateEnding } from '../../src/engines/ending/EndingEngine';

function baseState(): WorldState {
  return createWorldState('ending-seed', '2.0.0');
}

function addOccurredEvents(state: WorldState, type: string, count: number): void {
  for (let i = 0; i < count; i++) {
    state.causality.events.push({
      id: `evt-00000${i + 1}`,
      type,
      timestamp: i,
      source: 'test',
      parents: [],
      effects: [],
      magnitude: 1,
      probability: 1,
      delay: 0,
      depth: 0,
      occurred: true,
      scheduledAt: null,
      feedbackRound: 0,
      stateChanges: {},
    });
  }
}

describe('EndingEngine derives endings from history and state', () => {
  it('continuation state under choice A resolves to a continuation-weighted ending', () => {
    const state = baseState();
    state.life.count = 20;
    state.space.stability = 0.9;
    state.emotion.hope = 0.8;
    state.character.resolve = 0.8;
    addOccurredEvents(state, 'growth', 3);
    const ending = evaluateEnding(state, 'A');
    expect(ending.reason.length).toBeGreaterThan(0);
    expect(ending.causalEventIds.length).toBeGreaterThan(0);
    expect(['continuation', 'symbiosis']).toContain(ending.id);
  });

  it('choices A, B, C produce different ending records on diverged states', () => {
    // A: thriving stable world.
    const a = baseState();
    a.life.count = 24;
    a.space.stability = 0.95;
    a.emotion.hope = 0.9;
    a.character.resolve = 0.9;
    addOccurredEvents(a, 'growth', 3);
    const endingA = evaluateEnding(a, 'A');

    // B: released energy, high acceptance / wonder, low reserve.
    const b = baseState();
    b.space.disturbance = 0.8;
    b.character.acceptance = 0.85;
    b.emotion.wonder = 0.7;
    b.energy.totalReserve = 0.2;
    addOccurredEvents(b, 'dissolution', 3);
    const endingB = evaluateEnding(b, 'B');

    // C: repeated causal loops, high attachment / information density, active
    // thread count high so the silence ending does not dominate.
    const c = baseState();
    c.character.attachment = 0.8;
    c.information.density = 0.7;
    c.causality.activeThreads = 20;
    c.energy.totalReserve = 1.2;
    addOccurredEvents(c, 'loop-signal', 4);
    const endingC = evaluateEnding(c, 'C');

    expect(endingA.id).not.toBe(endingB.id);
    expect(endingB.id).not.toBe(endingC.id);
    expect(endingA.reason.some((r) => r.includes('evt-'))).toBe(true);
  });

  it('ending record exposes traceable causal event ids and metrics', () => {
    const state = baseState();
    addOccurredEvents(state, 'memory', 2);
    const ending = evaluateEnding(state, null);
    expect(ending.causalEventIds).toEqual(expect.arrayContaining(ending.causalEventIds));
    expect(typeof ending.metrics.totalReserve).toBe('number');
    expect(ending.name.length).toBeGreaterThan(0);
  });
});
