/**
 * EndingEngine — derives the ending from accumulated state, history and the
 * causal graph (not the last button alone). At least three verifiable endings
 * are produced; the record traces reasons back to occurred causal events.
 */

import type { WorldState } from '../../core/WorldState';
import { metricSnapshot } from '../memory/MemoryEngine';
import { clamp } from '../math';

export interface EndingRecord {
  id: string;
  name: string;
  reason: string[];
  causalEventIds: string[];
  metrics: Record<string, number>;
}

interface EndingCandidate {
  id: string;
  name: string;
  score: number;
}

const LIFE_CAP = 36;

export function evaluateEnding(state: WorldState, decision: string | null): EndingRecord {
  const lifeRatio = clamp(state.life.count / LIFE_CAP, 0, 1);
  const reserveRatio = clamp(state.energy.totalReserve / Math.max(1, state.energy.nodes.length * 1.5), 0, 1);
  const occurred = state.causality.events.filter((e) => e.occurred);

  const scores: EndingCandidate[] = [
    {
      id: 'continuation',
      name: '文明延续 · Civilization Continuation',
      score: lifeRatio * 0.4 + state.space.stability * 0.3 + state.emotion.hope * 0.2 + state.character.resolve * 0.1,
    },
    {
      id: 'rebirth',
      name: '宇宙重生 · Cosmic Rebirth',
      score: state.space.disturbance * 0.25 + state.character.acceptance * 0.3 + reserveRatio * 0.2 + state.emotion.wonder * 0.25,
    },
    {
      id: 'silence',
      name: '永恒静默 · Eternal Silence',
      score: (1 - lifeRatio) * 0.35 + (1 - reserveRatio) * 0.3 + (1 - clamp(state.causality.activeThreads / 16, 0, 1)) * 0.35,
    },
    {
      id: 'loop',
      name: '因果闭环 · Causal Loop',
      score: repeatedTypeRatio(state) * 0.5 + state.character.acceptance * 0.25 + state.space.disturbance * 0.25,
    },
    {
      id: 'migration',
      name: '意识迁移 · Consciousness Migration',
      score: state.character.attachment * 0.3 + state.character.acceptance * 0.3 + state.information.density * 0.4,
    },
    {
      id: 'freeze',
      name: '时间冻结 · Time Freeze',
      score: (1 - clamp(state.causality.activeThreads / 16, 0, 1)) * 0.4 + state.emotion.acceptance * 0.3 + state.character.centerLag * 0.3,
    },
    {
      id: 'symbiosis',
      name: '共生共存 · Symbiosis',
      score: state.life.cooperation * 0.4 + clamp(state.life.networkSize / 120, 0, 1) * 0.35 + lifeRatio * 0.25,
    },
    {
      id: 'unfinished',
      name: '未完成的宇宙 · Unfinished Universe',
      score: clamp((6 - state.narrative.completedKeyEvents.length) / 6, 0, 1) * 0.6 + (1 - state.space.stability) * 0.4,
    },
  ];

  // Act-5 choice shifts ending weights; the simulation continues after choice.
  if (decision === 'A') {
    scores[0].score += 0.3;
    scores[6].score += 0.1;
  } else if (decision === 'B') {
    scores[1].score += 0.25;
    scores[2].score += 0.15;
  } else if (decision === 'C') {
    scores[3].score += 0.25;
    scores[4].score += 0.2;
  }

  scores.sort((a, b) => b.score - a.score);
  const winner = scores[0];

  const reasons: string[] = [];
  if (occurred.length > 0) {
    for (const ev of occurred.slice(-4)) {
      reasons.push(`因果事件 ${ev.id}（${ev.type}，深度 ${ev.depth}）参与了结局走向`);
    }
  } else {
    reasons.push('无已发生因果事件；结局由初始世界状态与参数推导');
  }
  reasons.push(`抉择 ${decision ?? '无'} 调整了结局权重；生命 ${state.life.count}，能量储备 ${state.energy.totalReserve.toFixed(2)}，空间稳定度 ${state.space.stability.toFixed(2)}`);

  return {
    id: winner.id,
    name: winner.name,
    reason: reasons,
    causalEventIds: occurred.map((e) => e.id),
    metrics: metricSnapshot(state),
  };
}

function repeatedTypeRatio(state: WorldState): number {
  const counts = new Map<string, number>();
  for (const ev of state.causality.events) {
    if (!ev.occurred) continue;
    counts.set(ev.type, (counts.get(ev.type) ?? 0) + 1);
  }
  let repeated = 0;
  for (const n of counts.values()) if (n > 1) repeated += n;
  const total = state.causality.events.filter((e) => e.occurred).length || 1;
  return clamp(repeated / total, 0, 1);
}
