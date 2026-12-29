# Causal Rules

## 1. Graph node

A causal event node (`src/engines/causality/CausalityEngine.ts`):

```ts
{
  id: string;            // unique event id, monotonic
  type: string;          // e.g. energy:overload, decision:choice
  timestamp: number;      // sim time at creation
  source: string;        // originating engine or actor
  parents: string[];      // parent event ids
  effects: string[];      // child event ids
  magnitude: number;
  probability: number;    // probabilistic causation
  delay: number;          // sim-time delay before firing
  stateChanges: StateChange[];
  fired: boolean;
  depth: number;
  feedbackRound: number;
}
```

## 2. Supported causation patterns

- **Causal chain** — parent fires, child scheduled, descendant fires next.
- **Multi-cause, one effect** — effect node lists several parents; fires when
  required parents have fired.
- **One cause, multi-effect** — one parent emits several children.
- **Delayed** — node fires after `delay` sim time elapses.
- **Conditional** — `probability` gate evaluated at propagation time.
- **Threshold** — overload or reserve threshold triggers the node.
- **Feedback** — child can feed back to an ancestor; rounds are capped.
- **Long-range** — state changes apply across world sections.
- **Decision causation** — audience choices record as decision nodes and mutate
  energy, life, character and stability sections.

## 3. Propagation guards

| Guard | Rule |
|---|---|
| Depth cap | `MAX_DEPTH`; descendants beyond cap are not scheduled |
| Dedup | Signature `type + parents + stateChanges` prevents duplicate nodes |
| Active thread cap | `MAX_ACTIVE_THREADS` protects against overload |
| Cycle guard | Already-fired ancestor in parent chain blocks re-entry |
| Feedback round cap | `MAX_FEEDBACK_ROUNDS` stops infinite feedback loops |
| Overload protection | Bus `causality:overload` emitted when thread cap approached |

## 4. State change application

`applyStateChange` supports prefixes: `space.`, `energy.`, `matter.`,
`life.`, `character.`, `information.`, `emotion.`. Values are clamped and
finite-guarded by arbitration.

## 5. Event recording and ending traceability

Every actually occurred event is recorded in the event log with its id,
source, parents and state changes. The ending engine attaches the causal event
ids that contributed to the final score, so the ending reason traces back to
real occurred events rather than the last button alone.

## 6. Cross-module chain

Energy overload fires a real chain:

```
star overload → spatial disturbance → causality rewire
→ character perception anomaly → director shot change
→ audio tension layer → narrative crisis stage
```

The chain is wired in `Simulator.ts` on bus event `energy:overload`.
