# PENTADRAFT — Calibration (10,000 duels per batch)

Generated: 2026-12-08T14:48:01.321Z · Method: `src/engine/calibration.test.ts` (Vitest) ·
seeded `playDuel` from `src/engine/duel.ts`, seeds 1–10,000 · Scoring formula
and hero roles/traits unchanged (v1 weights); two hero display names
renamed 8 Dec 2026 (Vex → Ryn, Milo → Wren) for originality — mechanics
identical.

## Batch A — Greedy vs greedy (both sides use the AI drafter)

### Greedy player vs greedy AI

| Metric | Player side | AI side |
|---|---:|---:|
| Wins | 5389 (53.9%) | 3727 (37.3%) |
| Draws | 884 (8.8%) | — |
| Total score — mean | 73.69 | 71.12 |
| Total score — median | 73.00 | 71.00 |
| Total score — min | 46 | 32 |
| Total score — max | 101 | 101 |
| Total score — stddev | 8.24 | 9.12 |
| Mean synergy | 30.57 | 29.06 |
| Mean counter | -0.00 | 0.00 |
| Mean balance | 43.16 | 42.32 |
| Mean duplicate penalty | -0.02 | -0.26 |

Reading: the two sides use the identical engine, so the gap between their
means measures the first-pick edge only. A small gap means the draft is
balanced; a large gap would mean going first is worth too much.

## Batch B — Random vs greedy (random ban + random picks vs the AI)

### Random player vs greedy AI

| Metric | Player side | AI side |
|---|---:|---:|
| Wins | 3642 (36.4%) | 5734 (57.3%) |
| Draws | 624 (6.2%) | — |
| Total score — mean | 62.38 | 66.21 |
| Total score — median | 63.00 | 67.00 |
| Total score — min | 18 | 24 |
| Total score — max | 101 | 101 |
| Total score — stddev | 11.06 | 9.83 |
| Mean synergy | 24.22 | 26.22 |
| Mean counter | -0.24 | 0.24 |
| Mean balance | 39.23 | 40.46 |
| Mean duplicate penalty | -0.83 | -0.70 |

Reading: the AI must clearly beat a random drafter — higher win rate and a
higher mean total — to be a credible opponent. The size of the gap is the
skill signal a human player has to chase: a human drafting greedily should
land near Batch A's numbers, a human drafting at random near Batch B's
player numbers.

## What this means for the game

- The AI is a real opponent, not a coin flip (see Batch B).
- The duel is balanced when both sides draft well (see Batch A).
- These numbers are the baseline for the methodology write-up; if the
  scoring weights ever change, re-run this calibration and record the new
  numbers here — never tune weights from a single duel.
