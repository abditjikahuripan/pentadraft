# PENTADRAFT — Methodology

**Project:** PENTADRAFT — "Out-draft the machine in 90 seconds"
**Hackathon:** Cloud9 x JetBrains: Sky's The Limit Hackathon 2026 — Category 3 (Event Mini Game)
**Author:** Abdi (solo, Indonesia)
**Live demo:** <https://abditjikahuripan.github.io/pentadraft/>
**Repository:** <https://github.com/abditjikahuripan/pentadraft> (public, MIT)
**Version documented here:** v0.2.0, 8 December 2026 (scoring weights v1, unchanged since first calibration)

This document is the methodology write-up required by the submission
form. Every number in it comes from a test, a simulation, or a
playtest that can be re-run from this repository. Nothing is estimated
from a single game, and nothing is claimed without evidence — see
§8 for what this methodology does **not** yet prove.

## 1. What the game is

PENTADRAFT is a 90-second draft duel built for a Cloud9 event booth.
One player sits down, drafts a team of 5 fictional heroes against an
AI drafter, and gets a transparent score — every point is explained on
the result screen. One session takes under 3 minutes, the controls are
click/tap only, and the leaderboard is stored in the player's own
browser (localStorage), so the game works fully offline with no Wi-Fi
and no login.

The design bet is simple: drafting is a real competitive skill, and a
booth game about drafting is more original than the aim-trainer the
brief itself uses as its example. The game teaches that skill instead
of testing reflexes.

## 2. How a duel works

1. **Ban phase.** The player bans 1 hero from the pool of 12; the AI
   bans 1 hero as well. The AI's ban targets a hero with the highest
   synergy potential against the pool — the most flexible building
   block of a good draft (see §5).
2. **Pick phase — 90 seconds.** Player and AI alternate picks, player
   first, until each side has 5 heroes. A picked hero leaves the pool
   (Fearless-style: no hero can be picked twice in one duel).
3. **Scoring.** Both drafts are scored by the same deterministic
   engine (§4) and the higher total wins. The result screen shows the
   full breakdown for both sides, the duel seed, and whether the timer
   ran out.
4. **Leaderboard.** The player can save the result to a local top-10
   leaderboard and start a new duel. Clearing the leaderboard asks for
   confirmation first.

