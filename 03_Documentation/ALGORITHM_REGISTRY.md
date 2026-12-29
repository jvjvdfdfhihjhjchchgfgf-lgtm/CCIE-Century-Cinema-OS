# Algorithm Registry

## 1. Entry schema

`src/engines/registry/AlgorithmRegistry.ts` registers each engine as an
`AlgorithmEntry`:

```ts
{
  id, name, version, category, description,
  inputs, outputs, dependencies, parameters, constraints,
  updateRate, performanceCost, enabled, testCases
}
```

Operations: `register`, `get`, `list`, `isEnabled`, `enable`, `disable`,
`updateParams`, `getParams`, `check(orderedIds)` (dependency / conflict /
order check), `performanceStats`, `describe`, `clear`.

## 2. Registered engines (11 entries)

The Simulator registers the following pipeline engines with the registry; these
are the entries present in `artifacts/algorithm_registry/registry.json`.

| id | category | observable output |
|---|---|---|
| genesis | initialization | matter bodies, energy nodes, macro/meso/micro descriptors |
| physics | dynamics | body positions, velocities, density, merges |
| energy | field dynamics | node reserves, exchanges, overload events |
| causality | propagation | event graph, state-change threads, descendant firing |
| temporal | time control | clock scale, slow-motion near final acts |
| life | ecology | organism count, network size, cooperation, diversity |
| character | agent | Weaver state vector, position lag, perception anomaly |
| emotion | affect | 8-dim emotion vector, history, normalized getters |
| narrative | structure | current act, key-event completion, act transitions |
| director | staging | shot type, focal length, camera target, transition |
| arbitration | governance | clamped stability, disturbance, emotion, reserves |

`memory`, `ending`, `replay` and `performance` exist as supporting engines in
the pipeline/state layer but are not registered as toggleable registry entries.

## 3. Toggle semantics

Disabling an entry removes its update contribution. The change must be
observable: for example disabling `energy` freezes reserve exchange; disabling
`life` stops organism reproduction and energy drain; disabling `causality`
stops descendant propagation. Verified in `RegistryToggle.test.ts`.

## 4. Experiment combinations A–E

Defined in `src/engines/registry/ExperimentCombinations.ts`.

| Combo | Engines | Observable output | Tunable params | Test case |
|---|---|---|---|---|
| A | genesis, energy, physics, director, procedural visuals | energy reserve balance, spatial density, shot relevance | gravity, initial energy, entropy growth | energy law sweep stays finite |
| B | causality, temporal, narrative, arbitration | propagated event count, active threads, act progression | causal propagation speed, graph density, delay | depth cap and cycle guard |
| C | life, energy, character, physics | life count, network size, energy consumption, diversity | mutation rate, life probability, adaptability | life drains shared field and feeds back |
| D | emotion, director, camera spline state, audio cues | emotion vector trajectory, preferred shot class, audio layer density | emotion damping, stimulus weight, pacing | no instant 0→1 emotion jump |
| E | memory, state store, interaction, replay, ending | snapshot restore, decision branching, timeline deltas, ending record | intervention ability, decision history length | restored snapshot reproduces next steps |

## 5. Adding an algorithm

1. Implement `SimulationEngine` in `src/engines/<group>/`.
2. Register an entry with inputs, outputs, dependencies, parameters and cost.
3. Add a test case that asserts an observable metric changes when enabled vs
   disabled.
4. Wire it into the Simulator pipeline order; list dependencies so `check`
   validates ordering.
