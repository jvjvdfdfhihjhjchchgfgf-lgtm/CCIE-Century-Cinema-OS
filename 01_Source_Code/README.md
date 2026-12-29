# CCIE 《万物归零之前：因果电影实验室 V2.0》

A real-time seeded cinematic simulation: a universe evolves through six acts,
causal events propagate across energy, matter, life, character and emotion, the
director scores camera shots, and the ending is derived from accumulated
history rather than the last button press.

## Architecture overview

```
src/app            Bootstrap and frame loop
src/ui             Panels and laboratory controls
src/rendering     Three.js scene graph + procedural GLSL materials
src/scenes         Per-act main visual groups
src/audio          Web Audio generative soundtrack
src/engines        Simulation engines (pure state + bus events)
src/core           WorldState, EventBus, Clock, SeededRandom, StateStore, Simulator
src/config         Default parameters, quality presets, palettes, focal map
src/utils          Formatting helpers
tests/unit         Vitest node-environment tests
```

The update law: `S(t+1) = F(S(t), P, C, E, L, N, D, U)`, executed as an
ordered pipeline in `src/core/Simulator.ts`. Details in
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Environment requirements

- Node.js 22.x, npm 10.x
- No remote image, video, font, audio or API dependencies; fully offline.
- Browser target: WebGL2 with a graceful fallback message; WebGPU optional and
  unused.

## Install

```bash
npm install
```

## Commands

| Command | Action |
|---|---|
| `npm run dev` | Start Vite dev server on port 5173 |
| `npm run build` | Type-check strict (`tsc -b --noEmit`) then production bundle |
| `npm run preview` | Serve production bundle on port 4173 |
| `npm test` | Run Vitest once (node environment) |
| `npm run test:watch` | Vitest watch mode |
| `npm run typecheck` | Strict TypeScript check only |

## Modes

### Cinema Mode
Auto-plays the full film. The viewer watches and chooses at key narrative
nodes; engineering panels are hidden.

### Laboratory Mode
Adjustable parameters bound to real simulation logic: gravity strength,
initial energy, entropy growth rate, time flow, life mutation rate, causal
propagation speed, graph density, spatial stability, character intervention
ability. Implemented UI actions: start/resume, pause, reset, save snapshot,
load snapshot, mute, export experiment data (JSON). Timeline branch and
metric comparison exist at the engine level (`Simulator.compareWith`,
`ReplayEngine`) over snapshot-restored Simulator instances; a dedicated
branch-scrubber control panel is not built. The PRNG seed is fixed per
Simulator instance (constructor/config) and is not exposed as a slider.

Internal debug query parameters (not part of the normal cinema flow):
`?autostart=1` skips the start gesture screen for smoke capture, `?lab=1`
opens laboratory mode, `?act=0..5` forces a scene group for screenshot
capture.

## Algorithm combinations A–E

See [docs/ALGORITHM_REGISTRY.md](docs/ALGORITHM_REGISTRY.md):

- **A** FBM + domain warping + energy field + cinematic lighting
- **B** Causal graph + event propagation + temporal delay + narrative
- **C** Reaction diffusion / boids + energy consumption + evolutionary selection
- **D** Emotion vector + shot scoring + camera spline state + audio modulation
- **E** World memory + snapshot + decision branching + counterfactual simulation

## Adding an algorithm

1. Implement `SimulationEngine` in `src/engines/<group>/`.
2. Register an `AlgorithmEntry` with inputs, outputs, dependencies, parameters
   and performance cost.
3. Add a test asserting an observable metric changes when enabled vs disabled.
4. Add it to the Simulator pipeline order; `check` validates dependencies and
   ordering.

## Key parameters

| Config field | Meaning |
|---|---|
| `seed` | Reproducible PRNG seed |
| `initialEnergyDensity` | Starting energy reserve level |
| `gravity` | Softened gravitational strength factor |
| `entropyGrowth` | Entropy accumulation rate |
| `lifeProbability` | Chance of life emergence when conditions allow |
| `lifeMutationRate` | Reproduction mutation rate |
| `causalPropagationSpeed` | Event propagation timing multiplier |
| `graphDensity` | Causal graph connection density |
| `spatialStability` | Base spatial stability before disturbance |
| `characterInterventionAbility` | Cost/ability weight for Weaver intervention |
| `quality` | Ultra / High / Medium / Low performance preset |

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Algorithm Registry](docs/ALGORITHM_REGISTRY.md)
- [Causal Rules](docs/CAUSAL_RULES.md)
- [Director Rules](docs/DIRECTOR_RULES.md)
- [Narrative Design](docs/NARRATIVE_DESIGN.md)
- [Performance](docs/PERFORMANCE.md)
- [Test Report](docs/TEST_REPORT.md)
- [Project Status](PROJECT_STATUS.md)

## Known limitations

See `PROJECT_STATUS.md`. Physics is an artistic approximate model, not a
cosmology simulation. Browser rendering and audio are not exercised by the
node test suite; a headless Chromium smoke run and its screenshots are listed
in `docs/TEST_REPORT.md` section 6.

## Test and artifact output

- `npm test` runs the Vitest suite (11 files, 27 tests) and regenerates the
  JSON artifacts under `artifacts/` (sample run, default config, registry,
  causal chains).
- `artifacts/experiment_data/sample-run.json` contains one run per Act-5
  choice with ending, metrics and decision history for comparison.
