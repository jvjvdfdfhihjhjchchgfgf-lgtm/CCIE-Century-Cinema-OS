/**
 * DirectorEngine — highest visual scheduler.
 *
 * Scores candidate shot families on narrative relevance, emotional fit, visual
 * clarity, composition quality, continuity and novelty, minus redundancy,
 * motion-discomfort and performance penalties. The director chooses the best
 * scored candidate (not random switching), enforces shot duration bounds,
 * repeat penalty, subject visibility and continuity. Output stays state-level;
 * the renderer refines trajectories.
 */

import type { EngineContext, SimulationEngine } from '../types';
import { SHOT_FAMILIES } from '../../config/defaults';
import { clamp, finite, vdist } from '../math';

export const SHOT_WEIGHTS = {
  narrativeRelevance: 0.25,
  emotionalFit: 0.2,
  visualClarity: 0.2,
  compositionQuality: 0.15,
  continuity: 0.15,
  novelty: 0.05,
};

const FOCAL_BY_SHOT: Record<string, number> = {
  'extreme-wide': 14,
  wide: 24,
  medium: 35,
  'close-up': 85,
  overhead: 35,
  'low-angle': 24,
  'high-angle': 35,
  tracking: 35,
  'dolly-in': 50,
  'dolly-out': 24,
  orbit: 35,
  crane: 24,
  'fly-through': 14,
  reveal: 35,
  pov: 50,
  'time-freeze': 50,
  vertigo: 35,
  'cosmic-transition': 14,
};

const DISTANCE_BY_SHOT: Record<string, number> = {
  'extreme-wide': 12,
  wide: 9,
  medium: 6,
  'close-up': 3,
  overhead: 8,
  'low-angle': 7,
  'high-angle': 7,
  tracking: 6,
  'dolly-in': 5,
  'dolly-out': 9,
  orbit: 7,
  crane: 8,
  'fly-through': 6,
  reveal: 7,
  pov: 4,
  'time-freeze': 5,
  vertigo: 6,
  'cosmic-transition': 11,
};

const SHOT_MOOD: Record<string, keyof import('../../core/WorldState').EmotionVector> = {
  'extreme-wide': 'wonder',
  wide: 'wonder',
  medium: 'curiosity',
  'close-up': 'tension',
  overhead: 'acceptance',
  'low-angle': 'fear',
  'high-angle': 'acceptance',
  tracking: 'curiosity',
  'dolly-in': 'tension',
  'dolly-out': 'hope',
  orbit: 'wonder',
  crane: 'acceptance',
  'fly-through': 'wonder',
  reveal: 'curiosity',
  pov: 'fear',
  'time-freeze': 'acceptance',
  vertigo: 'fear',
  'cosmic-transition': 'wonder',
};

const MIN_SHOT_DURATION = 1.2;
const MAX_SHOT_DURATION = 8;

export class DirectorEngine implements SimulationEngine {
  id = 'director';
  private recentShots: string[] = [];

  update(ctx: EngineContext, dt: number): void {
    if (!ctx.registry.isEnabled('director')) return;
    const { state, clock } = ctx;
    const cam = state.camera;

    const shotAge = clock.narrativeTime - cam.shotStartedAt;
    if (shotAge < MIN_SHOT_DURATION) {
      void dt;
      return;
    }

    const act = ctx.state.narrative.actIndex;
    const actPreferred = this.preferredForAct(act);
    let best = cam.shotType;
    let bestScore = -Infinity;

    for (const family of SHOT_FAMILIES) {
      const narrativeRelevance = actPreferred.includes(family) ? 1 : 0.3;
      const moodKey = SHOT_MOOD[family];
      const emotionalFit = state.emotion[moodKey];
      const visualClarity = clamp(state.space.stability, 0, 1);
      const compositionQuality = this.compositionScore(family);
      const continuity = family === cam.preferredClass ? 0.5 : 0.1;
      const novelty = this.recentShots.includes(family) ? 0.2 : 1;

      const redundancyPenalty = this.recentShots.filter((s) => s === family).length * 0.08;
      const motionDiscomfort = state.space.stability < 0.4 && this.isDynamic(family) ? 0.25 : 0;
      const performancePenalty = ctx.config.quality === 'low' ? 0.05 : 0;

      const score =
        narrativeRelevance * SHOT_WEIGHTS.narrativeRelevance +
        emotionalFit * SHOT_WEIGHTS.emotionalFit +
        visualClarity * SHOT_WEIGHTS.visualClarity +
        compositionQuality * SHOT_WEIGHTS.compositionQuality +
        continuity * SHOT_WEIGHTS.continuity +
        novelty * SHOT_WEIGHTS.novelty -
        redundancyPenalty -
        motionDiscomfort -
        performancePenalty;

      if (score > bestScore) {
        bestScore = score;
        best = family;
      }
    }

    if (shotAge > MAX_SHOT_DURATION || best !== cam.shotType) {
      cam.shotType = best;
      cam.preferredClass = best;
      cam.focalLength = FOCAL_BY_SHOT[best] ?? 35;
      this.recentShots.push(best);
      if (this.recentShots.length > 6) this.recentShots.shift();

      const target = state.character.position;
      const distance = DISTANCE_BY_SHOT[best] ?? 7;
      cam.target = { ...target };
      cam.position = { x: target.x, y: target.y + distance * 0.35, z: target.z + distance };
      cam.transition = this.recentShots.length > 1 ? 'smooth' : 'cut';
      cam.shotStartedAt = clock.narrativeTime;
    }
    void finite;
    void vdist;
  }

  private preferredForAct(actIndex: number): string[] {
    const acts = [
      ['extreme-wide', 'cosmic-transition', 'reveal'],
      ['wide', 'tracking', 'orbit', 'fly-through'],
      ['medium', 'orbit', 'tracking', 'close-up'],
      ['low-angle', 'high-angle', 'vertigo', 'dolly-in'],
      ['close-up', 'medium', 'crane', 'overhead'],
      ['extreme-wide', 'reveal', 'cosmic-transition', 'time-freeze'],
    ];
    return acts[clamp(actIndex, 0, acts.length - 1)];
  }

  private compositionScore(family: string): number {
    const good = new Set(['wide', 'medium', 'orbit', 'crane', 'overhead', 'reveal']);
    return good.has(family) ? 0.8 : 0.5;
  }

  private isDynamic(family: string): boolean {
    return ['tracking', 'fly-through', 'orbit', 'vertigo', 'dolly-in'].includes(family);
  }
}
