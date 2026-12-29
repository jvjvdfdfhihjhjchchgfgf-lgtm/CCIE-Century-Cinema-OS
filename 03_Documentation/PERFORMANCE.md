# Performance

## 1. Quality levels

`src/engines/performance/PerformanceEngine.ts` and `config/defaults.ts`
(`QUALITY_PRESETS`): Ultra, High, Medium, Low.

| Factor | Ultra | High | Medium | Low |
|---|---|---|---|---|
| Pixel ratio | device ratio | min(dpr, 1.75) | min(dpr, 1.25) | 1.0 |
| Particle cap | 1200 | 900 | 600 | 300 |
| Life update frequency | every frame | every frame | every 2nd | every 3rd |
| Non-core object count | full | reduced | low | minimal |
| Far detail level | full | clipped | clipped | minimal |

## 2. Auto selection

The engine records frame times, computes average frame time and long-frame
ratio, and picks a level automatically. `adaptationFactor` scales budget
factors; level can also be fixed by user choice in the lab panel.

## 3. Downgrade invariants

Quality reduction must not change the core plot outcome:

- Weaver core, key causal events, subject composition and narrative
  continuity remain preserved.
- Downscaling affects particle count, detail sampling and update frequency,
  not state transition rules, causal firing or ending evaluation.

## 4. Budget hooks

Renderer caps matter/energy/life points and thread segments by level; life
engine updates organisms at the configured frequency; non-core decorative
objects are clipped first.
