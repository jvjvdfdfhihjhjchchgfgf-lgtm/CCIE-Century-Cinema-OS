# Director Rules

## 1. Inputs and outputs

`src/engines/director/DirectorEngine.ts` reads world state, causal events,
character state, emotion, current narrative stage, previous shot, audience
decision and performance budget. It outputs: shot type, camera position,
target, focal length, composition weights, trajectory hint, shot duration,
transition, color strategy, lighting strategy, audio cue and narrative cue.

## 2. Shot score

```
ShotScore =
  NarrativeRelevance · 0.25
+ EmotionalFit      · 0.20
+ VisualClarity     · 0.20
+ CompositionQuality· 0.15
+ Continuity        · 0.15
+ Novelty           · 0.05
− RedundancyPenalty
− MotionDiscomfortPenalty
− PerformancePenalty
```

Weights are configurable in the engine constants. Candidates are scored and
the argmax is chosen; switching is not random.

## 3. Constraints

- Minimum shot duration `MIN_SHOT_DURATION = 1.2`s; maximum `MAX_SHOT_DURATION = 8`s.
- Repeat penalty lowers a shot recently used.
- Subject visibility: target keeps the Weaver / act subject in frame.
- Continuity: camera position and target smooth-damp toward the new shot.
- Key-event priority: active causal events raise narrative relevance.
- Pacing follows the current act strategy and emotion curve.

## 4. Focal length mapping

Focal lengths `14 / 24 / 35 / 50 / 85 / 135` mm map to shot families in
`config/defaults.ts` (`FOCAL_BY_SHOT`). Distance bands per shot family are in
`DISTANCE_BY_SHOT`; mood mapping in `SHOT_MOOD`.

## 5. Shot families supported at state level

Extreme wide, wide, medium, close-up, overhead, low angle, high angle,
tracking, dolly in, dolly out, orbit, crane, fly-through, reveal, POV, time
freeze, vertigo, cosmic scale transition.

## 6. Ownership

The director is the single writer of camera state. The renderer smooths and
renders; it does not choose shot type.
