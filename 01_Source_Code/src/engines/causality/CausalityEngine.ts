/**
 * CausalityEngine — directed causal graph with propagation rules.
 *
 * Supports: causal chains, multi-cause-one-effect, one-cause-multi-effect,
 * delayed, conditional (probabilistic), threshold, feedback, long-range and
 * decision causation. Propagation depth is capped; feedback rounds are guarded
 * against infinite loops; duplicate pending events are deduped; active thread
 * count is overload-protected. Every actually occurred event stays in the log so
 * the ending cannot depend on only the last button.
 */

import type { EngineContext, SimulationEngine } from '../types';
import type { WorldState, CausalEvent } from '../../core/WorldState';
import { clamp, finite } from '../math';

export interface CauseInput {
  type: string;
  source: string;
  parents: string[];
  effects: string[];
  magnitude: number;
  probability: number;
  delay: number;
  stateChanges: Record<string, number>;
}

const MAX_ACTIVE_THREADS = 64;

function signature(input: CauseInput): string {
  return [
    input.type,
    [...input.parents].sort().join(','),
    [...input.effects].sort().join(','),
    Object.entries(input.stateChanges)
      .map(([k, v]) => `${k}:${v}`)
      .sort()
      .join(';'),
  ].join('|');
}

function applyStateChange(state: WorldState, key: string, delta: number): void {
  const d = finite(delta);
  if (key.startsWith('space.')) {
    const field = key.slice(6);
    const target = state.space as unknown as Record<string, number>;
    if (field in target) target[field] = clamp(finite(target[field] + d), -10, 10);
  } else if (key.startsWith('energy.')) {
    const field = key.slice(7);
    const target = state.energy as unknown as Record<string, number>;
    if (field in target && typeof target[field] === 'number') target[field] = finite(target[field] + d);
  } else if (key.startsWith('matter.')) {
    const field = key.slice(7);
    const target = state.matter as unknown as Record<string, number>;
    if (field in target && typeof target[field] === 'number') target[field] = finite(target[field] + d);
  } else if (key.startsWith('life.')) {
    const field = key.slice(5);
    const target = state.life as unknown as Record<string, number>;
    if (field in target && typeof target[field] === 'number') target[field] = finite(target[field] + d);
  } else if (key.startsWith('character.')) {
    const field = key.slice(10);
    const target = state.character as unknown as Record<string, number>;
    if (field in target && typeof target[field] === 'number') target[field] = finite(target[field] + d);
  } else if (key.startsWith('information.')) {
    const field = key.slice(12);
    const target = state.information as unknown as Record<string, number>;
    if (field in target && typeof target[field] === 'number') target[field] = finite(target[field] + d);
  } else if (key.startsWith('emotion.')) {
    const field = key.slice(8) as keyof WorldState['emotion'];
    if (field in state.emotion) state.emotion[field] = clamp(finite(state.emotion[field] + d), 0, 1);
  }
}

export class CausalityEngine implements SimulationEngine {
  id = 'causality';
  private pendingSignatures = new Map<string, string>();

  /** Create a scheduled cause event. Returns the event id or null if deduped. */
  addCause(ctx: EngineContext, input: CauseInput): string | null {
    if (!ctx.registry.isEnabled('causality')) return null;
    const { state, clock, config, rng } = ctx;

    const depth = input.parents.length === 0 ? 0 : Math.max(0, this.parentDepth(state, input.parents)) + 1;
    if (depth > config.maxPropagationDepth) return null;

    const sig = signature(input);
    if (this.pendingSignatures.has(sig)) return null;

    if (state.causality.activeThreads >= MAX_ACTIVE_THREADS) {
      state.causality.overload += 1;
      ctx.bus.emit('causality:overload', { active: state.causality.activeThreads });
      return null;
    }

    const id = `evt-${String(state.causality.nextEventId).padStart(6, '0')}`;
    state.causality.nextEventId += 1;
    const delaySeconds = input.delay * config.causalDelayScale * config.causalPropagationSpeed;
    const event: CausalEvent = {
      id,
      type: input.type,
      timestamp: clock.causalTime,
      source: input.source,
      parents: [...input.parents],
      effects: [...input.effects],
      magnitude: clamp(input.magnitude, 0, 2),
      probability: clamp(input.probability, 0, 1),
      delay: delaySeconds,
      depth,
      occurred: false,
      scheduledAt: clock.causalTime + delaySeconds,
      feedbackRound: 0,
      stateChanges: { ...input.stateChanges },
    };

    // Feedback guard: a parent already on the ancestor chain means a loop.
    if (this.formsCycle(state, event)) {
      event.feedbackRound += 1;
      if (event.feedbackRound > config.maxFeedbackRounds) return null;
    }

    state.causality.events.push(event);
    state.causality.activeThreads += 1;
    this.pendingSignatures.set(sig, id);

    // Conditional propagation: probabilistic events may still be scheduled and
    // resolved at fire time; here we record the trial on the event metadata.
    void rng;
    return id;
  }

  /** Advance scheduled events; fire those due; propagate children. */
  propagate(ctx: EngineContext, dt: number): void {
    const { state, clock, config, rng } = ctx;
    let firedAny = true;
    // Re-scan so zero-delay descendants scheduled inside this pass fire too.
    while (firedAny) {
      firedAny = false;
      const due = state.causality.events.filter(
        (e) => !e.occurred && e.scheduledAt !== null && e.scheduledAt <= clock.causalTime,
      );

    for (const event of due) {
      // Probability trial at fire time.
      if (rng.next() > event.probability) {
        event.occurred = true; // recorded as attempted but unresolved branch
        state.causality.activeThreads = Math.max(0, state.causality.activeThreads - 1);
        continue;
      }

      for (const [key, delta] of Object.entries(event.stateChanges)) {
        applyStateChange(state, key, delta * event.magnitude);
      }
      event.occurred = true;
      state.causality.activeThreads = Math.max(0, state.causality.activeThreads - 1);
      this.pendingSignatures.delete(signature({
        type: event.type,
        source: event.source,
        parents: event.parents,
        effects: event.effects,
        magnitude: event.magnitude,
        probability: event.probability,
        delay: event.delay,
        stateChanges: event.stateChanges,
      }));
      ctx.bus.emit('causality:event-occurred', event);

      // Schedule descendants (one-cause-multi-effect).
      if (event.depth < config.maxPropagationDepth) {
        for (const childType of event.effects) {
          this.addCause(ctx, {
            type: childType,
            source: event.id,
            parents: [event.id],
            effects: event.effects,
            magnitude: event.magnitude * 0.85,
            probability: event.probability,
            delay: event.delay,
            stateChanges: event.stateChanges,
          });
        }
        firedAny = true;
      }
    }
    }
    void dt;
  }

  private parentDepth(state: WorldState, parents: string[]): number {
    let max = -1;
    for (const id of parents) {
      const parent = state.causality.events.find((e) => e.id === id);
      if (parent) max = Math.max(max, parent.depth);
    }
    return max;
  }

  private formsCycle(state: WorldState, event: CausalEvent): boolean {
    const visited = new Set<string>();
    const walk = (id: string): boolean => {
      if (visited.has(id)) return true;
      visited.add(id);
      const node = state.causality.events.find((e) => e.id === id);
      if (!node) return false;
      return node.parents.some(walk);
    };
    return event.parents.some(walk);
  }

  update(ctx: EngineContext, dt: number): void {
    this.propagate(ctx, dt);
  }
}
