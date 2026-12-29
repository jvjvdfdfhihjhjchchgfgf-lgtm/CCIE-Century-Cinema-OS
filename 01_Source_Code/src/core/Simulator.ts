/**
 * Simulator — ordered engine update pipeline and shared context owner.
 *
 * S(t+1) = F(S(t), P, C, E, L, N, D, U): parameters, character, energy, life,
 * narrative, decision and audience input flow through engines that mutate the
 * WorldState and communicate via the EventBus. The Simulator owns the clock,
 * RNG, registry, state store and experiment data export. Core simulation runs
 * entirely under Vitest node env; rendering/audio/UI are separate browser
 * modules imported only by the app bootstrap.
 */

import { EventBus } from './EventBus';
import { SeededRandom } from './SeededRandom';
import { SimulationClock } from './SimulationClock';
import { StateStore } from './StateStore';
import { createWorldState, type WorldState, type WorldConfig } from './WorldState';
import { defaultConfig, CONFIG_VERSION } from '../config/defaults';
import type { EngineContext, SimulationEngine } from '../engines/types';
import { AlgorithmRegistry, type AlgorithmEntry } from '../engines/registry/AlgorithmRegistry';
import { GenesisEngine } from '../engines/genesis/GenesisEngine';
import { PhysicsEngine } from '../engines/physics/PhysicsEngine';
import { EnergyEngine } from '../engines/energy/EnergyEngine';
import { CausalityEngine } from '../engines/causality/CausalityEngine';
import { TemporalEngine } from '../engines/temporal/TemporalEngine';
import { LifeEngine } from '../engines/life/LifeEngine';
import { CharacterEngine } from '../engines/character/CharacterEngine';
import { EmotionEngine } from '../engines/emotion/EmotionEngine';
import { NarrativeEngine } from '../engines/narrative/NarrativeEngine';
import { DirectorEngine } from '../engines/director/DirectorEngine';
import { ArbitrationEngine } from '../engines/arbitration/ArbitrationEngine';
import { evaluateEnding, type EndingRecord } from '../engines/ending/EndingEngine';
import { compareTimelines, type ReplayComparison } from '../engines/replay/ReplayEngine';
import { applyChoice, type PathChoice } from '../engines/interaction/InteractionController';
import { summarizeState, metricSnapshot } from '../engines/memory/MemoryEngine';

export class Simulator {
  readonly bus: EventBus;
  rng: SeededRandom;
  clock: SimulationClock;
  state: WorldState;
  config: WorldConfig;
  readonly registry: AlgorithmRegistry;
  readonly store: StateStore;
  readonly log: string[] = [];
  private engines: SimulationEngine[] = [];
  private engineById = new Map<string, SimulationEngine>();
  private frameTimes: number[] = [];
  ending: EndingRecord | null = null;

  constructor(seed: string, configOverrides: Partial<WorldConfig> = {}) {
    this.bus = new EventBus();
    this.config = { ...defaultConfig(seed), ...configOverrides };
    this.rng = new SeededRandom(seed);
    this.clock = new SimulationClock();
    this.state = createWorldState(seed, CONFIG_VERSION);
    this.registry = new AlgorithmRegistry();
    this.store = new StateStore();
  }

  init(): void {
    this.registerEngines();
    this.wireEvents();
    // Genesis initial conditions on the first pipeline pass.
    const genesis = this.engineById.get('genesis');
    genesis?.update(this.context(), this.config.fixedTimestep);
  }

  context(): EngineContext {
    return {
      state: this.state,
      rng: this.rng,
      clock: this.clock,
      bus: this.bus,
      config: this.config,
      registry: this.registry,
    };
  }

  private registerEngines(): void {
    const defs: Array<{ engine: SimulationEngine; category: string; deps: string[]; cost: number; params: Record<string, number>; cases: string[] }> = [
      { engine: new GenesisEngine(), category: 'genesis', deps: [], cost: 1, params: { initialEnergyDensity: this.config.initialEnergyDensity, matterDistribution: this.config.matterDistribution }, cases: ['seed-reproducibility'] },
      { engine: new PhysicsEngine(), category: 'physics', deps: ['genesis'], cost: 3, params: { gravity: this.config.gravity, softeningEps: this.config.softeningEps }, cases: ['energy-formula-finite'] },
      { engine: new EnergyEngine(), category: 'energy', deps: ['physics'], cost: 2, params: { energyDecay: this.config.energyDecay }, cases: ['energy-transfer-formula', 'overload-causal-chain'] },
      { engine: new CausalityEngine(), category: 'causality', deps: ['energy'], cost: 2, params: { maxDepth: this.config.maxPropagationDepth, maxFeedbackRounds: this.config.maxFeedbackRounds }, cases: ['causal-propagation', 'depth-cap', 'cycle-guard', 'dedup'] },
      { engine: new TemporalEngine(), category: 'temporal', deps: [], cost: 1, params: { timeStability: this.config.timeStability }, cases: ['time-pause-scale'] },
      { engine: new LifeEngine(), category: 'life', deps: ['energy'], cost: 3, params: { mutationRate: this.config.lifeMutationRate, energyNeed: this.config.lifeEnergyNeed }, cases: ['registry-toggle-life-metric'] },
      { engine: new CharacterEngine(), category: 'character', deps: ['life'], cost: 1, params: { interventionAbility: this.config.characterInterventionAbility }, cases: ['decision-changes-state'] },
      { engine: new EmotionEngine(), category: 'emotion', deps: ['character'], cost: 1, params: {}, cases: ['emotion-inertia-no-jump'] },
      { engine: new NarrativeEngine(), category: 'narrative', deps: ['causality', 'life'], cost: 1, params: { minActDuration: this.config.minActDuration, actTimeout: this.config.actTimeout }, cases: ['ending-from-history'] },
      { engine: new DirectorEngine(), category: 'director', deps: ['narrative', 'emotion'], cost: 2, params: {}, cases: ['integration-event-character-shot'] },
      { engine: new ArbitrationEngine(), category: 'arbitration', deps: [], cost: 1, params: {}, cases: [] },
    ];

    for (const def of defs) {
      const entry: AlgorithmEntry = {
        id: def.engine.id,
        name: def.engine.id,
        version: CONFIG_VERSION,
        category: def.category,
        description: `${def.category} engine (pipeline stage)`,
        inputs: ['world-state'],
        outputs: ['world-state', 'bus-event'],
        dependencies: def.deps,
        conflicts: [],
        parameters: def.params,
        constraints: ['state sections clamped by arbitration', 'no direct camera/time writes outside owner'],
        updateRate: 1,
        performanceCost: def.cost,
        enabled: true,
        testCases: def.cases,
      };
      this.registry.register(entry);
      this.engines.push(def.engine);
      this.engineById.set(def.engine.id, def.engine);
    }
  }

