/**
 * PENTADRAFT — 10,000-duel calibration (pulled forward from Jan 2027).
 *
 * Runs two seeded simulation batches through the same `playDuel` code
 * path the live game uses — no formula or roster changes, only numbers:
 *
 *   A. Greedy vs greedy (10,000 duels, seeds 1..10,000) — is the duel
 *      balanced when both sides draft with the same engine? A healthy
 *      game has both sides' mean totals close and a first-pick edge
 *      (if any) small.
 *   B. Random vs greedy (10,000 duels, same seeds, random ban + random
 *      picks on the player side) — does the greedy AI actually beat a
 *      random drafter? This is the bar the AI must clear to be a
 *      credible opponent instead of a coin flip.
 *
 * The test asserts those two properties and writes the full numbers to
 * CALIBRATION.md at the project root — but only when the numbers
 * actually change, so a plain test run does not dirty the working tree
 * with a new timestamp. The methodology write-up can then quote real,
 * reproducible figures instead of guesses.
 *
 * Deterministic: same seeds always give the same numbers. Slow on
 * purpose (~20,000 full duels) — the per-test timeout is generous.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { playDuel, greedyStrategy, randomStrategy, randomBan } from './duel';
import type { ScoreBreakdown } from './scoring';

const DUELS = 10_000;

interface SideStats {
  mean: number;
  median: number;
  min: number;
  max: number;
  stddev: number;
  meanSynergy: number;
  meanCounter: number;
  meanBalance: number;
  meanDuplicate: number;
}

interface BatchResult {
  label: string;
  duels: number;
  winsMe: number;
  winsAi: number;
  draws: number;
  my: SideStats;
  ai: SideStats;
}

function statsFor(totals: number[], breakdowns: ScoreBreakdown[]): SideStats {
  const sorted = [...totals].sort((a, b) => a - b);
  const n = totals.length;
  const mean = totals.reduce((s, v) => s + v, 0) / n;
  const mid = Math.floor(n / 2);
  const median = n % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  const variance = totals.reduce((s, v) => s + (v - mean) ** 2, 0) / n;
  const avg = (f: (b: ScoreBreakdown) => number) =>
    breakdowns.reduce((s, b) => s + f(b), 0) / n;
  return {
    mean,
    median,
    min: sorted[0],
    max: sorted[n - 1],
    stddev: Math.sqrt(variance),
    meanSynergy: avg((b) => b.synergy),
    meanCounter: avg((b) => b.counter),
    meanBalance: avg((b) => b.balance),
    meanDuplicate: avg((b) => b.duplicatePenalty),
  };
}

function runBatch(
  label: string,
  player: typeof greedyStrategy,
  playerBan?: typeof randomBan,
): BatchResult {
  let winsMe = 0;
  let winsAi = 0;
  let draws = 0;
  const myTotals: number[] = [];
  const aiTotals: number[] = [];
  const myBreakdowns: ScoreBreakdown[] = [];
  const aiBreakdowns: ScoreBreakdown[] = [];
  for (let seed = 1; seed <= DUELS; seed++) {
    const r = playerBan
      ? playDuel(seed, player, playerBan)
      : playDuel(seed, player);
    if (r.winner === 'me') winsMe += 1;
    else if (r.winner === 'opponent') winsAi += 1;
    else draws += 1;
    myTotals.push(r.myScore.total);
    aiTotals.push(r.aiScore.total);
    myBreakdowns.push(r.myScore);
    aiBreakdowns.push(r.aiScore);
  }
  return {
    label,
    duels: DUELS,
    winsMe,
    winsAi,
    draws,
    my: statsFor(myTotals, myBreakdowns),
    ai: statsFor(aiTotals, aiBreakdowns),
  };
}

const fmt = (n: number, digits = 2) => n.toFixed(digits);
const pct = (count: number, total: number) => ((count / total) * 100).toFixed(1);

function renderMarkdown(greedy: BatchResult, random: BatchResult, generatedAt: string): string {
  const sideTable = (title: string, b: BatchResult) => `### ${title}

| Metric | Player side | AI side |
|---|---:|---:|
| Wins | ${b.winsMe} (${pct(b.winsMe, b.duels)}%) | ${b.winsAi} (${pct(b.winsAi, b.duels)}%) |
| Draws | ${b.draws} (${pct(b.draws, b.duels)}%) | — |
| Total score — mean | ${fmt(b.my.mean)} | ${fmt(b.ai.mean)} |
| Total score — median | ${fmt(b.my.median)} | ${fmt(b.ai.median)} |
| Total score — min | ${b.my.min} | ${b.ai.min} |
| Total score — max | ${b.my.max} | ${b.ai.max} |
| Total score — stddev | ${fmt(b.my.stddev)} | ${fmt(b.ai.stddev)} |
| Mean synergy | ${fmt(b.my.meanSynergy)} | ${fmt(b.ai.meanSynergy)} |
| Mean counter | ${fmt(b.my.meanCounter)} | ${fmt(b.ai.meanCounter)} |
| Mean balance | ${fmt(b.my.meanBalance)} | ${fmt(b.ai.meanBalance)} |
| Mean duplicate penalty | ${fmt(b.my.meanDuplicate)} | ${fmt(b.ai.meanDuplicate)} |
`;
  return `# PENTADRAFT — Calibration (10,000 duels per batch)

Generated: ${generatedAt} · Method: \`src/engine/calibration.test.ts\` (Vitest) ·
seeded \`playDuel\` from \`src/engine/duel.ts\`, seeds 1–10,000 · Scoring formula
and hero roles/traits unchanged (v1 weights); two hero display names
renamed 8 Dec 2026 (Vex → Ryn, Milo → Wren) for originality — mechanics
identical.

## Batch A — Greedy vs greedy (both sides use the AI drafter)

${sideTable('Greedy player vs greedy AI', greedy)}
Reading: the two sides use the identical engine, so the gap between their
means measures the first-pick edge only. A small gap means the draft is
balanced; a large gap would mean going first is worth too much.

## Batch B — Random vs greedy (random ban + random picks vs the AI)

${sideTable('Random player vs greedy AI', random)}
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
`;
}

describe('calibration — 10,000 duels', () => {
  it(
    'greedy AI beats a random drafter and greedy-vs-greedy stays balanced',
    { timeout: 180_000 },
    () => {
      const greedy = runBatch('greedy-vs-greedy', greedyStrategy);
      const random = runBatch('random-vs-greedy', randomStrategy, randomBan);

      // The AI must clearly beat a random drafter.
      expect(random.winsAi / DUELS).toBeGreaterThan(0.5);
      expect(random.ai.mean).toBeGreaterThan(random.my.mean);
      // Greedy-vs-greedy must stay balanced (first-pick edge only).
      expect(Math.abs(greedy.my.mean - greedy.ai.mean)).toBeLessThan(15);
      expect(greedy.winsMe / DUELS).toBeGreaterThan(0.3);
      expect(greedy.winsAi / DUELS).toBeGreaterThan(0.3);

      const md = renderMarkdown(greedy, random, new Date().toISOString());
      const outPath = resolve(process.cwd(), 'CALIBRATION.md');
      // Only rewrite the file when the numbers change — the timestamp
      // alone must not dirty the working tree on every test run.
      const stripTimestamp = (text: string) =>
        text.replace(/Generated: [^·]+·/, 'Generated: ·');
      let existing = '';
      try {
        existing = readFileSync(outPath, 'utf8');
      } catch {
        // No previous file — write it below.
      }
      if (existing === '' || stripTimestamp(existing) !== stripTimestamp(md)) {
        writeFileSync(outPath, md);
      }
      console.log(
        `\nCalibration: greedy-vs-greedy player ${pct(greedy.winsMe, DUELS)}% / AI ${pct(greedy.winsAi, DUELS)}% / draw ${pct(greedy.draws, DUELS)}% (means ${fmt(greedy.my.mean)} vs ${fmt(greedy.ai.mean)}); ` +
          `random-vs-greedy player ${pct(random.winsMe, DUELS)}% / AI ${pct(random.winsAi, DUELS)}% / draw ${pct(random.draws, DUELS)}% (means ${fmt(random.my.mean)} vs ${fmt(random.ai.mean)})`,
      );
    },
  );
});
