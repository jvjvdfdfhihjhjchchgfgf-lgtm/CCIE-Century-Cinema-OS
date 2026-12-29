import { Simulator } from '../src/core/Simulator';
import type { WorldConfig } from '../src/core/WorldState';

export function makeSim(seed = 'ccie-test-seed', overrides: Partial<WorldConfig> = {}): Simulator {
  const sim = new Simulator(seed, { minActDuration: 0, actTimeout: 30, ...overrides });
  sim.init();
  return sim;
}

export const FIXED_DT = 1 / 60;
