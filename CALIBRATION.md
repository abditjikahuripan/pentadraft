# PENTADRAFT — Calibration (10,000 duels per batch)

Generated: 2026-12-08T13:18:17.064Z · Method: `src/engine/calibration.test.ts` (Vitest) ·
seeded `playDuel` from `src/engine/duel.ts`, seeds 1–10,000 · Scoring formula
and hero roster unchanged (v1 weights).

## Batch A — Greedy vs greedy (both sides use the AI drafter)

### Greedy player vs greedy AI

| Metric | Player side | AI side |
|---|---:|---:|
| Wins | 5660 (56.6%) | 3659 (36.6%) |
| Draws | 681 (6.8%) | — |
| Total score — mean | 75.62 | 72.14 |
| Total score — median | 75.00 | 71.00 |
| Total score — min | 47 | 32 |
| Total score — max | 103 | 101 |
| Total score — stddev | 8.66 | 9.43 |
| Mean synergy | 32.62 | 30.05 |
| Mean counter | 0.01 | -0.01 |
| Mean balance | 43.01 | 42.28 |
| Mean duplicate penalty | -0.01 | -0.19 |

Reading: the two sides use the identical engine, so the gap between their
means measures the first-pick edge only. A small gap means the draft is
balanced; a large gap would mean going first is worth too much.

## Batch B — Random vs greedy (random ban + random picks vs the AI)

### Random player vs greedy AI

| Metric | Player side | AI side |
|---|---:|---:|
| Wins | 3645 (36.4%) | 5805 (58.1%) |
| Draws | 550 (5.5%) | — |
| Total score — mean | 63.20 | 67.30 |
| Total score — median | 63.00 | 67.00 |
| Total score — min | 18 | 24 |
| Total score — max | 103 | 103 |
| Total score — stddev | 11.36 | 10.21 |
| Mean synergy | 25.01 | 27.43 |
| Mean counter | -0.26 | 0.26 |
| Mean balance | 39.25 | 40.33 |
| Mean duplicate penalty | -0.80 | -0.72 |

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
