# Quick Start — CCIE 《万物归零之前：因果电影实验室 V2.0》

## 1. Prerequisites

- Node.js 22.x and npm 10.x (developed on Node v22.24.0, npm 10.9.9).
- A browser with WebGL2 support (Chrome/Edge/Firefox/Safari recent versions).
- No network, paid API, remote image/video/font/audio, or online model is
  required after dependencies are installed; the project runs offline.

## 2. Install

```bash
cd 01_Source_Code
npm install
```

## 3. Run

| Goal | Command | Notes |
|---|---|---|
| Development server | `npm run dev` | Vite on `http://localhost:5173` |
| Production build | `npm run build` | Strict `tsc` check, then `vite build` into `dist/` |
| Preview production build | `npm run preview` | Serves `dist/` on `http://localhost:4173` |
| Tests | `npm test` | Vitest node suite; regenerates JSON artifacts under `artifacts/` |
| Type check only | `npm run typecheck` | Strict TypeScript check, no emit |

## 4. First launch

1. `npm run dev` (or build then `npm run preview`).
2. Open the printed localhost address.
3. The start screen appears; click **进入 Enter** to grant the gesture that
   unlocks audio and starts the frame loop.
4. Cinema mode plays the six-act simulation automatically. At Act 5, choose
   path **A 保存宇宙 / B 释放能量 / C 重织因果**; the choice mutates the
   simulated state and continues downstream.
5. Toggle **实验室 Laboratory** to open the parameter sliders. Use
   **存档 Save / 读档 Load** for snapshots; **导出 Export** downloads the
   experiment report JSON (seed, decisions, causal events, metrics, ending).

## 5. Debug parameters (internal smoke capture only)

Append to the URL:

- `?autostart=1` — skip the start gesture screen.
- `?lab=1` — open laboratory mode on load.
- `?act=0` … `?act=5` — force a specific act scene group for capture.

These are not part of the normal cinema flow.

## 6. Reproducibility

The same seed, configuration and ordered decision sequence rebuild the same
simulated history. Snapshot/restore preserves RNG state and clock state; see
`docs/TEST_REPORT.md` and `artifacts/experiment_data/sample-run.json`.

## 7. Project layout

```
src/app         Bootstrap and frame loop
src/core        WorldState, EventBus, Clock, SeededRandom, StateStore, Simulator
src/engines     Simulation engines (pure state + bus events)
src/rendering   Three.js scene graph + procedural materials
src/scenes      Per-act main visual groups
src/audio       Web Audio generative soundtrack
src/ui          HUD panels and laboratory controls
src/config      Default parameters, quality presets, palettes, focal map
tests/unit      Vitest unit/integration tests
tests/export    Artifact generation from a real Simulator run
docs            Architecture, registry, causal/director/narrative/performance notes
artifacts       Generated JSON: sample run, config, registry, causal chains
```

## 8. Troubleshooting

- **Black canvas / "WebGL2 unavailable"**: the browser lacks a usable WebGL2
  context; simulation logic still runs, but the visual scene shows a fallback
  message. Enable hardware acceleration or use another browser.
- **No sound**: audio starts only after the Enter click; check the **静音 Mute**
  button and browser tab audio permission.
- **Build fails on type check**: confirm `npm install` completed; re-run
  `npm run typecheck` to locate the failing file.
- **Slow frame rate**: the PerformanceEngine adapts pixel ratio, particle
  count and update frequency; lower the quality preset in `src/config/defaults.ts`.

## 9. Known gaps

Recorded honestly in `PROJECT_STATUS.md`: physics is an artistic approximate
model; some shader mechanisms and full camera spline curves are simplified;
branch/compare UI is engine-level rather than a scrubber panel; browser audio,
real-time act transitions and FPS profiling were not driven by automation in
the delivered smoke run.
