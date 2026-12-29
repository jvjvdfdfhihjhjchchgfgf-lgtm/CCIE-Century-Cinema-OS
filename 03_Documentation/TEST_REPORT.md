# Test Report

## 1. Environment

- Node v22.24.0, npm 10.9.9
- Vitest 2.1.9, TypeScript 5.6.3, Vite 5.4.21, Three.js 0.169
- Test environment: Vitest **node**; no DOM or WebGL imports in test files.
- Commands: `npm test` (`vitest run`), `npm run build` (`tsc -b --noEmit && vite build`).

## 2. Final summary

```
 Test Files  11 passed (11)
      Tests  27 passed (27)
```

Build: `tsc -b --noEmit && vite build` exits 0; production bundle emitted
successfully. File `tests/export/export-artifacts.test.ts` generates the
reproducible JSON artifacts under `artifacts/`; the remaining 10 files are
pure node-environment unit/integration tests (26 tests).

## 3. Coverage by file

| Test file | Tests | Focus |
|---|---|---|
| SeededRandom.test.ts | 3 | Same seed → identical sequence; state restore continues sequence |
| Clock.test.ts | 3 | Pause freezes advance; scale multiplies advance; snapshot/restore |
| EnergyEngine.test.ts | 2 | `E_next = E + in − out − decay`; parameter sweep stays finite, no NaN/Infinity |
| CausalityEngine.test.ts | 4 | Descendant propagation; depth cap; cycle guard; dedup |
| Snapshot.test.ts | 2 | Snapshot restores RNG + clock + state; restored state reproduces next steps |
| Decision.test.ts | 3 | A decision changes energy/life/character/stability measurably |
| Ending.test.ts | 3 | Ending derives from history/state; differs across Act-5 choices; reason traces causal events |
| Emotion.test.ts | 2 | Damping/inertia under constant stimulus; no instant 0→1 jump |
| RegistryToggle.test.ts | 3 | Disabled energy/causal/life algorithm changes observable metric vs enabled |
| IntegrationChain.test.ts | 1 | Causal event → character state → director preferred shot class (state level only) |
| export/export-artifacts.test.ts | 1 | Writes sample run, registry JSON and causal-chain JSON from a real Simulator run |

## 4. Requirement mapping

| Prompt requirement | Test |
|---|---|
| 1. PRNG reproducibility + restore | SeededRandom.test.ts |
| 2. Energy law, finite sweep | EnergyEngine.test.ts |
| 3. Propagation, depth cap, cycle guard, dedup | CausalityEngine.test.ts |
| 4. Pause freeze; scale advance | Clock.test.ts |
| 5. Snapshot restores RNG/clock; same next steps | Snapshot.test.ts |
| 6. Decision changes measurable world state | Decision.test.ts |
| 7. History-based ending, diverges by choice, causal reason trace | Ending.test.ts |
| 8. Over-threshold event alters character state | CausalityEngine.test.ts + IntegrationChain.test.ts |
| 9. Emotion damping/inertia, no instant jump | Emotion.test.ts |
| 10. Registry disable changes observable metric | RegistryToggle.test.ts |
| Integration: causal → character → shot class | IntegrationChain.test.ts |

## 5. Skipped / not verified in node-only tests

- Browser rendering: WebGL2 scene, materials, camera motion and act visuals
  were checked in a headless Chromium smoke run (section 6), but no visual
  regression, pixel-diff or screenshot assertion runs inside Vitest.
- Web Audio: AudioContext, layer envelopes, panning, reverb approximation —
  not exercised in node tests; audio starts only after a user gesture in the
  app.
- HUD layout, responsive panels, keyboard shortcuts, lab slider binding in the
  DOM — not asserted by Vitest; bindings wire slider values into `WorldConfig`
  in `InteractionController` (state level covered indirectly by config tests).
- Replay branch-from-decision-point UI: metric comparison logic covered by
  `ReplayEngine`; timeline branch capture/restore relies on `StateStore`.
- Gray-Scott reaction-diffusion, ray-marching SDF, scattering, caustics,
  refraction, interference and dispersion shaders are not implemented; the
  implemented procedural mechanisms are listed in PROJECT_STATUS.md.

No test is skipped (`it.skip`/`describe.skip`); unimplemented browser-side
features are listed above rather than faked by passing tests.

## 6. Headless browser smoke verification

- Browser: Chromium 146.0.7680.31, headless `--headless=new`, SwiftShader
  ANGLE software GL (`--enable-unsafe-swiftshader --use-gl=angle`).
- Server: `vite preview` serving the production build on `http://localhost:4173`.
- Captured screenshots under `screenshots/`:
  - `01-start.png` — start screen with Enter gesture gate.
  - `02-cinema-act1.png` — cinema mode, Act 1 live simulation (metrics, causal
    stream, Weaver state populated; procedural nebula, Weaver core + fibers,
    matter/energy/life point clouds and causal threads visible).
  - `03-laboratory.png` — laboratory mode with all nine bound parameter sliders.
  - `04-act2.png`, `05-act3.png`, `06-act4.png`, `07-act5.png`, `08-act6.png` —
    per-act scene groups. These are forced with the internal debug query
    parameter `?act=<0..5>` for scene capture; they render the act's scene
    group and HUD state, but were not reached through narrative time progression
    in this headless run.
  - `07-act5.png` — Act-5 choice panel with paths A / B / C.
  - `09-mobile.png` — 390×800 narrow layout.
- Verified: page loads, bundle parses, WebGL2 context initializes (non-empty
  procedural scene renders), HUD panels populate from simulator metrics, lab
  sliders and choice buttons are present, production bundle serves without a
  missing-asset 404 for its local chunk.
- Not verified in this environment:
  - Runtime JavaScript console errors were not captured via CDP (headless CLI
    screenshot only); no console log dump was recorded.
  - Web Audio runtime behavior (context start, envelopes, panning, reverb
    approximation) was not exercised; audio starts only after a user gesture.
  - Narrative act-to-act transitions under real time flow, camera trajectory
    motion, hover/focus states and the snapshot save/load click path were not
    driven end-to-end by automation.
  - Frame-rate / FPS profiling on the 4-CPU target was not measured; the
    PerformanceEngine quality adaptation runs on measured frame times at
    runtime, but no benchmark log was produced.
  - Mobile layout: side panels fit in two columns at narrow width; long panel
    titles may still clip, and fine-grained mobile polish remains incomplete.
