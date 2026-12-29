/**
 * Artifact generation (pure simulation, no DOM/WebGL). Writes sample run,
 * registry snapshot and causal chains under artifacts/. Run together with the
 * unit suite or standalone: `npx vitest run tests/export/export-artifacts.test.ts`.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { Simulator } from '../../src/core/Simulator';
import { evaluateEnding } from '../../src/engines/ending/EndingEngine';
import { EXPERIMENT_COMBINATIONS } from '../../src/engines/registry/ExperimentCombinations';
import type { PathChoice } from '../../src/engines/interaction/InteractionController';

const root = process.cwd();
const out = join(root, 'artifacts');
mkdirSync(join(out, 'experiment_data'), { recursive: true });
mkdirSync(join(out, 'algorithm_registry'), { recursive: true });
mkdirSync(join(out, 'causal_examples'), { recursive: true });

const SEED = 'ccie-demo-seed-001';

function runChoice(choice: PathChoice) {
  const sim = new Simulator(SEED);
  sim.init();
  for (let i = 0; i < 180; i += 1) sim.step(1 / 60);
  sim.decide(choice);
  for (let i = 0; i < 120; i += 1) sim.step(1 / 60);
  const s = sim.state;
  s.narrative.actIndex = 5;
  if (!s.narrative.completedKeyEvents.includes('threshold-instant')) {
    s.narrative.completedKeyEvents.push('threshold-instant');
  }
  const ending = evaluateEnding(s, s.audience.decision);
  return {
    choice,
    decisions: s.audience.decisionHistory,
    ending,
    metrics: sim.metrics(),
    eventCount: s.causality.events.length,
    occurredEvents: s.causality.events.filter((e) => e.occurred).length,
  };
}

describe('artifact export', () => {
  it('writes reproducible sample run, registry and causal chains', () => {
    const runs = (['A', 'B', 'C'] as PathChoice[]).map(runChoice);

    const demo = new Simulator(SEED);
    demo.init();
    for (let i = 0; i < 180; i += 1) demo.step(1 / 60);

    const registryEntries = demo.registry.list();
    const events = demo.state.causality.events.map((e) => ({
      id: e.id,
      type: e.type,
      timestamp: Number(e.timestamp.toFixed(4)),
      source: e.source,
      parents: e.parents,
      effects: e.effects,
      magnitude: e.magnitude,
      probability: e.probability,
      delay: e.delay,
      depth: e.depth,
      occurred: e.occurred,
      scheduledAt: e.scheduledAt,
      feedbackRound: e.feedbackRound,
      stateChanges: e.stateChanges,
    }));

    const chains = events
      .filter((e) => e.occurred)
      .map((e) => ({
        event: e.id,
        type: e.type,
        source: e.source,
        causes: e.parents,
        consequences: e.effects,
        magnitude: e.magnitude,
        probability: e.probability,
        delay: e.delay,
        depth: e.depth,
        feedbackRound: e.feedbackRound,
        stateChanges: e.stateChanges,
      }));

    const sampleRun = {
      project: 'CCIE Century Cinema OS V2.0',
      seed: SEED,
      reproducibility:
        'Same seed + same ordered decision sequence rebuilds the same simulated history; RNG state and clock are persisted in snapshots.',
      config: demo.config,
      runs,
      summary: {
        totalEvents: events.length,
        occurredEvents: events.filter((e) => e.occurred).length,
        endingsDistinct: new Set(runs.map((r) => r.ending.id)).size,
      },
    };

    writeFileSync(join(out, 'experiment_data', 'sample-run.json'), JSON.stringify(sampleRun, null, 2));
    writeFileSync(join(out, 'experiment_data', 'config-default.json'), JSON.stringify(demo.config, null, 2));
    writeFileSync(
      join(out, 'algorithm_registry', 'registry.json'),
      JSON.stringify({ version: '2.0.0', entries: registryEntries, combinations: EXPERIMENT_COMBINATIONS }, null, 2),
    );
    writeFileSync(
      join(out, 'causal_examples', 'causal-chains.json'),
      JSON.stringify({ seed: SEED, eventCount: events.length, chains }, null, 2),
    );

    expect(registryEntries.length).toBeGreaterThan(0);
    expect(runs.length).toBe(3);
    expect(sampleRun.summary.endingsDistinct).toBeGreaterThanOrEqual(1);
  });
});
