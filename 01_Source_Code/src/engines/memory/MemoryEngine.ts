/**
 * MemoryEngine — records initial state, key snapshots, event log, user
 * decisions, RNG state, sim time and config version. The Simulator owns the
 * StateStore; this module produces human-readable records and metric summaries
 * used by snapshots, replay comparison and the ending report.
 */

import type { WorldState } from '../../core/WorldState';

export function summarizeState(state: WorldState): string {
  return [
    `step=${state.meta.step}`,
    `act=${state.narrative.actId}`,
    `energy=${state.energy.totalReserve.toFixed(3)}`,
    `life=${state.life.count}`,
    `threads=${state.causality.activeThreads}`,
    `stability=${state.space.stability.toFixed(3)}`,
    `decisions=${state.audience.decisionHistory.length}`,
  ].join(' | ');
}

export function metricSnapshot(state: WorldState): Record<string, number> {
  return {
    totalReserve: state.energy.totalReserve,
    energyBalance: state.energy.balance,
    lifeCount: state.life.count,
    networkSize: state.life.networkSize,
    graphEvents: state.causality.events.length,
    activeThreads: state.causality.activeThreads,
    stability: state.space.stability,
    disturbance: state.space.disturbance,
    curiosity: state.character.curiosity,
    fear: state.character.fear,
    attachment: state.character.attachment,
    resolve: state.character.resolve,
    grief: state.character.grief,
    acceptance: state.character.acceptance,
    hope: state.emotion.hope,
    tension: state.emotion.tension,
  };
}
