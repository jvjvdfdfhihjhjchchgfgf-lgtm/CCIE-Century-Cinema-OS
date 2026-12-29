/**
 * Default configuration, quality presets, palettes and camera parameter maps.
 * Lab-mode sliders bind onto the WorldConfig fields exposed here; every
 * parameter reaches a real engine consumer.
 */

import type { WorldConfig } from '../core/WorldState';

export const CONFIG_VERSION = '2.0.0';

export type QualityLevel = 'ultra' | 'high' | 'medium' | 'low';

export interface QualityPreset {
  pixelRatio: number;
  particleCount: number;
  nebulaSteps: number;
  lifeUpdateFrequency: number;
  nonCoreCount: number;
  farDetail: number;
}

export const QUALITY_PRESETS: Record<QualityLevel, QualityPreset> = {
  ultra: { pixelRatio: 2, particleCount: 1200, nebulaSteps: 6, lifeUpdateFrequency: 1, nonCoreCount: 80, farDetail: 3 },
  high: { pixelRatio: 1.5, particleCount: 700, nebulaSteps: 4, lifeUpdateFrequency: 1, nonCoreCount: 48, farDetail: 2 },
  medium: { pixelRatio: 1.2, particleCount: 400, nebulaSteps: 3, lifeUpdateFrequency: 2, nonCoreCount: 24, farDetail: 1 },
  low: { pixelRatio: 1, particleCount: 180, nebulaSteps: 2, lifeUpdateFrequency: 3, nonCoreCount: 10, farDetail: 0 },
};

export function defaultConfig(seed: string): WorldConfig {
  const preset = QUALITY_PRESETS.high;
  return {
    seed,
    configVersion: CONFIG_VERSION,
    initialEnergyDensity: 1.0,
    matterDistribution: 0.6,
    spatialScale: 1.0,
    timeStability: 0.9,
    entropyGrowth: 0.15,
    gravity: 1.0,
    infoDensity: 0.4,
    lifeProbability: 0.35,
    causalGraphComplexity: 0.5,
    vacuumFluctuation: 0.2,
    bodyCount: 48,
    softeningEps: 0.35,
    fixedTimestep: 1 / 60,
    nodeCount: 10,
    energyDecay: 0.02,
    maxPropagationDepth: 6,
    maxFeedbackRounds: 2,
    causalDelayScale: 1.0,
    organismCount: 36,
    lifeMutationRate: 0.12,
    lifeEnergyNeed: 0.05,
    cooperationBias: 0.4,
    characterInterventionAbility: 0.7,
    minActDuration: 6,
    actTimeout: 120,
    causalPropagationSpeed: 1.0,
    graphDensity: 0.5,
    spatialStability: 0.9,
    quality: 'high',
    ...preset,
  };
}

/** Focal length map consumed by the renderer (mm). */
export const FOCAL_LENGTHS = [14, 24, 35, 50, 85, 135] as const;

export type PaletteId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export interface Palette {
  id: PaletteId;
  name: string;
  background: string;
  primary: string;
  accent: string;
  secondary: string;
}

export const PALETTES: Record<PaletteId, Palette> = {
  A: { id: 'A', name: '曜黑 / 深蓝 / 冷白', background: '#05070d', primary: '#16324f', accent: '#dfe9f2', secondary: '#2c5878' },
  B: { id: 'B', name: '靛蓝 / 青紫 / 银白', background: '#0a0d24', primary: '#3b3f8f', accent: '#e8e6f5', secondary: '#6a5fb8' },
  C: { id: 'C', name: '暗金 / 琥珀 / 深红', background: '#120a06', primary: '#8a5a1e', accent: '#c23b2e', secondary: '#c98f3a' },
  D: { id: 'D', name: '黑紫 / 暗红 / 冷白', background: '#0d0714', primary: '#3a1f4d', accent: '#e6e2ee', secondary: '#7a2d4a' },
  E: { id: 'E', name: '灰白 / 银灰 / 微金', background: '#101114', primary: '#6b7078', accent: '#c9b98a', secondary: '#9aa0a8' },
  F: { id: 'F', name: '纯白 / 深黑 / 极淡金', background: '#060607', primary: '#2a2a2e', accent: '#e9dcae', secondary: '#55555c' },
};

/** Reusable shot family identifiers produced by the director. */
export const SHOT_FAMILIES = [
  'extreme-wide',
  'wide',
  'medium',
  'close-up',
  'overhead',
  'low-angle',
  'high-angle',
  'tracking',
  'dolly-in',
  'dolly-out',
  'orbit',
  'crane',
  'fly-through',
  'reveal',
  'pov',
  'time-freeze',
  'vertigo',
  'cosmic-transition',
] as const;