  private wireEvents(): void {
    const causality = this.engineById.get('causality') as CausalityEngine | undefined;
    this.bus.on('energy:overload', (payload) => {
      if (!causality) return;
      const p = payload as { nodeId: string; reserve: number };
      causality.addCause(this.context(), {
        type: 'star-overload-ripple',
        source: p.nodeId,
        parents: [],
        effects: ['spatial-disturbance', 'causal-rewire', 'perception-anomaly'],
        magnitude: 1,
        probability: 1,
        delay: 0.1,
        stateChanges: {
          'space.disturbance': 0.25,
          'character.perceptionAnomaly': 0.3,
          'information.density': 0.1,
        },
      });
    });
  }

  /** Advance the simulation one pipeline step. dt in real seconds. */
  step(dt: number): void {
    this.clock.advance(dt);
    this.state.meta.step += 1;

    const order = ['arbitration', 'genesis', 'temporal', 'physics', 'energy', 'causality', 'life', 'character', 'emotion', 'narrative', 'director'];
    for (const id of order) {
      const engine = this.engineById.get(id);
      engine?.update(this.context(), dt);
    }

    this.log.push(summarizeState(this.state));

    // Ending evaluation once the final act key event has occurred.
    if (!this.ending && this.state.narrative.actIndex === 5 && this.state.narrative.completedKeyEvents.includes('threshold-instant')) {
      this.ending = evaluateEnding(this.state, this.state.audience.decision);
      this.state.meta.ended = true;
      this.state.meta.endingId = this.ending.id;
      this.state.meta.endingReason = this.ending.reason;
    }
  }

  decide(choice: PathChoice): void {
    applyChoice(this.state, choice);
    const causality = this.engineById.get('causality') as CausalityEngine | undefined;
    causality?.addCause(this.context(), {
      type: `audience-choice-${choice}`,
      source: 'audience',
      parents: [],
      effects: ['downstream-branch', 'narrative-consequence'],
      magnitude: 0.8,
      probability: 1,
      delay: 0.2,
      stateChanges: { 'information.exchanged': 0.1 },
    });
    if (!this.state.narrative.completedKeyEvents.includes('choice-made')) {
      this.state.narrative.completedKeyEvents.push('choice-made');
    }
  }

  saveSnapshot(key: string): void {
    this.store.save(key, this.state, this.rng.getState(), this.clock.snapshot(), this.config, this.log);
  }

  loadSnapshot(key: string): boolean {
    const snap = this.store.load(key);
    if (!snap) return false;
    this.state.meta.seed = snap.state.meta.seed;
    Object.assign(this.state, snap.state);
    this.rng.setState(snap.rng);
    this.clock.restore(snap.clock);
    this.config = snap.config;
    this.log.length = 0;
    this.log.push(...snap.eventLog);
    return true;
  }

  compareWith(other: Simulator): ReplayComparison {
    return compareTimelines(this.state, other.state, this.ending?.id ?? null, other.ending?.id ?? null);
  }

  metrics(): Record<string, number> {
    return metricSnapshot(this.state);
  }

  exportExperimentData(): Record<string, unknown> {
    return {
      seed: this.state.meta.seed,
      configVersion: this.state.meta.configVersion,
      step: this.state.meta.step,
      act: this.state.narrative.actId,
      decisions: this.state.audience.decisionHistory,
      events: this.state.causality.events.map((e) => ({
        id: e.id,
        type: e.type,
        depth: e.depth,
        parents: e.parents,
        occurred: e.occurred,
        magnitude: e.magnitude,
      })),
      metrics: this.metrics(),
      ending: this.ending,
      registry: this.registry.performanceStats(),
    };
  }

  getEngine(id: string): SimulationEngine | undefined {
    return this.engineById.get(id);
  }

  reset(): void {
    this.rng = new SeededRandom(this.config.seed);
    this.clock = new SimulationClock();
    this.state = createWorldState(this.config.seed, this.config.configVersion);
    this.log.length = 0;
    this.ending = null;
    this.store.clear();
    this.init();
  }

  recordFrameTime(dt: number): void {
    this.frameTimes.push(dt);
    if (this.frameTimes.length > 120) this.frameTimes.shift();
  }

  get measuredFrameTimes(): number[] {
    return [...this.frameTimes];
  }
}
