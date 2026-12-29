import { describe, it, expect } from 'vitest';
import { SeededRandom } from '../../src/core/SeededRandom';

describe('SeededRandom reproducibility', () => {
  it('same seed produces an identical sequence', () => {
    const a = new SeededRandom('nebula-7');
    const b = new SeededRandom('nebula-7');
    const seqA = Array.from({ length: 24 }, () => a.next());
    const seqB = Array.from({ length: 24 }, () => b.next());
    expect(seqA).toEqual(seqB);
  });

  it('restoring state continues the exact same sequence', () => {
    const a = new SeededRandom('nebula-7');
    const b = new SeededRandom('nebula-7');
    const snap = a.getState();
    const nextA = a.next();
    b.setState(snap);
    expect(b.next()).toBe(nextA);

    // Advance both several draws after restore and compare.
    const tailA = Array.from({ length: 10 }, () => a.next());
    const tailB = Array.from({ length: 10 }, () => b.next());
    expect(tailA).toEqual(tailB);
  });

  it('different seeds diverge', () => {
    const a = new SeededRandom('seed-one');
    const b = new SeededRandom('seed-two');
    const seqA = Array.from({ length: 12 }, () => a.next());
    const seqB = Array.from({ length: 12 }, () => b.next());
    expect(seqA).not.toEqual(seqB);
  });
});
