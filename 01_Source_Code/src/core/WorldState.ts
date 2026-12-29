/**
 * WorldState — the single unified state object for the causal cinema world.
 *
 * S(t+1) = F(S(t), P, C, E, L, N, D, U): parameters, character, energy, life,
 * narrative, decision and audience input all flow through an ordered engine
 * pipeline (see core/Simulator.ts). Engines read and mutate sections of this
 * state and emit events on the bus; they never hold hidden mutable world data.
 *
 * This module is pure TypeScript with no DOM / WebGL import.
 */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface EnergyNode {
  id: string;
  reserve: number;
  input: number;
  output: number;
  threshold: number;
  stability: number;
  decay: number;
  reach: number;
  position: Vec3;
  overloaded: boolean;
}

export interface MatterBody {
  id: string;
  mass: number;
  radius: number;
  position: Vec3;
  velocity: Vec3;
  merged: boolean;
}

export interface Organism {
  id: string;
  generation: number;
  alive: boolean;
  energy: number;
  position: Vec3;
  velocity: Vec3;
  range: number;
  adaptability: number;
  memory: number;
  cooperation: number;
  mutationRate: number;
  envSensitivity: number;
}

export interface CausalEvent {
  id: string;
  type: string;
  timestamp: number;
  source: string;
  parents: string[];
  effects: string[];
  magnitude: number;
  probability: number;
  delay: number;
  depth: number;
  occurred: boolean;
  scheduledAt: number | null;
  feedbackRound: number;
  stateChanges: Record<string, number>;
}

export type EmotionKey =
  | 'curiosity'
  | 'tension'
  | 'wonder'
  | 'fear'
  | 'hope'
  | 'grief'
  | 'resolve'
  | 'acceptance';

export type EmotionVector = Record<EmotionKey, number>;

export interface DecisionRecord {
  step: number;
  time: number;
  choice: string;
  label: string;
  context: Record<string, number>;
}

export interface CharacterState {
  id: string;
  name: string;
  position: Vec3;
  velocity: Vec3;
  curiosity: number;
  fear: number;
  attachment: number;
  resolve: number;
  grief: number;
  acceptance: number;
  energyAvailable: number;
  interventionCost: number;
  breath: number;
  centerLag: number;
  perceptionAnomaly: number;
  moved: boolean;
}

export interface CameraState {
  shotType: string;
  position: Vec3;
  target: Vec3;
  velocity: Vec3;
  focalLength: number;
  continuity: number;
  preferredClass: string;
  shotStartedAt: number;
  transition: string;
  colorStrategy: string;
  lightingStrategy: string;
}

export interface SpaceState {
  scale: number;
  stability: number;
  density: number;
  disturbance: number;
  bounds: number;
  gravity: number;
  entropyGrowth: number;
  infoDensity: number;
  lifeProbability: number;
  causalComplexity: number;
  vacuumFluctuation: number;
}

export interface EnergyState {
  nodes: EnergyNode[];
  totalReserve: number;
  input: number;
  output: number;
  decay: number;
  balance: number;
  overloadCount: number;
  thresholdFired: boolean;
}

export interface MatterState {
  bodies: MatterBody[];
  count: number;
  totalMass: number;
  localDensity: number;
}

export interface LifeState {
  organisms: Organism[];
  count: number;
  networkSize: number;
  energyConsumed: number;
  cooperation: number;
  diversity: number;
  avgAdaptability: number;
}

export interface CausalityState {
  events: CausalEvent[];
  activeThreads: number;
  overload: number;
  maxDepth: number;
  nextEventId: number;
}

export interface StructureDescriptors {
  macro: string[];
  meso: string[];
  micro: string[];
}

export interface InformationState {
  density: number;
  memoryLoad: number;
  exchanged: number;
}

export interface AudioState {
  tension: number;
  harmony: number;
  density: number;
  ambience: number;
  layers: Record<string, number>;
  muted: boolean;
  volume: number;
}

export interface NarrativeState {
  actIndex: number;
  actId: string;
  actElapsed: number;
  completedKeyEvents: string[];
  pendingBranch: string | null;
  stage: string;
  actTimeout: number;
}

export interface AudienceState {
  decision: string | null;
  decisionHistory: DecisionRecord[];
  mode: 'cinema' | 'laboratory';
}

export interface MetaState {
  seed: string;
  configVersion: string;
  step: number;
  ended: boolean;
  endingId: string | null;
  endingReason: string[];
  branchId: string | null;
}

export interface WorldState {
  meta: MetaState;
  space: SpaceState;
  energy: EnergyState;
  matter: MatterState;
  life: LifeState;
  character: CharacterState;
  causality: CausalityState;
  information: InformationState;
  emotion: EmotionVector;
  emotionHistory: EmotionVector[];
  camera: CameraState;
  audio: AudioState;
  narrative: NarrativeState;
  audience: AudienceState;
  structure: StructureDescriptors;
}

