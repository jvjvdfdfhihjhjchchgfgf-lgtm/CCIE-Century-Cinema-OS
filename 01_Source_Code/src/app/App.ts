/**
 * App — bootstrap and frame loop for the Causal Cinema Laboratory.
 *
 * Boot flow: capability detection → quality selection → registry init → world
 * rules load → seed → initial state → event bus → causal network → time system
 * → director → camera → audio (awaits gesture) → start screen. Core simulation
 * lives in the Simulator; this module only owns browser wiring and rendering.
 */

import { Simulator } from '../core/Simulator';
import { CinemaRenderer } from '../rendering/CinemaRenderer';
import { AudioEngine } from '../audio/AudioEngine';
import { Hud } from '../ui/Hud';
import {
  DEFAULT_SLIDERS,
  bindLabSliders,
  type LabSliders,
  type PathChoice,
} from '../engines/interaction/InteractionController';
import { applyQuality, pickQualityLevel } from '../engines/performance/PerformanceEngine';
import { ACTS } from '../engines/narrative/NarrativeEngine';

const FIXED_DT = 1 / 60;

export class App {
  private sim: Simulator;
  private renderer: CinemaRenderer;
  private audio: AudioEngine;
  private hud: Hud;
  private sliders: LabSliders = { ...DEFAULT_SLIDERS };
  private muted = false;
  private raf = 0;
  private last = 0;
  private overlay: HTMLElement | null = null;

  constructor(container: HTMLElement) {
    container.innerHTML = '';
    this.sim = new Simulator('ccie-default-seed');
    this.renderer = new CinemaRenderer(container);
    this.audio = new AudioEngine();
    this.hud = new Hud(container, this.sim, {
      onPlay: () => { this.sim.clock.resume(); this.audio.resume(); },
      onPause: () => { this.sim.clock.pause(); this.audio.pause(); },
      onReset: () => this.handleReset(),
      onSave: () => this.sim.saveSnapshot('manual'),
      onLoad: () => this.sim.loadSnapshot('manual'),
      onChoice: (choice: PathChoice) => this.sim.decide(choice),
      onMode: (mode) => {
        this.sim.state.audience.mode = mode;
        this.hud.setLabVisible(mode === 'laboratory');
      },
      onSlider: (field, value) => this.handleSlider(field, value),
      onExport: () => this.handleExport(),
      onToggleMute: () => this.handleToggleMute(),
    });
  }

  boot(): void {
    this.sim.init();
    const params = new URLSearchParams(window.location.search);
    if (params.get('lab') === '1') {
      this.sim.state.audience.mode = 'laboratory';
      this.hud.setLabVisible(true);
    }
    const actParam = params.get('act');
    if (actParam !== null) {
      const forced = Math.max(0, Math.min(5, Number.parseInt(actParam, 10) || 0));
      this.sim.state.narrative.actIndex = forced;
      this.sim.state.narrative.actId = ACTS[forced].id;
    }
    const level = pickQualityLevel(this.sim.measuredFrameTimes);
    applyQuality(this.sim.config, level);
    this.renderer.init(this.sim);

    this.sim.bus.on('energy:overload', () => this.audio.cueImpact());

    document.addEventListener('visibilitychange', () => {
      this.audio.handleVisibility(document.hidden);
    });

    this.showStartScreen();
  }

  private showStartScreen(): void {
    const autoStart = new URLSearchParams(window.location.search).get('autostart') === '1';
    this.overlay = document.createElement('div');
    this.overlay.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;gap:18px;align-items:center;justify-content:center;background:rgba(4,5,10,.92);color:#e8e4d6;font-family:ui-monospace,Menlo,monospace;z-index:10;';
    const title = document.createElement('div');
    title.textContent = '万物归零之前 · Before Everything Returns to Zero';
    title.style.fontSize = '20px';
    const sub = document.createElement('div');
    sub.textContent = '因果电影实验室 Causal Cinema Laboratory V2.0';
    sub.style.opacity = '0.7';
    const button = document.createElement('button');
    button.textContent = '进入 Enter';
    button.style.cssText = 'padding:10px 22px;border-radius:10px;border:1px solid rgba(200,190,150,.3);background:#1e222c;color:inherit;cursor:pointer;';
    const begin = (): void => {
      this.audio.start();
      this.overlay?.remove();
      this.overlay = null;
      this.last = 0;
      this.raf = requestAnimationFrame(this.loop);
    };
    button.onclick = begin;
    this.overlay.append(title, sub, button);
    document.body.appendChild(this.overlay);
    if (autoStart) queueMicrotask(begin);
  }

  private handleSlider(field: keyof LabSliders, value: number): void {
    this.sliders[field] = value;
    bindLabSliders(this.sim.config, this.sliders);
    if (field === 'timeFlow') this.sim.clock.setScale(value);
  }

  private handleReset(): void {
    this.sim.reset();
    this.hud.refresh();
  }

  private loop = (time: number): void => {
    const dt = this.last === 0 ? FIXED_DT : Math.min((time - this.last) / 1000, 0.05);
    this.last = time;
    this.sim.recordFrameTime(dt);
    this.sim.step(dt);
    this.renderer.render(this.sim);
    this.audio.update(this.sim.state);
    this.hud.refresh();
    this.raf = requestAnimationFrame(this.loop);
  };

  exportExperimentData(): string {
    return JSON.stringify(this.sim.exportExperimentData(), null, 2);
  }

  private handleToggleMute(): void {
    this.muted = !this.muted;
    this.audio.setMuted(this.muted);
    this.hud.setMuteLabel(this.muted);
  }

  private handleExport(): void {
    const data = this.exportExperimentData();
    const blob = new Blob([data], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `ccie-experiment-${this.sim.state.meta.seed}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.renderer.dispose();
    this.audio.dispose();
  }
}
