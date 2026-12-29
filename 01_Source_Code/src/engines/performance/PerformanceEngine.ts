/**
 * PerformanceEngine — quality level selection from measured frame times.
 *
 * Levels Ultra / High / Medium / Low map to pixel ratio, particle count, nebula
 * sampling steps, life update frequency, non-core object count and far-detail
 * level. Downgrade preserves core character, key causal events, subject
 * composition, narrative continuity and interaction; it never changes plot
 * outcome. In node tests no frame time is measured, so selection is pure math.
 */

import type { QualityLevel } from '../../config/defaults';
import type { WorldConfig } from '../../core/WorldState';
import { QUALITY_PRESETS } from '../../config/defaults';
import { clamp } from '../math';

export function pickQualityLevel(frameTimes: number[]): QualityLevel {
  if (frameTimes.length === 0) return 'high';
  const avg = frameTimes.reduce((s, t) => s + t, 0) / frameTimes.length;
  const longRatio = frameTimes.filter((t) => t > 0.05).length / frameTimes.length;
  if (avg < 0.018 && longRatio < 0.1) return 'ultra';
  if (avg < 0.03 && longRatio < 0.2) return 'high';
  if (avg < 0.05 && longRatio < 0.4) return 'medium';
  return 'low';
}

export function applyQuality(config: WorldConfig, level: QualityLevel): void {
  const preset = QUALITY_PRESETS[level];
  config.quality = level;
  config.pixelRatio = preset.pixelRatio;
  config.particleCount = preset.particleCount;
  config.nebulaSteps = preset.nebulaSteps;
  config.lifeUpdateFrequency = preset.lifeUpdateFrequency;
  config.nonCoreCount = preset.nonCoreCount;
  config.farDetail = preset.farDetail;
}

export function adaptationFactor(config: WorldConfig): number {
  return clamp(config.farDetail / 3, 0, 1);
}