export const EMOTION_KEYS: EmotionKey[] = [
  'curiosity',
  'tension',
  'wonder',
  'fear',
  'hope',
  'grief',
  'resolve',
  'acceptance',
];

export function zeroEmotion(): EmotionVector {
  return {
    curiosity: 0,
    tension: 0,
    wonder: 0,
    fear: 0,
    hope: 0,
    grief: 0,
    resolve: 0,
    acceptance: 0,
  };
}

export function vec3(x = 0, y = 0, z = 0): Vec3 {
  return { x, y, z };
}

/** Configuration consumed by engines; populated from config/defaults.ts. */
export interface WorldConfig {
  seed: string;
  configVersion: string;
  // Genesis / space parameters
  initialEnergyDensity: number;
  matterDistribution: number;
  spatialScale: number;
  timeStability: number;
  entropyGrowth: number;
  gravity: number;
  infoDensity: number;
  lifeProbability: number;
  causalGraphComplexity: number;
  vacuumFluctuation: number;
  // Physics
  bodyCount: number;
  softeningEps: number;
  fixedTimestep: number;
  // Energy
  nodeCount: number;
  energyDecay: number;
  // Causality
  maxPropagationDepth: number;
  maxFeedbackRounds: number;
  causalDelayScale: number;
  // Life
  organismCount: number;
  lifeMutationRate: number;
  lifeEnergyNeed: number;
  cooperationBias: number;
  // Character
  characterInterventionAbility: number;
  // Narrative
  minActDuration: number;
  actTimeout: number;
  // Interaction (lab mode sliders map onto these)
  causalPropagationSpeed: number;
  graphDensity: number;
  spatialStability: number;
  // Performance
  quality: 'ultra' | 'high' | 'medium' | 'low';
  pixelRatio: number;
  particleCount: number;
  nebulaSteps: number;
  lifeUpdateFrequency: number;
  nonCoreCount: number;
  farDetail: number;
}

export function createWorldState(seed: string, configVersion: string): WorldState {
  return {
    meta: {
      seed,
      configVersion,
      step: 0,
      ended: false,
      endingId: null,
      endingReason: [],
      branchId: null,
    },
    space: {
      scale: 1,
      stability: 1,
      density: 0,
      disturbance: 0,
      bounds: 12,
      gravity: 1,
      entropyGrowth: 0,
      infoDensity: 0,
      lifeProbability: 0,
      causalComplexity: 0,
      vacuumFluctuation: 0,
    },
    energy: {
      nodes: [],
      totalReserve: 0,
      input: 0,
      output: 0,
      decay: 0,
      balance: 0,
      overloadCount: 0,
      thresholdFired: false,
    },
    matter: {
      bodies: [],
      count: 0,
      totalMass: 0,
      localDensity: 0,
    },
    life: {
      organisms: [],
      count: 0,
      networkSize: 0,
      energyConsumed: 0,
      cooperation: 0,
      diversity: 0,
      avgAdaptability: 0,
    },
    character: {
      id: 'weaver',
      name: '织因者',
      position: vec3(0, 0, 0),
      velocity: vec3(0, 0, 0),
      curiosity: 0.2,
      fear: 0.1,
      attachment: 0.2,
      resolve: 0.3,
      grief: 0,
      acceptance: 0,
      energyAvailable: 1,
      interventionCost: 0.2,
      breath: 0,
      centerLag: 0,
      perceptionAnomaly: 0,
      moved: false,
    },
    causality: {
      events: [],
      activeThreads: 0,
      overload: 0,
      maxDepth: 8,
      nextEventId: 1,
    },
    information: { density: 0, memoryLoad: 0, exchanged: 0 },
    emotion: zeroEmotion(),
    emotionHistory: [],
    camera: {
      shotType: 'extreme-wide',
      position: vec3(0, 2, 10),
      target: vec3(0, 0, 0),
      velocity: vec3(0, 0, 0),
      focalLength: 24,
      continuity: 0,
      preferredClass: 'wide',
      shotStartedAt: 0,
      transition: 'cut',
      colorStrategy: 'palette-A',
      lightingStrategy: 'low-key',
    },
    audio: {
      tension: 0,
      harmony: 0.5,
      density: 0.2,
      ambience: 0.3,
      layers: {},
      muted: false,
      volume: 0.8,
    },
    narrative: {
      actIndex: 0,
      actId: 'act-1',
      actElapsed: 0,
      completedKeyEvents: [],
      pendingBranch: null,
      stage: 'entering',
      actTimeout: 0,
    },
    audience: {
      decision: null,
      decisionHistory: [],
      mode: 'cinema',
    },
    structure: { macro: [], meso: [], micro: [] },
  };
}
