/**
 * SimulationClock — the single time controller for the whole world.
 *
 * Five time layers:
 *  - realTime      : wall-clock seconds accumulated by the host (presentation only)
 *  - simTime       : simulation physics / matter / energy advance
 *  - narrativeTime : act pacing and story progression
 *  - subjectiveTime: character/perception time (stretches during slow motion)
 *  - causalTime    : causal-chain propagation time (delayed events scheduled here)
 *
 * All slow-motion, speed-up and freeze perturbations originate from this one
 * controller; engines must not spawn independent timers.
 */

export interface ClockSnapshot {
  realTime: number;
  simTime: number;
  narrativeTime: number;
  subjectiveTime: number;
  causalTime: number;
  paused: boolean;
  scale: number;
}

export class SimulationClock {
  realTime = 0;
  simTime = 0;
  narrativeTime = 0;
  subjectiveTime = 0;
  causalTime = 0;
  paused = false;
  scale = 1;

  /** Advance every driven layer by real delta seconds. */
  advance(dtReal: number): void {
    this.realTime += Math.max(0, dtReal);
    if (this.paused) return;
    const d = Math.max(0, dtReal) * this.scale;
    this.simTime += d;
    this.narrativeTime += d;
    this.subjectiveTime += d;
    this.causalTime += d;
  }

  pause(): void {
    this.paused = true;
  }

  resume(): void {
    this.paused = false;
  }

  setScale(scale: number): void {
    this.scale = Math.min(8, Math.max(0, scale));
  }

  /** Advance only the causal layer by its own scheduled delta. */
  advanceCausal(dt: number): void {
    if (!this.paused) this.causalTime += Math.max(0, dt) * this.scale;
  }

  snapshot(): ClockSnapshot {
    return {
      realTime: this.realTime,
      simTime: this.simTime,
      narrativeTime: this.narrativeTime,
      subjectiveTime: this.subjectiveTime,
      causalTime: this.causalTime,
      paused: this.paused,
      scale: this.scale,
    };
  }

  restore(snapshot: ClockSnapshot): void {
    this.realTime = snapshot.realTime;
    this.simTime = snapshot.simTime;
    this.narrativeTime = snapshot.narrativeTime;
    this.subjectiveTime = snapshot.subjectiveTime;
    this.causalTime = snapshot.causalTime;
    this.paused = snapshot.paused;
    this.scale = snapshot.scale;
  }
}
