/**
 * AlgorithmRegistry — registry + ablation layer for simulation engines.
 *
 * Every engine declares an entry with inputs, outputs, dependencies, tunable
 * parameters, constraints, update rate and performance cost. Disabling an entry
 * flips `enabled`; engines consult `isEnabled` before mutating their section of
 * the world, so a toggle produces an observable change in the simulated metric
 * (life count, energy balance, thread count, emotion response, etc.).
 */

export interface AlgorithmEntry {
  id: string;
  name: string;
  version: string;
  category: string;
  description: string;
  inputs: string[];
  outputs: string[];
  dependencies: string[];
  conflicts: string[];
  parameters: Record<string, number>;
  constraints: string[];
  updateRate: number;
  performanceCost: number;
  enabled: boolean;
  testCases: string[];
}

export interface RegistryCheckResult {
  ok: boolean;
  missingDependencies: string[];
  conflicts: string[];
  orderIssues: string[];
}

export class AlgorithmRegistry {
  private entries = new Map<string, AlgorithmEntry>();

  register(entry: AlgorithmEntry): void {
    this.entries.set(entry.id, { ...entry });
  }

  get(id: string): AlgorithmEntry | null {
    const e = this.entries.get(id);
    return e ? { ...e } : null;
  }

  list(): AlgorithmEntry[] {
    return [...this.entries.values()].map((e) => ({ ...e }));
  }

  isEnabled(id: string): boolean {
    return this.entries.get(id)?.enabled ?? false;
  }

  enable(id: string): void {
    const e = this.entries.get(id);
    if (e) e.enabled = true;
  }

  disable(id: string): void {
    const e = this.entries.get(id);
    if (e) e.enabled = false;
  }

  updateParams(id: string, patch: Record<string, number>): void {
    const e = this.entries.get(id);
    if (!e) return;
    e.parameters = { ...e.parameters, ...patch };
  }

  getParams(id: string): Record<string, number> {
    return { ...(this.entries.get(id)?.parameters ?? {}) };
  }

  /** Dependency + conflict + ordering validation against a pipeline order. */
  check(orderedIds: string[]): RegistryCheckResult {
    const missingDependencies: string[] = [];
    const conflicts: string[] = [];
    const orderIssues: string[] = [];
    const index = new Map<string, number>();
    orderedIds.forEach((id, i) => index.set(id, i));

    for (const entry of this.entries.values()) {
      if (!entry.enabled) continue;
      for (const dep of entry.dependencies) {
        const depEntry = this.entries.get(dep);
        if (!depEntry || !depEntry.enabled) {
          missingDependencies.push(`${entry.id} -> ${dep}`);
        } else if (index.has(dep) && index.has(entry.id) && index.get(dep)! > index.get(entry.id)!) {
          orderIssues.push(`${dep} must run before ${entry.id}`);
        }
      }
      for (const other of entry.conflicts) {
        const otherEntry = this.entries.get(other);
        if (otherEntry?.enabled) conflicts.push(`${entry.id} conflicts with ${other}`);
      }
    }

    return {
      ok: missingDependencies.length === 0 && conflicts.length === 0 && orderIssues.length === 0,
      missingDependencies,
      conflicts,
      orderIssues,
    };
  }

  performanceStats(): { id: string; cost: number; enabled: boolean }[] {
    return [...this.entries.values()].map((e) => ({
      id: e.id,
      cost: e.performanceCost,
      enabled: e.enabled,
    }));
  }

  describe(id: string): string {
    return this.entries.get(id)?.description ?? `unknown algorithm: ${id}`;
  }

  clear(): void {
    this.entries.clear();
  }
}
