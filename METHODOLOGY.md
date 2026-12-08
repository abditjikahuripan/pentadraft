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
   bans 1 hero as well. The AI's ban targets the hero that would be
   most valuable to the *player* (see §5).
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
| Vanguard | Kael Ironwall · Bruna Stoneheart · Durn the Bulwark | Warden |
| Striker | Vex Quickblade · Zara Emberfang · Kito Nightarrow | Weaver |
| Weaver | Lyra Moonweave · Sable Hexbinder · Milo Brightmend | Vanguard |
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
- **Ban.** The AI bans the hero whose greedy value for the *opponent*
  is highest — it denies the player's best weapon, not a random hero.
- **Timeout auto-pick.** The same greedy logic fills the player's
  remaining picks if the timer runs out (see §2).

## 6. Verification — tests and a real-browser playtest

Re-run 8 December 2026 (VM, after the calibration work):

- `npm test` — **37/37 pass** across 7 files: 8 scoring, 7 draft,
  9 AI, 4 duel simulation, 4 leaderboard, 4 UI flow (jsdom, incl. a
  full duel and the timeout path), 1 calibration.
- `npm run typecheck` (`tsc -b`, strict) — clean.
- `npm run lint` (oxlint) — 0 warnings, 0 errors.
- `npm run build` — clean (239.91 kB JS / 75.25 kB gzip).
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
1–10,000. Generated 8 December 2026. Full tables:
[`CALIBRATION.md`](./CALIBRATION.md). Scoring formula and hero roster
unchanged (v1 weights).

### Batch A — Greedy vs greedy (both sides use the AI drafter)

| Metric | Player side | AI side |
|---|---:|---:|
| Wins | 5,660 (56.6%) | 3,659 (36.6%) |
| Draws | 681 (6.8%) | — |
| Total score — mean | 75.62 | 72.14 |
| Total score — median | 75.00 | 71.00 |
| Total score — min / max | 47 / 103 | 32 / 101 |
| Total score — stddev | 8.66 | 9.43 |
| Mean synergy / counter / balance / duplicate | 32.62 / 0.01 / 43.01 / −0.01 | 30.05 / −0.01 / 42.28 / −0.19 |

Both sides use the identical engine, so the gap between their means
(3.48 points) measures the **first-pick edge only**. The duel is
balanced when both sides draft well: the player wins 56.6% going
first, and both sides win more than 30% of duels.

### Batch B — Random vs greedy (random ban + random picks vs the AI)

| Metric | Player side | AI side |
|---|---:|---:|
| Wins | 3,645 (36.4%) | 5,805 (58.1%) |
| Draws | 550 (5.5%) | — |
| Total score — mean | 63.20 | 67.30 |
| Total score — median | 63.00 | 67.00 |
| Total score — min / max | 18 / 103 | 24 / 103 |
| Total score — stddev | 11.36 | 10.21 |
| Mean synergy / counter / balance / duplicate | 25.01 / −0.26 / 39.25 / −0.80 | 27.43 / 0.26 / 40.33 / −0.72 |

The AI beats a random drafter clearly — 58.1% wins and a +4.10 mean
edge — so it is a real opponent, not a coin flip. The skill signal a
human has to chase is the gap between the two batches: a greedy
drafter averages 75.62, a random one 63.20, a **~12.4-point** gap,
driven mostly by synergy (+7.6) and balance (+3.8).

### What the calibration changed

**Nothing.** No scoring weight, hero, or trait was changed as a result
of this run — the v1 weights stay as-is. The run's job was to confirm
the design (balanced when both sides draft well; the AI is a credible
opponent; drafting skill is rewarded) and to record a baseline. If
weights ever change, the calibration is re-run and the new numbers are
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
npm test        # 37 tests, incl. the 10,000-duel calibration
npm run build   # production build (dist/)
```

Every duel in the live game shows its seed on the result screen; the
same seed and the same picks always reproduce the same duel, because
all game logic is pure and seeded. The scoring formula, the roster,
and the calibration data live in this repository
(`src/engine/scoring.ts`, `src/shared/heroes.ts`,
`src/engine/calibration.test.ts`, `CALIBRATION.md`).
