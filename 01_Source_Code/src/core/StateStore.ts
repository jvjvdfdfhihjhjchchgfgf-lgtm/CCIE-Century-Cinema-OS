/**
 * StateStore — snapshot / restore for the full world.
 *
 * A snapshot bundles the deep-cloned WorldState, RNG state, clock snapshot,
 * active configuration version and the key event log. Plain JSON cloning is
 * used so snapshots are safe under Vitest node env (no structuredClone edge
 * cases with class instances); the RNG and clock are restored from plain data.
 */

import type { WorldState, WorldConfig } from './WorldState';
import type { RngSnapshot } from './SeededRandom';
import type { ClockSnapshot } from './SimulationClock';

export interface WorldSnapshot {
  state: WorldState;
  rng: RngSnapshot;
  clock: ClockSnapshot;
  config: WorldConfig;
  eventLog: string[];
  savedAt: number;
}

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export class StateStore {
  private snapshots = new Map<string, WorldSnapshot>();

  save(
    key: string,
    state: WorldState,
    rng: RngSnapshot,
    clock: ClockSnapshot,
    config: WorldConfig,
    eventLog: string[],
  ): WorldSnapshot {
    const snapshot: WorldSnapshot = {
      state: deepClone(state),
      rng: deepClone(rng),
      clock: deepClone(clock),
      config: deepClone(config),
      eventLog: deepClone(eventLog),
      savedAt: Date.now(),
    };
    this.snapshots.set(key, snapshot);
    return snapshot;
  }

  load(key: string): WorldSnapshot | null {
    const snap = this.snapshots.get(key);
    return snap ? deepClone(snap) : null;
  }

  has(key: string): boolean {
    return this.snapshots.has(key);
  }

  delete(key: string): void {
    this.snapshots.delete(key);
  }

  keys(): string[] {
    return [...this.snapshots.keys()];
  }

  clear(): void {
    this.snapshots.clear();
  }
}
