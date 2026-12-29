import { describe, it, expect } from 'vitest';
import { makeSim, FIXED_DT } from '../helpers';

describe('Audience decision changes world state measurably', () => {
  it('choice A preserves the universe: stability and resolve rise', () => {
    const sim = makeSim('decision-A');
    sim.step(FIXED_DT);
    const stabilityBefore = sim.state.space.stability;
    const resolveBefore = sim.state.character.resolve;
    sim.decide('A');
    expect(sim.state.space.stability).toBeGreaterThan(stabilityBefore);
    expect(sim.state.character.resolve).toBeGreaterThan(resolveBefore);
    expect(sim.state.audience.decisionHistory).toHaveLength(1);
  });

  it('choice B releases energy: reserve drops and grief rises', () => {
    const sim = makeSim('decision-B');
    sim.step(FIXED_DT);
    const reserveBefore = sim.state.energy.totalReserve;
    const griefBefore = sim.state.character.grief;
    sim.decide('B');
    expect(sim.state.energy.totalReserve).toBeLessThan(reserveBefore);
    expect(sim.state.character.grief).toBeGreaterThan(griefBefore);
  });

  it('choice C rewires the network: threads and attachment rise', () => {
    const sim = makeSim('decision-C');
    sim.step(FIXED_DT);
    const threadsBefore = sim.state.causality.activeThreads;
    const attachmentBefore = sim.state.character.attachment;
    sim.decide('C');
    expect(sim.state.causality.activeThreads).toBeGreaterThan(threadsBefore);
    expect(sim.state.character.attachment).toBeGreaterThan(attachmentBefore);
  });
});
