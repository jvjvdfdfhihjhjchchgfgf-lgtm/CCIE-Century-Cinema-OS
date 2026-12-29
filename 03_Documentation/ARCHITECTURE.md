# Architecture — CCIE 《万物归零之前：因果电影实验室 V2.0》

## 1. Goal

A real-time causal cinematic simulation: a seeded universe evolves through six
narrative acts; causal events propagate through energy, matter, life, character
and emotion; the director scores camera shots; an ending is derived from the
accumulated history rather than the last button press.

## 2. Layered layout

```
src/app            Bootstrap, frame loop, browser wiring (App.ts)
src/ui             Panels, controls, laboratory sliders (Hud.ts)
src/rendering     Three.js scene graph, procedural GLSL materials
src/scenes         Per-act main visual groups and descriptors
src/audio          Web Audio generative soundtrack
src/engines        Simulation engines (pure state + bus events)
src/core           WorldState, EventBus, SimulationClock, SeededRandom,
                   StateStore, Simulator pipeline
src/config         Default parameters, quality presets, palettes, focal map
src/utils          Formatting helpers
tests/unit         Vitest node-environment tests (no DOM / WebGL imports)
```

## 3. Unified state

`src/core/WorldState.ts` defines one `WorldState` object covering time, space,
energy, matter, life, character, causality, information, emotion, camera, audio,
narrative and audience decision. Engines mutate only their sections and
communicate through the typed `EventBus`.

The update law is:

```
S(t+1) = F(S(t), P, C, E, L, N, D, U)
```

- `P` parameters (WorldConfig), `C` character, `E` energy, `L` life,
  `N` narrative, `D` decision, `U` audience/UI input.
- The ordered pipeline lives in `src/core/Simulator.ts`:
  arbitration → genesis → temporal → physics → energy → causality → life →
  character → emotion → narrative → director.

## 4. Core services

| Service | File | Responsibility |
|---|---|---|
| EventBus | `core/EventBus.ts` | Typed pub/sub, subscription ids, per-listener error isolation |
| SimulationClock | `core/SimulationClock.ts` | Five time layers, pause/resume, scale, snapshot/restore |
| SeededRandom | `core/SeededRandom.ts` | Hash-seeded mulberry32, state get/set for snapshots |
| StateStore | `core/StateStore.ts` | Deep-cloned snapshots: state, RNG, clock, config, event log |
| Simulator | `core/Simulator.ts` | Context bundle, pipeline, registry wiring, ending evaluation |

## 5. Engine contract

Every engine implements `SimulationEngine { id, update(ctx, dt) }` where
`EngineContext` bundles state, RNG, clock, bus, config and registry. Engines
check `registry.isEnabled(id)` before mutating their world section, so a
registry toggle changes an observable metric.

## 6. Reproducibility

Same seed + same parameter config + same ordered decision sequence rebuilds the
same simulated history:

1. Seed hashes to a fixed RNG state.
2. Genesis consumes RNG in a fixed order; all random trials route through it.
3. Snapshots persist RNG state, clock, config version and event log.
4. Restore reproduces the following steps (verified in `Snapshot.test.ts`).

## 7. Browser / node separation

Core simulation and tests run under Vitest node env without DOM or WebGL
imports. Renderer, audio and UI are imported only by `src/app/App.ts` and
`src/main.ts`.

## 8. Arbitration ownership

Camera, global time and final exposure have a single owner: director writes
camera state, clock owns global time, renderer owns final exposure. The
arbitration layer clamps state sections and enforces consistency; no second
module writes those owners directly.