**Timer.** If the 90 seconds run out mid-draft, the remaining picks
are auto-picked with the same greedy logic the AI uses, and the result
screen says so honestly ("Time ran out, so the remaining picks were
auto-picked"). A timeout never silently scores an incomplete team.

**Live feedback.** During the duel the player sees a timer bar, a
turn indicator, and a live score preview computed by the same engine
that produces the final score — the number on screen mid-draft is the
number that decides the duel.

## 3. The roster — 12 original heroes

All heroes are fictional characters created for this game: original
names, roles, traits, and code-drawn SVG artwork. No names, artwork,
stats, or data from VALORANT, League of Legends, or any other Riot
Games title are used. No GRID data, no API keys, no external data
dependencies of any kind.

| Role | Heroes | Role counters |
|---|---|---|
| Vanguard | Korr Ironwall · Bruna Stoneheart · Durn the Bulwark | Warden |
| Striker | Ryn Quickblade · Zara Emberfang · Kito Nightarrow | Weaver |
| Weaver | Lyra Moonweave · Sable Hexbinder · Wren Brightmend | Vanguard |
| Warden | Orin Gatekeeper · Tessa Stormward · Fenris Frosthold | Striker |

Each hero has exactly 2 of 8 traits (Fortify, Rally, Swift, Arcane,
Shadow, Focus, Warding, Surge). The two axes the engine reads are
roles (for counters) and traits (for synergy).

The role counter cycle is a closed rock-paper-scissors loop —
Striker → Weaver → Vanguard → Warden → Striker — so every role
counters exactly one role and is countered by exactly one. The cycle
is shown to the player; there is no hidden matchup knowledge.

## 4. The scoring engine — deterministic and public

The engine is pure TypeScript (`src/engine/scoring.ts`): same input
always produces the same score. No randomness, no model calls, no
hidden state. The formula is shown to the player on the score screen:

```
total = synergy + counter + balance − duplicate penalty
```

| Component | Rule | Weight |
|---|---|---|
| **Synergy** | +6 per trait shared by a pair of heroes on your team (10 pairs in a 5-hero team) | +6 / shared trait |
| **Counter** | +2 per favourable role matchup vs the opponent's draft, −2 per unfavourable one (25 hero-vs-hero matchups) | ±2 / matchup |
| **Balance** | +10 per distinct role on your team, +5 more if no role appears more than twice | +10 / role, +5 spread bonus |
| **Duplicate penalty** | −8 per hero beyond the second in the same role | −8 / extra hero |

An empty team scores 0 (the spread bonus does not apply to it).
Scores are computed the same way mid-draft (live preview) and at the
end — the preview is not a different formula.

### Worked example (real playtest, 8 Dec 2026)

From the real-browser playtest of the live site (seed #1428320179,
full duel, result YOU WIN 42–40):

| | Synergy | Counter | Balance | Duplicate | Total |
|---|---|---:|---:|---:|---:|
| Player | +24 | −4 | +30 | −8 | **42** |
| AI | +24 | +4 | +20 | −8 | **40** |

The player won by 2 points despite losing the counter component
(−4 vs +4), because the player's draft had the better role spread
(+30 vs +20). That is the intended design: no single component
decides a duel on its own.

## 5. The AI opponent — greedy, seeded, no hidden knowledge

The AI (`src/engine/ai.ts`) uses the **same public scoring engine**
as the player — it has no hidden information and no model calls:

- **Greedy pick.** For each candidate hero in the pool, the AI
  simulates adding it to its team and scores the result with
  `scoreDraft`. It picks from the candidates within 2 points of the
  best (`AI_JITTER_WINDOW = 2`).
- **Seeded jitter.** Candidates within that 2-point window are chosen
  with the seeded RNG (`mulberry32`, `src/engine/draft.ts`), so the AI
  is not perfectly predictable — but every duel is fully reproducible
  from the seed shown on the result screen. There is no
  `Math.random` anywhere in game logic.
- **Ban.** The AI bans a hero with the highest synergy potential
  against the pool (`banValue` in `src/engine/ai.ts`): the number of
  traits that hero shares with the other heroes still available.
  With the full 12-hero pool the values are Wren 6; Korr, Bruna,
  Durn, Lyra, Orin, Fenris 5; Kito, Sable 4; Ryn, Tessa 3; Zara 2.
  The AI bans among the heroes within 1 point of the best
  (`BAN_JITTER_WINDOW = 1`), chosen with the seeded RNG — so the ban
  is targeted (low-potential heroes are never banned) but not
  perfectly predictable. At ban time both teams are empty, so a
  hero's potential is the same for either side; the ban denies the
  most flexible building block, whoever would have taken it. The
  test suite proves this directly: over 500 seeds Zara, Ryn, and
  Tessa are never banned while Wren is banned repeatedly
  (`src/engine/ai.test.ts`).
- **Timeout auto-pick.** The same greedy logic fills the player's
  remaining picks if the timer runs out (see §2).

## 6. Verification — tests and a real-browser playtest

Re-run 8 December 2026 (VM, after the calibration work):

- `npm test` — **43/43 pass** across 8 files: 8 scoring, 7 draft,
  11 AI, 4 duel simulation, 5 leaderboard, 4 UI flow (jsdom, incl. a
  full duel and the timeout path), 3 leaderboard-table rendering,
  1 calibration.
- `npm run typecheck` (`tsc -b`, strict) — clean.
- `npm run lint` (oxlint) — 0 warnings, 0 errors.
- `npm run build` — clean (240.23 kB JS / 75.34 kB gzip).
- **Real-browser playtest, 8 Dec 2026 17:10–17:12 WIB** (cloud
  browser, live site): a full duel was played end to end — ban, 5
  alternating picks, timer running 1:30 → 1:24, live score changing
  (13 vs 17 mid-draft), result YOU WIN 42–40 with the transparent
  breakdown, leaderboard save / clear / play-again all working. No
  functional bugs found. Two minor notes from that playtest (clear
  without confirmation; "Play again" skipping the title screen) were
  fixed the same evening and are covered by tests.

The test suite also guards determinism directly: the same seed always
produces the same duel, team order does not change a score, and a
strong draft scores higher than a weak one and higher than the mean of
50 seeded random drafts.

## 7. Calibration — 10,000 duels per batch

**Method.** `src/engine/calibration.test.ts` (Vitest) plays 10,000
seeded duels per batch through `playDuel` (`src/engine/duel.ts`) —
the same code path as the live game, minus the human — with seeds
1–10,000. Generated 8 December 2026; re-run the same day after the
ban-heuristic fix (see "What the calibration changed" below). Full
tables: [`CALIBRATION.md`](./CALIBRATION.md). Scoring formula and
hero roles/traits unchanged (v1 weights); three hero display names
renamed for originality (Vex → Ryn, Milo → Wren, plus one further
rename in Dec 2026 for the same reason).

### Batch A — Greedy vs greedy (both sides use the AI drafter)

| Metric | Player side | AI side |
|---|---:|---:|
| Wins | 5,389 (53.9%) | 3,727 (37.3%) |
| Draws | 884 (8.8%) | — |
| Total score — mean | 73.69 | 71.12 |
| Total score — median | 73.00 | 71.00 |
| Total score — min / max | 46 / 101 | 32 / 101 |
| Total score — stddev | 8.24 | 9.12 |
| Mean synergy / counter / balance / duplicate | 30.57 / −0.00 / 43.16 / −0.02 | 29.06 / 0.00 / 42.32 / −0.26 |

Both sides use the identical engine, so the gap between their means
(2.57 points) measures the **first-pick edge only**. The duel is
balanced when both sides draft well: the player wins 53.9% going
first, and both sides win more than 30% of duels.

### Batch B — Random vs greedy (random ban + random picks vs the AI)

| Metric | Player side | AI side |
|---|---:|---:|
| Wins | 3,642 (36.4%) | 5,734 (57.3%) |
| Draws | 624 (6.2%) | — |
| Total score — mean | 62.38 | 66.21 |
| Total score — median | 63.00 | 67.00 |
| Total score — min / max | 18 / 101 | 24 / 101 |
| Total score — stddev | 11.06 | 9.83 |
| Mean synergy / counter / balance / duplicate | 24.22 / −0.24 / 39.23 / −0.83 | 26.22 / 0.24 / 40.46 / −0.70 |

The AI beats a random drafter clearly — 57.3% wins and a +3.83 mean
edge — so it is a real opponent, not a coin flip. The skill signal a
human has to chase is the gap between the two batches: a greedy
drafter averages 73.69, a random one 62.38, a **~11.3-point** gap,
driven mostly by synergy (+6.4) and balance (+3.9).

### What the calibration changed

**The ban heuristic — not the weights.** The first calibration run
(8 Dec 2026, morning) used a seeded-random AI ban: at ban time every
hero scored identically under the greedy evaluator, so the ban could
not target anything. An independent audit caught this, and the ban
was reimplemented the same day as a real heuristic (synergy
potential, §5). The calibration was re-run with the targeted ban;
the numbers above are from that second run. The targeted ban
narrowed both gaps slightly (first-pick edge 3.48 → 2.57; AI-vs-random
edge 4.10 → 3.83) because both sides' bans now deny high-potential
heroes — but the conclusions are unchanged: the duel is balanced
when both sides draft well, the AI is a credible opponent, and
drafting skill is rewarded. **No scoring weight was changed** — the
v1 weights stay as-is — and no hero's role or traits changed; only
three display names were renamed for originality (Vex → Ryn, Milo → Wren,
plus one further rename in Dec 2026 for the same reason). If weights
ever change, the calibration is re-run and the new numbers are
recorded here — weights are never tuned from a single duel or tuned
silently.

## 8. Honest limitations

- **No human-player evaluation yet.** Every balance and skill claim
  above rests on simulation. No data exists yet on how real humans
  draft, whether first-time booth players understand the scoring, or
  whether the game is fun for them. A human playtest is the most
  important unverified item before submission.
- **Calibration is simulation only.** Both sides in Batch A use the
  same engine, so it measures the first-pick edge and the AI-vs-random
  gap — not human skill, and not how the game feels.
- **Per-hero dominance was not measured in this run.** The
  calibration recorded outcome distributions and component means, but
  not per-hero pick rates or per-composition win rates, so it cannot
  yet rule out a single dominant hero or a dominant 5-hero
  composition. That check is still outstanding.
- **Balance dominates the total.** About 43 of ~75 points in a
  typical greedy draft come from the balance component, and the
  counter component averages ~0 when both sides draft greedily
  (symmetric by construction). Counter-play matters most against
  uneven drafts, not between two good ones.
- **One format only.** A single 90-second duel vs one AI difficulty.
  There is no difficulty setting, no best-of series, and no second
  screen / booth display mode yet — those were concept ideas, not
  built features.
- **Leaderboard is local only.** Scores live in the player's browser.
  There is no shared or online leaderboard, by design (offline-first
  for booth use).

## 9. Reproducibility

```bash
git clone https://github.com/abditjikahuripan/pentadraft
cd pentadraft
npm install
npm test        # 43 tests, incl. the 10,000-duel calibration
npm run build   # production build (dist/)
```

Every duel in the live game shows its seed on the result screen; the
same seed and the same picks always reproduce the same duel, because
all game logic is pure and seeded. The scoring formula, the roster,
and the calibration data live in this repository
(`src/engine/scoring.ts`, `src/shared/heroes.ts`,
`src/engine/calibration.test.ts`, `CALIBRATION.md`).
