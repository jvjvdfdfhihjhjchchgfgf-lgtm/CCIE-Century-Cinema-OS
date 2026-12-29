/**
 * InteractionController — laboratory-mode parameter binding and audience
 * decision application. Every slider maps onto a real WorldConfig field that an
 * engine consumes; controls without a simulation effect are not exposed.
 */

import type { WorldConfig, WorldState } from '../../core/WorldState';
import { clamp } from '../math';

export interface LabSliders {
  gravity: number;
  initialEnergyDensity: number;
  entropyGrowth: number;
  timeFlow: number;
  lifeMutationRate: number;
  causalPropagationSpeed: number;
  graphDensity: number;
  spatialStability: number;
  interventionAbility: number;
}

export const DEFAULT_SLIDERS: LabSliders = {
  gravity: 1,
  initialEnergyDensity: 1,
  entropyGrowth: 0.15,
  timeFlow: 1,
  lifeMutationRate: 0.12,
  causalPropagationSpeed: 1,
  graphDensity: 0.5,
  spatialStability: 0.9,
  interventionAbility: 0.7,
};

export function bindLabSliders(config: WorldConfig, sliders: LabSliders): void {
  config.gravity = clamp(sliders.gravity, 0, 3);
  config.initialEnergyDensity = clamp(sliders.initialEnergyDensity, 0.1, 3);
  config.entropyGrowth = clamp(sliders.entropyGrowth, 0, 1);
  config.lifeMutationRate = clamp(sliders.lifeMutationRate, 0, 1);
  config.causalPropagationSpeed = clamp(sliders.causalPropagationSpeed, 0.1, 3);
  config.graphDensity = clamp(sliders.graphDensity, 0, 1);
  config.spatialStability = clamp(sliders.spatialStability, 0, 1);
  config.characterInterventionAbility = clamp(sliders.interventionAbility, 0, 1);
}

export type PathChoice = 'A' | 'B' | 'C';

export const PATH_LABELS: Record<PathChoice, string> = {
  A: '保存现有宇宙 · Preserve Existing Universe',
  B: '释放全部可用能量 · Release All Available Energy',
  C: '重织因果网络 · Rewire Causal Network',
};

/** Apply an Act-5 choice to world state; the simulation continues afterwards. */
export function applyChoice(state: WorldState, choice: PathChoice): void {
  const ctx = {
    step: state.meta.step,
    time: state.narrative.actElapsed,
    choice,
    label: PATH_LABELS[choice],
    context: {
      reserve: state.energy.totalReserve,
      life: state.life.count,
      stability: state.space.stability,
    },
  };
  state.audience.decisionHistory.push(ctx);
  state.audience.decision = choice;

  switch (choice) {
    case 'A':
      state.space.stability = clamp(state.space.stability + 0.2, 0, 1);
      state.life.cooperation = clamp(state.life.cooperation + 0.15, 0, 1);
      state.character.resolve = clamp(state.character.resolve + 0.15, 0, 1);
      break;
    case 'B':
      state.space.disturbance = clamp(state.space.disturbance + 0.3, 0, 1);
      state.energy.totalReserve = Math.max(0, state.energy.totalReserve - 0.4);
      state.character.grief = clamp(state.character.grief + 0.2, 0, 1);
      state.character.fear = clamp(state.character.fear + 0.15, 0, 1);
      break;
    case 'C':
      state.causality.activeThreads = Math.min(64, state.causality.activeThreads + 4);
      state.character.attachment = clamp(state.character.attachment + 0.15, 0, 1);
      state.character.perceptionAnomaly = clamp(state.character.perceptionAnomaly + 0.2, 0, 1);
      state.information.density = clamp(state.information.density + 0.15, 0, 1);
      break;
  }
}
