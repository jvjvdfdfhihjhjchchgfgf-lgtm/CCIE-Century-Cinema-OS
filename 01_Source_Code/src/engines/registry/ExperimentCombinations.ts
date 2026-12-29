/**
 * Experiment combinations A–E (ablation bundles). Each combination lists the
 * engine ids it activates, its observable output, tunable parameters and the
 * test case that exercises it. Disabling a bundled engine changes the measured
 * metric versus the enabled baseline.
 */

export interface ExperimentCombination {
  id: 'A' | 'B' | 'C' | 'D' | 'E';
  name: string;
  engineIds: string[];
  description: string;
  observableOutput: string;
  tunableParams: string[];
  testCase: string;
}

export const EXPERIMENT_COMBINATIONS: ExperimentCombination[] = [
  {
    id: 'A',
    name: 'FBM + domain warping + energy field + cinematic lighting',
    engineIds: ['energy', 'director', 'arbitration'],
    description: 'Energy field feeding director lighting/shot scoring under arbitration consistency.',
    observableOutput: 'totalReserve balance shifts preferred shot class and stability clamping holds.',
    tunableParams: ['energyDecay', 'gravity', 'spatialStability'],
    testCase: 'registry-toggle-life-metric',
  },
  {
    id: 'B',
    name: 'Causal graph + event propagation + temporal delay + narrative',
    engineIds: ['causality', 'narrative', 'temporal'],
    description: 'Directed causal graph with delayed propagation driving act progression.',
    observableOutput: 'occurred causal events advance narrative key events; depth cap respected.',
    tunableParams: ['maxPropagationDepth', 'causalPropagationSpeed', 'maxFeedbackRounds'],
    testCase: 'causal-propagation',
  },
  {
    id: 'C',
    name: 'Reaction diffusion + boids + energy consumption + evolutionary selection',
    engineIds: ['life', 'energy', 'character'],
    description: 'Boid flocks and mutation-based selection consuming the shared energy field.',
    observableOutput: 'life count and network size respond to reserve level and mutation rate.',
    tunableParams: ['lifeMutationRate', 'lifeEnergyNeed', 'cooperationBias'],
    testCase: 'registry-toggle-life-metric',
  },
  {
    id: 'D',
    name: 'Emotion vector + shot scoring + camera spline + audio modulation',
    engineIds: ['emotion', 'director', 'character'],
    description: 'Eight-dim emotion drives director shot choice; character state feeds audio-relevant tension.',
    observableOutput: 'emotion targets move with inertia; preferred shot class tracks emotional fit.',
    tunableParams: ['interventionAbility'],
    testCase: 'emotion-inertia-no-jump',
  },
  {
    id: 'E',
    name: 'World memory + snapshot + decision branching + counterfactual simulation',
    engineIds: ['arbitration', 'causality', 'narrative'],
    description: 'Snapshot/restore preserves RNG and clock; branched timelines compare on real metrics.',
    observableOutput: 'restored snapshot reproduces next steps; timeline deltas use simulated values.',
    tunableParams: ['graphDensity', 'causalPropagationSpeed'],
    testCase: 'snapshot-restore-roundtrip',
  },
];
