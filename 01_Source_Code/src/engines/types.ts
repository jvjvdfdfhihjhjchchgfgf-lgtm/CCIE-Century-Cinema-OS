/**
 * Shared engine contract. Engines receive an immutable-context bundle and mutate
 * only the WorldState; cross-engine communication happens through EventBus.
 */

import type { WorldState, WorldConfig } from '../core/WorldState';
import type { SeededRandom } from '../core/SeededRandom';
import type { SimulationClock } from '../core/SimulationClock';
import type { EventBus } from '../core/EventBus';
import type { AlgorithmRegistry } from './registry/AlgorithmRegistry';

export interface EngineContext {
  state: WorldState;
  rng: SeededRandom;
  clock: SimulationClock;
  bus: EventBus;
  config: WorldConfig;
  registry: AlgorithmRegistry;
}

export interface SimulationEngine {
  id: string;
  update(ctx: EngineContext, dt: number): void;
}
