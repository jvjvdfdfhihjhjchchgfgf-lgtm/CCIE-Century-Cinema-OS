/**
 * ReplayEngine — timeline comparison between the original and a branched
 * timeline. Comparison uses actual simulated metrics (energy change, life
 * count, network size, graph structure, character state, spatial stability);
 * the ending name alone is never the comparison.
 */

import type { WorldState } from '../../core/WorldState';

export interface ReplayComparison {
  energyDelta: number;
  lifeCountDelta: number;
  networkDelta: number;
  graphEventDelta: number;
  stabilityDelta: number;
  characterDelta: Record<string, number>;
  endingA: string | null;
  endingB: string | null;
}

export function compareTimelines(a: WorldState, b: WorldState, endingA: string | null, endingB: string | null): ReplayComparison {
  return {
    energyDelta: b.energy.totalReserve - a.energy.totalReserve,
    lifeCountDelta: b.life.count - a.life.count,
    networkDelta: b.life.networkSize - a.life.networkSize,
    graphEventDelta: b.causality.events.length - a.causality.events.length,
    stabilityDelta: b.space.stability - a.space.stability,
    characterDelta: {
      curiosity: b.character.curiosity - a.character.curiosity,
      fear: b.character.fear - a.character.fear,
      attachment: b.character.attachment - a.character.attachment,
      resolve: b.character.resolve - a.character.resolve,
      grief: b.character.grief - a.character.grief,
      acceptance: b.character.acceptance - a.character.acceptance,
    },
    endingA,
    endingB,
  };
}
