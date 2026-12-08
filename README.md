# PENTADRAFT — Out-draft the machine in 90 seconds

A 90-second pentadraft mini game for the **Cloud9 x JetBrains: Sky's The
Limit Hackathon 2026** (Category 3: Event Mini Game).

**Status: PLAYABLE (8 Dec 2026).** The full game loop is built and
verified: title → ban → 90-second duel vs the AI → transparent score
screen → offline leaderboard → clean reset. Target submission: 11–12 Jan
2027 (hard deadline 13 Jan 2027 02:00 WIB).

## How to play

1. **Ban 1 hero** — click a hero to remove it from the pool for both
   sides. The AI bans one too.
2. **Pick 5 heroes in 90 seconds** — you pick first, the AI answers
   each pick. The pool shrinks every round (Fearless-style: a picked
   hero cannot be picked again).
3. **Highest transparent score wins** — every point is explained on the
   score screen. Save your score to the offline leaderboard and play
   again with one click.

If the timer runs out, the remaining picks are auto-picked with the same
greedy logic and the result screen says so honestly.

## The scoring engine (deterministic, shown to the player)

```
total = synergy + counter + balance − duplicate penalty
```

- **Synergy** — +6 per trait shared by a pair of heroes on your team.
- **Counter** — +2 per favourable role matchup vs the opponent's draft,
  −2 per unfavourable one (role cycle: Striker → Weaver → Vanguard →
  Warden → Striker).
- **Balance** — +10 per distinct role, +5 if no role appears more than
  twice.
- **Duplicate penalty** — −8 per hero beyond the second in the same role.

The AI drafter uses this same public engine — greedy pick with a small
seeded jitter among near-ties, so every duel is reproducible from the
seed shown on the result screen. Its ban is targeted, not random: it
denies a hero with the highest synergy potential against the pool
(see `src/engine/ai.ts` — `banValue`). Over 200 seeded duels the
greedy AI outscores a random drafter and wins the majority of duels
(see `src/engine/ai.test.ts`).

## Originality

All 12 heroes are **fictional characters created for this game** (names,
roles, traits, and code-drawn SVG artwork). No names, artwork, stats, or
data from VALORANT, League of Legends, or any other Riot Games title are
used. No GRID data, no API keys, no external data dependencies. Scores
are saved in the player's own browser (localStorage) — the leaderboard
works fully offline, as the Category 3 brief asks.

## Stack (free, no card)

TypeScript (strict) + Vite + React 19 + Vitest (+ jsdom and
Testing Library for UI flow tests). Demo hosted on GitHub Pages. Built in
**WebStorm** with **Junie** — see `TOOLING.md` for the full tooling
evidence (`.idea/` + `.junie/` are committed in this repo, as the
hackathon submission guidance encourages).

## Run it

```bash
npm install
npm run dev      # dev server
npm test         # unit + UI flow tests (Vitest) — 43 tests, all passing
npm run typecheck
npm run lint     # 0 warnings, 0 errors
npm run build    # production build (dist/)
```

## Verification (8 Dec 2026, VM)

- `npm test` — **43/43 pass** (8 scoring, 7 draft, 11 AI, 4 duel
  simulation, 5 leaderboard, 4 UI flow, 3 leaderboard-table
  rendering, 1 calibration).
- `npm run typecheck` — clean. `npm run lint` — 0 warnings, 0 errors.
- `npm run build` — clean.
- Static serve of `dist/` — `index.html`, CSS, and JS all HTTP 200 with
  the correct title.
- **Real-browser playtest — done 8 Dec 2026 17:10–17:12 WIB** (cloud
  browser, live site): a full duel played end to end — ban, 5
  alternating picks, timer running 1:30 → 1:24, live score changing
  (13 vs 17 mid-draft), result YOU WIN 42–40 with the transparent
  breakdown, leaderboard save / clear / play-again all working. No
  functional bugs found. See `PROGRESS.md` for the full record.

## Project layout

```
src/
  shared/heroes.ts      # 12 fictional heroes + role counter cycle
  shared/palette.ts     # role colours (solid, no gradients)
  engine/scoring.ts     # deterministic scoring engine (pure functions)
  engine/draft.ts       # draft state, bans/picks, seeded RNG
  engine/ai.ts          # greedy AI drafter (seeded, deterministic)
  engine/duel.ts        # full-duel simulation (tests + calibration)
  engine/leaderboard.ts # offline top-10 (localStorage, memory fallback)
  engine/*.test.ts      # unit tests
  components/HeroArt.tsx        # original code-drawn SVG artwork
  components/HeroCard.tsx       # hero card (pool grid)
  components/ScoreBreakdown.tsx # transparent score breakdown
  components/LeaderboardTable.tsx
  App.tsx               # title → ban → duel → result → leaderboard
  App.test.tsx          # UI flow tests (jsdom + fake timers)
```

## Scoring weights (v1) — calibrated 8 Dec 2026

The weights in `src/engine/scoring.ts` are the starting point. They are
tuned **only** from real calibration data, and every change is recorded
here — never tuned silently.

Calibration ran **8 Dec 2026** (pulled forward from Jan 2027;
re-run the same day after the AI ban was changed from seeded-random
to a targeted synergy-potential heuristic — see `METHODOLOGY.md` §7):
`src/engine/calibration.test.ts`, 10,000 seeded duels per batch, full
numbers in [`CALIBRATION.md`](./CALIBRATION.md):

- **Greedy vs greedy** (both sides use the AI drafter): player wins
  53.9%, AI 37.3%, draws 8.8%; mean totals 73.69 vs 71.12 — a small
  first-pick edge, the duel is balanced when both sides draft well.
- **Random vs greedy**: AI wins 57.3%, random player 36.4%, draws 6.2%;
  mean totals 66.21 vs 62.38 — the AI is a real opponent, not a coin
  flip. A greedy human gains ~11.3 points over a random one (73.69 vs
  62.38 mean), which is the skill signal the game rewards.

No weight changes were made from this run — v1 weights stay as-is.
Three hero display names were renamed for originality (Vex → Ryn,
Milo → Wren, plus one further rename in Dec 2026 for the same reason);
no role or trait changed.

## Still to do before submission

- ~~10,000-duel calibration~~ — done 8 Dec 2026, see `CALIBRATION.md`.
- ~~GitHub repo + GitHub Pages deploy + real-browser playtest~~ — done:
  repo [`abditjikahuripan/pentadraft`](https://github.com/abditjikahuripan/pentadraft),
  live at <https://abditjikahuripan.github.io/pentadraft/>, full duel
  playtested in a real browser 8 Dec 2026 17:10 WIB (YOU WIN 42–40).
- ~~Methodology write-up + tooling explanation + `AI_WORKFLOW_STORY.md`
  (bonus $1,000)~~ — done 8 Dec 2026, see `METHODOLOGY.md` and
  `AI_WORKFLOW_STORY.md` (commit `33dce8a`).
- Demo video ≤3 minutes (screen recording + English narration + captions).
- Devpost submission (target 11–12 Jan 2027).

## License

MIT — see `LICENSE`.
