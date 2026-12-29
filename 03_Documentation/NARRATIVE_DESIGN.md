# Narrative Design

## 1. Six acts

Defined in `src/engines/narrative/NarrativeEngine.ts` (`ACTS`).

| Act | Title | Core event | Character goal | Emotion target |
|---|---|---|---|---|
| 1 | 《无之前 Before Nothing》 | First light in absolute darkness | Awaken curiosity | wonder, curiosity |
| 2 | 《第一道因果 The First Cause》 | Causal threads span cosmos and Weaver | Trace the first cause | curiosity, tension |
| 3 | 《生命的回声 Echoes of Life》 | Luminous life network forms | Protect and understand life | hope, attachment |
| 4 | 《因果崩塌 Collapse of Causality》 | Broken causal structure, collapsing star | Hold resolve through crisis | fear, grief, resolve |
| 5 | 《最后的选择 The Final Choice》 | Three fate paths before the core | Choose the universe's direction | resolve, acceptance |
| 6 | 《万物归零之前 Before Everything Returns to Zero》 | Threshold between dissolution and rebirth | Accept the threshold | acceptance, grief, wonder |

## 2. Act transition conditions

An act advances on:

- minimum narrative duration elapsed, **and**
- completion of the act's key event in world state,

with an act-timeout fallback so the film keeps progressing if a key event does
not fire. Elapsed seconds alone do not advance the act.

## 3. Per-act strategies

Each act records shot strategy, audio strategy and visual strategy, a palette
id (A–F), preferred shot families and emotion targets. Scene-level visuals are
in `src/scenes/ActScenes.ts`.

## 4. Act-5 paths

| Path | Label | State mutation |
|---|---|---|
| A | Preserve existing universe | Stability up, resolve up, reserve preserved, grief low, threads retained |
| B | Release all available energy | Reserve down, life expansion, attachment down, information density up |
| C | Rewire causal network | Threads restructured, perception anomaly up, cooperation up, attachment shifted |

After the choice the simulation continues along the changed state; the ending
weights respond to energy, life, character, stability and downstream events,
not to a text label.

## 5. Palettes

`config/defaults.ts` `PALETTES`:

- A 曜黑 / 深蓝 / 冷白
- B 靛蓝 / 青紫 / 银白
- C 暗金 / 琥珀 / 深红
- D 黑紫 / 暗红 / 冷白
- E 灰白 / 银灰 / 微金
- F 纯白 / 深黑 / 极淡金
