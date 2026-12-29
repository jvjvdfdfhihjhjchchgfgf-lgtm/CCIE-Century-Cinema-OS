# Project Status — CCIE Century Cinema OS

Root: `/home/user/Doubao/chats/38457235770035202/CCIE_Century_Cinema_OS`

## 1. Startup commands

```bash
npm install
npm test          # Vitest node run
npm run build     # strict type-check + production bundle
npm run dev       # dev server port 5173
npm run preview   # production bundle port 4173
```

## 2. Completed modules

### Core (`src/core`)
- `WorldState.ts` — unified state: time, space, energy, matter, life, character,
  causality, information, emotion, camera, audio, narrative, audience decision.
- `EventBus.ts` — typed pub/sub, numeric subscription ids, per-listener error
  isolation, event logging.
- `SimulationClock.ts` — real / simulation / narrative / subjective / causal
  layers; pause, resume, scale clamp, advance, snapshot/restore.
- `SeededRandom.ts` — hash-seeded mulberry32; state get/set; reproducible
  sequence; clone.
- `StateStore.ts` — deep-cloned snapshots: state, RNG, clock, config, event log.
- `Simulator.ts` — ordered pipeline, context bundle, registry wiring, decision
  handling, snapshot/restore, timeline comparison, experiment export.

### Engines (`src/engines`)
| Engine | Status |
|---|---|
| genesis | Seeded matter bodies, energy nodes, macro/meso/micro descriptors |
| physics | Softened gravity F = G m1m2/(r²+eps), spatial grid bucketing, repulsion, merge, boundary reflection, local density |
| energy | `E_next = E + in − out − decay`, pairwise exchange, threshold overload event, finite guard |
| causality | Chain, multi-cause, multi-effect, delayed, conditional, probabilistic, threshold, feedback, decision causation; depth cap, dedup, thread cap, cycle guard, feedback round cap |
| temporal | Shared clock control; slow motion near final acts |
| life | Boids flocking + cellular occupancy + evolutionary mutation; energy drain and feedback; count/network/cooperation/diversity metrics |
| character | Weaver state vector; inertial movement, breathing, center-of-mass lag, perception anomaly; intervention spends energy |
| emotion | 8-dim vector in [0,1]; response damping, inertia, decay, history memory; no instant jumps |
| narrative | Six acts with entry/exit conditions, key events, timeout fallback, emotion targets, shot/audio/visual strategies |
| director | Scored candidate selection; weights, duration bounds, repeat penalty, continuity, focal map |
| arbitration | P0–P8 priorities; clamping, state lock, consistency enforcement |
| memory | State summaries and metric snapshots |
| ending | Eight candidate endings derived from accumulated state/history; causal event trace; Act-5 choice modifiers |
| replay | Timeline deltas: energy, life, network, graph, stability, character, ending |
| performance | Ultra/High/Medium/Low; frame-time measured auto selection; budget factors |
| interaction | Lab sliders bound to WorldConfig; Act-5 paths A/B/C mutation; decision history |
| registry | Algorithm entry schema, enable/disable/params/check/perf stats; combinations A–E |

### Browser modules (`src/rendering`, `src/scenes`, `src/audio`, `src/ui`, `src/app`)
- Procedural GLSL background (FBM noise, domain warp, Fresnel, volumetric bands,
  procedural emission, spectral interpolation) and glass-core Fresnel shader.
- WebGL2 renderer with fallback message; matter/energy/life point clouds, causal
  thread segments, Weaver group; per-act scene group swap.
- Web Audio layers: drone, ambient, theme, causal, crisis, ending; noise,
  delay-feedback reverb approximation, envelopes, panning; gesture-gated start;
  mute, volume, pause/resume, visibility handling.
- HUD: top bar, world-state panel, causal/character panel, bottom timeline and
  controls, lab sliders, Act-5 choice panel, keyboard shortcuts.
- App boot flow: capability detection → quality → registry → rules → seed →
  state → bus → causal network → time → director → camera → audio (gesture) →
  start screen.

### Tests (`tests/unit`, `tests/export`)
11 files, 27 tests; 26 are pure node unit/integration tests, 1 generates the
JSON artifacts under `artifacts/`. See `docs/TEST_REPORT.md`.

## 3. Simplified or unimplemented features

- **Physics**: artistic approximate model (softened gravity, grid bucketing,
  simple merge), not a precise cosmology or N-body simulation.
- **Life algorithms**: Boids and evolutionary mutation are implemented; the
  cellular automaton is a coarse occupancy grid; Gray-Scott reaction-diffusion
  field is approximated rather than solved on a PDE grid.
- **Procedural shaders implemented**: FBM, domain warping, Fresnel, volumetric
  density bands, procedural emission, spectral color interpolation, CPU flow
  drift. Not implemented: ray-marching/SDF approximation, scattering, caustics,
  refraction, interference pattern, chromatic dispersion, curl noise texture.
- **Camera trajectories**: shot scoring and smooth state-level targeting are
  implemented; full Bezier/Catmull-Rom spline evaluation and quaternion
  rotation curves are simplified to smooth damping in the renderer.
- **Audio reverb**: feedback-delay approximation; no convolution impulse
  response.
- **Replay branch UI**: metric-level timeline comparison and snapshot/restore are
  implemented; interactive branch-from-decision-point browser UI is wired to
  snapshot load but not a dedicated scrubber timeline. `Simulator.compareWith`
  compares energy, life count/network, graph threads, character state, stability
  and ending between two Simulator instances at the engine level.
- **WebGL fallback**: renderer requests a `webgl2` context and shows a fallback
  message when it is unavailable; a WebGL1 context layer was not implemented.
- **WebGPU**: optional only; renderer targets WebGL2.
- Browser visual regression, FPS profiling and CDP console-error capture are
  not automated; the headless smoke run and screenshots are listed in
  `docs/TEST_REPORT.md` section 6.

## 4. Test execution and results

```
Test Files  11 passed (11)
Tests       27 passed (27)
```

`npm run build`: `tsc -b --noEmit && vite build` exits 0.
No skipped tests; no failing tests recorded. A headless Chromium smoke run
loaded the production bundle and captured the screenshots listed in
`docs/TEST_REPORT.md` section 6.

## 5. Current errors

Type-check, test runner and production build report no errors at the last run.
Headless screenshots render a non-empty WebGL scene. Not verified (do not treat
as passed): CDP console errors, Web Audio runtime behavior, real-time act
transitions under narrative progression, camera motion quality, FPS profiling,
and click-driven snapshot/restore in the DOM.

## 6. Next steps

1. Drive act transitions and the Act-5 choice flow end-to-end with automation;
   capture console errors via CDP.
2. Add spline trajectory evaluation (Bezier/Catmull-Rom) between director shots.
3. Extend life ecology toward a real Gray-Scott reaction-diffusion field.
4. Add lab panel graph visualization for causal threads and energy/emotion
   curves rendered from exported metrics.
5. Performance profiling: particle caps, life update frequency under measured
   frame times on the 4-CPU target.

## 7. File path index

- Core: `src/core/`
- Engines: `src/engines/<group>/`
- Config: `src/config/defaults.ts`
- Rendering: `src/rendering/`
- Scenes: `src/scenes/ActScenes.ts`
- Audio: `src/audio/AudioEngine.ts`
- UI: `src/ui/Hud.ts`
- App: `src/app/App.ts`, `src/main.ts`
- Tests: `tests/unit/*.test.ts`, `tests/helpers.ts`
- Docs: `docs/`
- Sample data: `src/data/sample-experiment.json`
