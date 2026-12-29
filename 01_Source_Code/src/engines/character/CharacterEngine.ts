/**
 * CharacterEngine — Weaver (织因者), a non-human abstract entity.
 *
 * Internal state vector: curiosity / fear / attachment / resolve / grief /
 * acceptance. Movement carries inertia and breathing; center-of-mass lag is a
 * state-level value consumed by the renderer. Modifying local causality costs
 * energy; the character never creates energy.
 */

import type { EngineContext, SimulationEngine } from '../types';
import type { CauseInput } from '../causality/CausalityEngine';
import { clamp, finite, vlen, vscale, vsub } from '../math';

export class CharacterEngine implements SimulationEngine {
  id = 'character';

  update(ctx: EngineContext, dt: number): void {
    if (!ctx.registry.isEnabled('character')) return;
    const { state, clock } = ctx;
    const c = state.character;

    const activeThreads = state.causality.activeThreads;
    const disturbance = state.space.disturbance;

    const targetCuriosity = clamp(0.2 + state.information.density * 0.5 + activeThreads * 0.01, 0, 1);
    const targetFear = clamp(0.1 + disturbance * 0.5 + state.energy.overloadCount * 0.08, 0, 1);
    const targetAttachment = clamp(0.2 + state.life.count * 0.01, 0, 1);
    const targetResolve = clamp(0.3 + state.narrative.actIndex * 0.1, 0, 1);
    const lifeLoss = Math.max(0, state.life.cooperation - state.life.count * 0.02);
    const targetGrief = clamp(lifeLoss + state.energy.overloadCount * 0.05, 0, 1);
    const targetAcceptance = clamp(state.narrative.actIndex / 6, 0, 1);

    const rate = 0.25;
    c.curiosity += clamp(targetCuriosity - c.curiosity, -rate, rate);
    c.fear += clamp(targetFear - c.fear, -rate, rate);
    c.attachment += clamp(targetAttachment - c.attachment, -rate, rate);
    c.resolve += clamp(targetResolve - c.resolve, -rate, rate);
    c.grief += clamp(targetGrief - c.grief, -rate, rate);
    c.acceptance += clamp(targetAcceptance - c.acceptance, -rate, rate);

    // Inertial movement toward a slow drift target.
    const drift = { x: Math.sin(clock.realTime * 0.3) * 0.4, y: Math.cos(clock.realTime * 0.23) * 0.3, z: 0 };
    const accel = vsub(drift, c.position);
    c.velocity.x = finite(c.velocity.x + accel.x * dt * 0.2);
    c.velocity.y = finite(c.velocity.y + accel.y * dt * 0.2);
    c.velocity.z = finite(c.velocity.z + accel.z * dt * 0.2);
    const speed = Math.min(vlen(c.velocity), 0.5);
    c.velocity = vscale(vlen(c.velocity) > 1e-6 ? c.velocity : { x: 0, y: 0, z: 0 }, speed);
    c.position.x += c.velocity.x * dt;
    c.position.y += c.velocity.y * dt;
    c.position.z += c.velocity.z * dt;
    c.moved = c.moved || speed > 1e-3;

    c.breath = Math.sin(clock.realTime * 1.4) * 0.5 + 0.5;
    // Center-of-mass lag follows position with a slow smoothing factor.
    c.centerLag = clamp(c.centerLag + (speed - c.centerLag) * 0.1, 0, 1);

    // Perception anomaly decays after causal bursts.
    c.perceptionAnomaly = clamp(c.perceptionAnomaly - 0.15 * dt, 0, 1);
    c.energyAvailable = clamp(c.energyAvailable, 0, 1);
  }

  /** Spend character energy to attach a cause that rewrites local causality. */
  intervene(ctx: EngineContext, input: Omit<CauseInput, 'source'>, source: string): boolean {
    const c = ctx.state.character;
    const cost = c.interventionCost * ctx.config.characterInterventionAbility;
    if (c.energyAvailable < cost) return false;
    c.energyAvailable = clamp(c.energyAvailable - cost, 0, 1);
    ctx.bus.emit('character:intervene', { source, cost });
    void input;
    return true;
  }
}
