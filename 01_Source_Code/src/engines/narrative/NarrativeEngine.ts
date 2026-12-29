/**
 * NarrativeEngine — six-act structure with entry/exit conditions, world rules,
 * core events, character goals, emotion curves and shot/audio/visual strategy.
 *
 * Acts advance on (minimum narrative duration + world state + completion of key
 * events), not elapsed seconds alone; a timeout fallback keeps the film moving.
 */

import type { EngineContext, SimulationEngine } from '../types';
import type { EmotionVector, CausalEvent } from '../../core/WorldState';
import type { PaletteId } from '../../config/defaults';
import { clamp } from '../math';

export interface ActDefinition {
  id: string;
  zh: string;
  en: string;
  palette: PaletteId;
  keyEvent: string;
  goal: string;
  preferredShots: string[];
  audioStrategy: string;
  visualStrategy: string;
  emotionTarget: Partial<EmotionVector>;
}

export const ACTS: ActDefinition[] = [
  {
    id: 'act-1',
    zh: '无之前',
    en: 'Before Nothing',
    palette: 'A',
    keyEvent: 'first-light',
    goal: '在绝对黑暗中等待第一道因果火花',
    preferredShots: ['extreme-wide', 'cosmic-transition', 'reveal'],
    audioStrategy: 'drone base, near-silence, single low harmonic',
    visualStrategy: 'first light in absolute darkness, sparse matter silhouettes',
    emotionTarget: { curiosity: 0.3, wonder: 0.4, tension: 0.2 },
  },
  {
    id: 'act-2',
    zh: '第一道因果',
    en: 'The First Cause',
    palette: 'B',
    keyEvent: 'first-cause',
    goal: '观察因果丝线在宇宙间延展并连接织因者',
    preferredShots: ['wide', 'tracking', 'orbit', 'fly-through'],
    audioStrategy: 'ambient universe layer enters, sparse motif pulses',
    visualStrategy: 'causal threads spanning cosmos and the Weaver',
    emotionTarget: { curiosity: 0.6, wonder: 0.5, hope: 0.3 },
  },
  {
    id: 'act-3',
    zh: '生命的回声',
    en: 'Echoes of Life',
    palette: 'C',
    keyEvent: 'life-emerged',
    goal: '见证生命网络成形并与能量场相互反馈',
    preferredShots: ['medium', 'orbit', 'tracking', 'close-up'],
    audioStrategy: 'soft ascending figure, character theme reprise',
    visualStrategy: 'luminous ecosystem formed by the life network',
    emotionTarget: { hope: 0.6, wonder: 0.4, acceptance: 0.2 },
  },
  {
    id: 'act-4',
    zh: '因果崩塌',
    en: 'Collapse of Causality',
    palette: 'D',
    keyEvent: 'collapse-triggered',
    goal: '承受因果结构断裂与恒星过载的连锁震荡',
    preferredShots: ['low-angle', 'high-angle', 'vertigo', 'dolly-in'],
    audioStrategy: 'crisis pulse, spatialized fragmented sound, tension layer',
    visualStrategy: 'broken causal structure and collapsing star',
    emotionTarget: { fear: 0.6, tension: 0.7, grief: 0.3 },
  },
  {
    id: 'act-5',
    zh: '最后的选择',
    en: 'The Final Choice',
    palette: 'E',
    keyEvent: 'choice-made',
    goal: '在宇宙核心前面对三条命运路径并作出抉择',
    preferredShots: ['close-up', 'medium', 'crane', 'overhead'],
    audioStrategy: 'theme thins to solo line, decision pause, held breath',
    visualStrategy: 'three fate paths before the cosmic core',
    emotionTarget: { resolve: 0.7, acceptance: 0.4, fear: 0.3 },
  },
  {
    id: 'act-6',
    zh: '万物归零之前',
    en: 'Before Everything Returns to Zero',
    palette: 'F',
    keyEvent: 'threshold-instant',
    goal: '站在消解与重生之间的阈值瞬间',
    preferredShots: ['extreme-wide', 'reveal', 'cosmic-transition', 'time-freeze'],
    audioStrategy: 'layers fade to a minimal timbre, final harmonic resolution',
    visualStrategy: 'threshold instant between dissolution and rebirth',
    emotionTarget: { acceptance: 0.8, grief: 0.3, resolve: 0.5 },
  },
];

export function currentAct(ctx: EngineContext): ActDefinition {
  return ACTS[clamp(ctx.state.narrative.actIndex, 0, ACTS.length - 1)];
}

export class NarrativeEngine implements SimulationEngine {
  id = 'narrative';

  update(ctx: EngineContext, dt: number): void {
    const { state, config, bus } = ctx;
    if (!ctx.registry.isEnabled('narrative')) return;
    if (state.meta.ended) return;

    state.narrative.actElapsed += dt;
    const act = ACTS[state.narrative.actIndex];

    // Key-event completion markers set by other engines / interaction.
    this.refreshKeyEvents(ctx);

    const minDuration = config.minActDuration;
    const completed = state.narrative.completedKeyEvents.includes(act.keyEvent);
    const timeout = state.narrative.actElapsed >= config.actTimeout;
    const ready = state.narrative.actElapsed >= minDuration;

    if ((ready && completed) || timeout) {
      state.narrative.completedKeyEvents.push(act.keyEvent);
      const nextIndex = Math.min(state.narrative.actIndex + 1, ACTS.length - 1);
      state.narrative.actIndex = nextIndex;
      state.narrative.actId = ACTS[nextIndex].id;
      state.narrative.actElapsed = 0;
      state.narrative.stage = 'entering';
      bus.emit('narrative:act-change', { from: act.id, to: ACTS[nextIndex].id, index: nextIndex });
    }
  }

  private refreshKeyEvents(ctx: EngineContext): void {
    const { state } = ctx;
    const mark = (id: string) => {
      if (!state.narrative.completedKeyEvents.includes(id)) {
        state.narrative.completedKeyEvents.push(id);
      }
    };
    switch (state.narrative.actId) {
      case 'act-1':
        if (state.energy.totalReserve > 0) mark('first-light');
        break;
      case 'act-2':
        if (state.causality.events.some((e: CausalEvent) => e.occurred)) mark('first-cause');
        break;
      case 'act-3':
        if (state.life.count > 3) mark('life-emerged');
        break;
      case 'act-4':
        if (state.energy.overloadCount >= 2) mark('collapse-triggered');
        break;
      case 'act-5':
        if (state.audience.decision) mark('choice-made');
        break;
      case 'act-6':
        mark('threshold-instant');
        break;
    }
  }
}
