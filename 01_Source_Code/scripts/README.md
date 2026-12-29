# scripts

Artifact generation does not use a standalone Node script: the toolchain here
runs TypeScript ESM under Vitest, so reproducible JSON exports are produced by

```bash
npm test
```

which executes `tests/export/export-artifacts.test.ts` and writes:

- `artifacts/experiment_data/` — sample run, default config
- `artifacts/algorithm_registry/` — registry snapshot
- `artifacts/causal_examples/` — causal chain examples

No remote script or compiled binary is required.
