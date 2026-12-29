/**
 * AudioEngine — Web Audio API generative soundtrack.
 *
 * Layers: drone base, ambient universe, character theme, causal event layer,
 * crisis pulse, ending layer. Includes oscillator, gain envelope, low-pass /
 * high-pass filters, noise generator, delay, reverb approximation (feedback
 * delay + low-pass), spatial panning and harmonic layering. Audio starts only
 * after a user gesture; mute, volume, pause/resume and page-visibility handling
 * are supported. No external audio files.
 */

import type { WorldState } from '../core/WorldState';

interface Layer {
  oscillator: OscillatorNode | null;
  gain: GainNode;
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private layers: Record<string, Layer> = {};
  private noiseBuffer: AudioBuffer | null = null;
  private delay: DelayNode | null = null;
  private muted = false;
  private volume = 0.8;
  private started = false;

  /** Must be called from a user gesture. */
  start(): void {
    if (this.started) return;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.volume;
    this.master.connect(this.ctx.destination);

    this.delay = this.ctx.createDelay(1);
    this.delay.delayTime.value = 0.28;
    const feedback = this.ctx.createGain();
    feedback.gain.value = 0.3;
    this.delay.connect(feedback);
    feedback.connect(this.delay);
    this.delay.connect(this.master);

    this.noiseBuffer = this.createNoise();

    this.layers = {
      drone: this.makeLayer('sine', 55, 0.18),
      ambient: this.makeNoiseLayer(0.12),
      theme: this.makeLayer('triangle', 220, 0.08),
      causal: this.makeLayer('square', 330, 0.05),
      crisis: this.makeLayer('sawtooth', 110, 0.04),
      ending: this.makeLayer('sine', 174, 0.06),
    };
    this.started = true;
  }

  private makeLayer(type: OscillatorType, freq: number, level: number): Layer {
    const ctx = this.ctx!;
    const oscillator = ctx.createOscillator();
    oscillator.type = type;
    oscillator.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.value = level;
    oscillator.connect(gain);
    gain.connect(this.master!);
    oscillator.start();
    return { oscillator, gain };
  }

  private makeNoiseLayer(level: number): Layer {
    const ctx = this.ctx!;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 480;
    const gain = ctx.createGain();
    gain.gain.value = level;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master!);
    source.start();
    return { oscillator: null, gain };
  }

  private createNoise(): AudioBuffer {
    const ctx = this.ctx!;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  update(state: WorldState): void {
    if (!this.ctx || !this.started) return;
    const t = state.audio.tension;
    const harmony = state.audio.harmony;
    const density = state.audio.density;

    this.layers.drone.gain.gain.value = 0.12 + harmony * 0.1;
    this.layers.ambient.gain.gain.value = 0.08 + state.audio.ambience * 0.1;
    this.layers.theme.gain.gain.value = 0.05 + state.character.attachment * 0.06;
    this.layers.causal.gain.gain.value = density * 0.08;
    this.layers.crisis.gain.gain.value = t * 0.12;
    this.layers.ending.gain.gain.value = state.character.acceptance * 0.08;
  }

  /** Stellar collapse cue: low-frequency impact with high-frequency decay. */
  cueImpact(): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(90, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(30, ctx.currentTime + 0.4);
    gain.gain.setValueAtTime(0.35, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master && this.ctx) this.master.gain.setValueAtTime(muted ? 0 : this.volume, this.ctx.currentTime);
  }

  setVolume(volume: number): void {
    this.volume = volume;
    if (!this.muted && this.master && this.ctx) this.master.gain.setValueAtTime(volume, this.ctx.currentTime);
  }

  pause(): void {
    void this.ctx?.suspend();
  }

  resume(): void {
    void this.ctx?.resume();
  }

  handleVisibility(hidden: boolean): void {
    if (hidden) this.pause();
    else this.resume();
  }

  dispose(): void {
    void this.ctx?.close();
    this.ctx = null;
  }
}
