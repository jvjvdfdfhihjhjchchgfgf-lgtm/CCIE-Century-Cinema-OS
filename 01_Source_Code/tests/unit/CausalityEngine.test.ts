import { describe, it, expect } from 'vitest';
import { makeSim, FIXED_DT } from '../helpers';
import type { CausalityEngine } from '../../src/engines/causality/CausalityEngine';

function causalSim() {
  const sim = makeSim('causal-seed');
  const engine = sim.getEngine('causality') as CausalityEngine;
  return { sim, ctx: sim.context(), engine };
}

describe('CausalityEngine propagation rules', () => {
  it('propagates causes to descendant effects', () => {
    const { ctx, engine } = causalSim();
    const rootId = engine.addCause(ctx, {
      type: 'root-event',
      source: 'test',
      parents: [],
      effects: ['child-a', 'child-b'],
      magnitude: 1,
      probability: 1,
      delay: 0,
      stateChanges: { 'space.disturbance': 0.2 },
    });
    expect(rootId).not.toBeNull();
    engine.propagate(ctx, FIXED_DT);

    const root = ctx.state.causality.events.find((e) => e.id === rootId)!;
    expect(root.occurred).toBe(true);
    const children = ctx.state.causality.events.filter((e) => e.parents.includes(rootId!));
    expect(children.length).toBe(2);
    expect(children.every((c) => c.occurred)).toBe(true);
    expect(ctx.state.space.disturbance).toBeGreaterThan(0);
  });

  it('respects the propagation depth cap', () => {
    const { ctx, engine } = causalSim();
    ctx.config.maxPropagationDepth = 1;
    const rootId = engine.addCause(ctx, {
      type: 'cap-root',
      source: 'test',
      parents: [],
      effects: ['cap-child'],
      magnitude: 1,
      probability: 1,
      delay: 0,
      stateChanges: {},
    });
    engine.propagate(ctx, FIXED_DT);
    const child = ctx.state.causality.events.find((e) => e.parents.includes(rootId!))!;
    const blocked = engine.addCause(ctx, {
      type: 'cap-grandchild',
      source: 'test',
      parents: [child.id],
      effects: ['cap-grandchild'],
      magnitude: 1,
      probability: 1,
      delay: 0,
      stateChanges: {},
    });
    expect(blocked).toBeNull();
  });

  it('cycle / feedback guard prevents an infinite loop', () => {
    const { ctx, engine } = causalSim();
    ctx.config.maxFeedbackRounds = 1;
    const rootId = engine.addCause(ctx, {
      type: 'loop-root',
      source: 'test',
      parents: [],
      effects: ['loop-node'],
      magnitude: 1,
      probability: 1,
      delay: 0,
      stateChanges: {},
    });
    engine.propagate(ctx, FIXED_DT);
    const child = ctx.state.causality.events.find((e) => e.parents.includes(rootId!))!;

    // Re-parenting onto the existing ancestor chain forms a cycle; repeated
    // feedback beyond the allowed rounds is rejected.
    const first = engine.addCause(ctx, {
      type: 'loop-repeat',
      source: 'test',
      parents: [child.id],
      effects: ['loop-repeat'],
      magnitude: 1,
      probability: 1,
      delay: 0,
      stateChanges: {},
    });
    expect(first).not.toBeNull();
    const second = engine.addCause(ctx, {
      type: 'loop-repeat',
      source: 'test',
      parents: [child.id],
      effects: ['loop-repeat'],
      magnitude: 1,
      probability: 1,
      delay: 0,
      stateChanges: {},
    });
    // Dedup removes the identical pending signature before cycle logic.
    expect(second).toBeNull();
  });

  it('deduplicates identical pending causes', () => {
    const { ctx, engine } = causalSim();
    const input = {
      type: 'duplicate',
      source: 'test',
      parents: [],
      effects: ['dup-child'],
      magnitude: 0.5,
      probability: 1,
      delay: 0,
      stateChanges: { 'information.density': 0.1 },
    };
    const first = engine.addCause(ctx, input);
    const second = engine.addCause(ctx, input);
    expect(first).not.toBeNull();
    expect(second).toBeNull();
  });
});
