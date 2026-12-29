/**
 * Hud — dark translucent cinema interface.
 *
 * Top bar: project name, current act, time state. Left: world state and core
 * parameters. Right: causal event stream and character state. Bottom: timeline
 * and playback controls; laboratory mode exposes parameter sliders and the
 * Act-5 path choices. Panels stay clear of the cinematic subject.
 */

import type { Simulator } from '../core/Simulator';
import { bindLabSliders, DEFAULT_SLIDERS, type LabSliders, type PathChoice } from '../engines/interaction/InteractionController';
import { ACTS } from '../engines/narrative/NarrativeEngine';

export interface HudHandlers {
  onPlay: () => void;
  onPause: () => void;
  onReset: () => void;
  onSave: () => void;
  onLoad: () => void;
  onChoice: (choice: PathChoice) => void;
  onMode: (mode: 'cinema' | 'laboratory') => void;
  onSlider: (field: keyof LabSliders, value: number) => void;
  onExport: () => void;
  onToggleMute: () => void;
}

function el(tag: string, className: string, text = ''): HTMLElement {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

const SLIDER_FIELDS: Array<{ key: keyof LabSliders; label: string; min: number; max: number; step: number }> = [
  { key: 'gravity', label: '引力强度 Gravity', min: 0, max: 3, step: 0.05 },
  { key: 'initialEnergyDensity', label: '初始能量 Initial Energy', min: 0.1, max: 3, step: 0.05 },
  { key: 'entropyGrowth', label: '熵增长 Entropy', min: 0, max: 1, step: 0.01 },
  { key: 'timeFlow', label: '时间流速 Time Flow', min: 0.1, max: 3, step: 0.05 },
  { key: 'lifeMutationRate', label: '生命突变 Mutation', min: 0, max: 1, step: 0.01 },
  { key: 'causalPropagationSpeed', label: '因果传播 Causal Speed', min: 0.1, max: 3, step: 0.05 },
  { key: 'graphDensity', label: '图谱密度 Graph Density', min: 0, max: 1, step: 0.01 },
  { key: 'spatialStability', label: '空间稳定 Stability', min: 0, max: 1, step: 0.01 },
  { key: 'interventionAbility', label: '干预能力 Intervention', min: 0, max: 1, step: 0.01 },
];

export class Hud {
  private root: HTMLElement;
  private sim: Simulator;
  private handlers: HudHandlers;
  private actLabel!: HTMLElement;
  private timeLabel!: HTMLElement;
  private statePanel!: HTMLElement;
  private eventPanel!: HTMLElement;
  private characterPanel!: HTMLElement;
  private labPanel!: HTMLElement;
  private choicePanel!: HTMLElement;
  private modeButton!: HTMLButtonElement;
  private muteButton!: HTMLButtonElement;

  constructor(container: HTMLElement, sim: Simulator, handlers: HudHandlers) {
    this.sim = sim;
    this.handlers = handlers;
    this.root = el('div', 'ccie-hud');
    this.injectStyles();
    container.appendChild(this.root);
    this.build();
  }

  private injectStyles(): void {
    const style = document.createElement('style');
    style.textContent = `
      .ccie-hud { position:absolute; inset:0; pointer-events:none; font-family:ui-monospace,Menlo,monospace; color:#e8e4d6; }
      .ccie-hud .panel { pointer-events:auto; background:rgba(8,10,16,.72); border:1px solid rgba(200,190,150,.18); border-radius:10px; padding:10px 12px; backdrop-filter:blur(6px); }
      .ccie-top { position:absolute; top:10px; left:12px; right:12px; display:flex; justify-content:space-between; gap:12px; }
      .ccie-left { position:absolute; left:12px; top:72px; width:230px; }
      .ccie-right { position:absolute; right:12px; top:72px; width:250px; }
      .ccie-bottom { position:absolute; left:12px; right:12px; bottom:10px; display:flex; gap:10px; align-items:center; flex-wrap:wrap; }
      .ccie-hud button { pointer-events:auto; background:rgba(30,34,44,.8); color:#e8e4d6; border:1px solid rgba(200,190,150,.25); border-radius:8px; padding:6px 10px; font-family:inherit; cursor:pointer; }
      .ccie-hud button:hover { background:rgba(52,58,72,.9); }
      .ccie-hud label { display:block; font-size:11px; margin:6px 0 2px; opacity:.85; }
      .ccie-hud input[type=range] { width:100%; }
      .ccie-row { display:flex; justify-content:space-between; font-size:12px; margin:3px 0; }
      .ccie-stream { max-height:120px; overflow:hidden; font-size:11px; line-height:1.5; }
      .hidden { display:none !important; }
      @media (max-width: 760px) {
        .ccie-top { flex-direction: column; align-items: stretch; gap: 6px; }
        .ccie-left { left: 6px; width: 45%; top: 96px; }
        .ccie-right { right: 6px; width: 45%; top: 96px; }
        .ccie-char { top: 252px !important; }
        .ccie-hud .panel { padding: 7px 8px; }
        .ccie-row { font-size: 10px; }
        .ccie-stream { font-size: 10px; }
        .ccie-bottom { gap: 6px; }
        .ccie-hud button { padding: 5px 8px; font-size: 10px; }
      }
    `;
    this.root.appendChild(style);
  }

  private build(): void {
    const top = el('div', 'ccie-top');
    const title = el('div', 'panel', 'CCIE · 万物归零之前：因果电影实验室 V2.0');
    this.actLabel = el('div', 'panel');
    this.timeLabel = el('div', 'panel');
    top.append(title, this.actLabel, this.timeLabel);
    this.root.appendChild(top);

    this.statePanel = el('div', 'panel ccie-left');
    this.root.appendChild(this.statePanel);

    this.eventPanel = el('div', 'panel ccie-right');
    this.characterPanel = el('div', 'panel ccie-right ccie-char', '');
    this.eventPanel.style.top = '72px';
    this.characterPanel.style.top = '240px';
    this.root.appendChild(this.eventPanel);
    this.root.appendChild(this.characterPanel);

    const bottom = el('div', 'panel ccie-bottom');
    const play = el('button', '', '播放 Play');
    const pause = el('button', '', '暂停 Pause');
    const reset = el('button', '', '重置 Reset');
    const save = el('button', '', '存档 Save');
    const load = el('button', '', '读档 Load');
    const exportBtn = el('button', '', '导出 Export');
    this.muteButton = el('button', '', '静音 Mute') as HTMLButtonElement;
    this.modeButton = el('button', '', '实验室 Laboratory') as HTMLButtonElement;
    play.onclick = () => this.handlers.onPlay();
    pause.onclick = () => this.handlers.onPause();
    reset.onclick = () => this.handlers.onReset();
    save.onclick = () => this.handlers.onSave();
    load.onclick = () => this.handlers.onLoad();
    exportBtn.onclick = () => this.handlers.onExport();
    this.muteButton.onclick = () => this.handlers.onToggleMute();
    this.modeButton.onclick = () => {
      const next = this.sim.state.audience.mode === 'cinema' ? 'laboratory' : 'cinema';
      this.handlers.onMode(next);
    };
    bottom.append(play, pause, reset, save, load, exportBtn, this.muteButton, this.modeButton);

    this.choicePanel = el('div', 'panel hidden');
    const choiceTitle = el('div', '', '最后的选择 The Final Choice');
    const btnA = el('button', '', 'A · 保存宇宙');
    const btnB = el('button', '', 'B · 释放能量');
    const btnC = el('button', '', 'C · 重织因果');
    btnA.onclick = () => this.handlers.onChoice('A');
    btnB.onclick = () => this.handlers.onChoice('B');
    btnC.onclick = () => this.handlers.onChoice('C');
    this.choicePanel.append(choiceTitle, btnA, btnB, btnC);
    bottom.appendChild(this.choicePanel);

    this.labPanel = el('div', 'panel hidden');
    this.labPanel.style.width = '300px';
    const slidersTitle = el('div', '', '实验参数 Laboratory Parameters');
    this.labPanel.appendChild(slidersTitle);
    const defaults = DEFAULT_SLIDERS;
    for (const field of SLIDER_FIELDS) {
      const label = el('label', '', field.label);
      const input = document.createElement('input');
      input.type = 'range';
      input.min = String(field.min);
      input.max = String(field.max);
      input.step = String(field.step);
      input.value = String(defaults[field.key]);
      input.oninput = () => this.handlers.onSlider(field.key, Number(input.value));
      this.labPanel.append(label, input);
    }
    bottom.appendChild(this.labPanel);
    this.root.appendChild(bottom);

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        this.handlers.onPause();
      } else if (e.key === 'a' || e.key === 'A') this.handlers.onChoice('A');
      else if (e.key === 'b' || e.key === 'B') this.handlers.onChoice('B');
      else if (e.key === 'c' || e.key === 'C') this.handlers.onChoice('C');
    });
  }

  refresh(): void {
    const { state } = this.sim;
    const act = ACTS[state.narrative.actIndex];
    this.actLabel.textContent = `Act ${state.narrative.actIndex + 1} · ${act.zh} ${act.en}`;
    this.timeLabel.textContent = `sim ${this.sim.clock.simTime.toFixed(2)}s · scale ${this.sim.clock.scale.toFixed(2)} · ${state.meta.ended ? 'ENDING' : 'RUNNING'}`;

    const m = this.sim.metrics();
    this.statePanel.innerHTML = '';
    this.statePanel.appendChild(el('div', '', '世界状态 World State'));
    const rows: Array<[string, number]> = [
      ['能量储备 Reserve', m.totalReserve],
      ['生命数量 Life', m.lifeCount],
      ['因果线程 Threads', m.activeThreads],
      ['稳定度 Stability', m.stability],
      ['扰动 Disturbance', m.disturbance],
      ['网络规模 Network', m.networkSize],
    ];
    for (const [label, value] of rows) {
      const row = el('div', 'ccie-row');
      row.appendChild(el('span', '', label));
      row.appendChild(el('span', '', value.toFixed(2)));
      this.statePanel.appendChild(row);
    }

    const events = state.causality.events.slice(-5);
    this.eventPanel.innerHTML = '';
    this.eventPanel.appendChild(el('div', '', '因果事件 Causal Stream'));
    const stream = el('div', 'ccie-stream');
    for (const ev of events) {
      stream.appendChild(el('div', '', `${ev.id} ${ev.type} ${ev.occurred ? '✓' : '…'}`));
    }
    this.eventPanel.appendChild(stream);

    this.characterPanel.innerHTML = '';
    this.characterPanel.appendChild(el('div', '', '织因者 Weaver'));
    const c = state.character;
    const chars: Array<[string, number]> = [
      ['好奇 Curiosity', c.curiosity],
      ['恐惧 Fear', c.fear],
      ['依恋 Attachment', c.attachment],
      ['决心 Resolve', c.resolve],
      ['悲伤 Grief', c.grief],
      ['接纳 Acceptance', c.acceptance],
    ];
    for (const [label, value] of chars) {
      const row = el('div', 'ccie-row');
      row.appendChild(el('span', '', label));
      row.appendChild(el('span', '', `${(value * 100).toFixed(0)}%`));
      this.characterPanel.appendChild(row);
    }

    if (state.narrative.actId === 'act-5') this.choicePanel.classList.remove('hidden');
  }

  setLabVisible(visible: boolean): void {
    this.labPanel.classList.toggle('hidden', !visible);
    this.modeButton.textContent = visible ? '影院 Cinema' : '实验室 Laboratory';
  }

  setMuteLabel(muted: boolean): void {
    this.muteButton.textContent = muted ? '取消静音 Unmute' : '静音 Mute';
  }

  applySliderConfig(sliders: LabSliders): void {
    bindLabSliders(this.sim.config, sliders);
  }
}
