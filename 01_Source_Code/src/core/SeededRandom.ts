/**
 * SeededRandom — reproducible pseudo-random number generator.
 *
 * Seed (string or number) is hashed to a 32-bit state, then advanced with the
 * mulberry32 algorithm. The full state is exposed for snapshot/restore so that
 * a persisted world rebuilds an identical sequence under the same seed and
 * parameter configuration.
 *
 * This module has no DOM / WebGL dependency and runs under Vitest node env.
 */

export interface RngSnapshot {
  state: number;
}

function hashSeed(seed: string | number): number {
  let h = 2166136261 >>> 0;
  const text = typeof seed === 'number' ? String(seed) : seed;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // Mix in a second pass to reduce clustering for short numeric seeds.
  h ^= h >>> 16;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  h = Math.imul(h, 3266489909);
  h ^= h >>> 16;
  return h >>> 0;
}

export class SeededRandom {
  private state: number;

  constructor(seed: string | number) {
    this.state = hashSeed(seed);
    if (this.state === 0) this.state = 0x9e3779b9;
  }

  /** Uniform float in [0, 1). */
  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Uniform integer in [0, max) (max exclusive). */
  int(max: number): number {
    return Math.floor(this.next() * max);
  }

  /** Uniform float in [min, max). */
  range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  /** Signed gaussian-ish value in roughly [-1, 1] from two uniforms. */
  signed(): number {
    return this.next() + this.next() + this.next() - 1.5;
  }

  /** Pick one element from a non-empty array. */
  pick<T>(items: readonly T[]): T {
    if (items.length === 0) throw new Error('SeededRandom.pick: empty array');
    return items[this.int(items.length)];
  }

  /** Bernoulli trial with probability p. */
  chance(p: number): boolean {
    return this.next() < p;
  }

  getState(): RngSnapshot {
    return { state: this.state };
  }

  setState(snapshot: RngSnapshot): void {
    this.state = snapshot.state >>> 0;
    if (this.state === 0) this.state = 0x9e3779b9;
  }

  clone(): SeededRandom {
    const copy = new SeededRandom(1);
    copy.setState(this.getState());
    return copy;
  }
}
