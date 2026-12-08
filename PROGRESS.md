# PENTADRAFT — Progress (8 Dec 2026)

## Done today — full game is PLAYABLE

**Scope jump:** on Abdi's order ("lebih keras dan menarik lagi"), the
build was pulled forward from the 30 Dec–4 Jan window. The game is now
a complete, playable loop in the browser — not a scaffold.

### Engine (new)

- `src/engine/ai.ts` — greedy AI drafter v1: uses the same public
  scoring engine as the player, seeded jitter (±2 points) among
  near-ties for variety. Bans are targeted: the AI bans a hero with
  the highest synergy potential against the pool (see `banValue`).
  `suggestPick` reuses the same logic for timeout auto-picks.
- `src/engine/duel.ts` — full-duel simulation (ban → alternating
  picks → scores → winner). Same code path as the live game; reused
  for the 10,000-duel calibration in January.
- `src/engine/leaderboard.ts` — offline top-10 in localStorage, with
  an in-memory fallback when localStorage is unavailable (unit tests
  in Node). Fully offline, as the Category 3 brief asks.

### UI (new)

- `src/App.tsx` — title → ban → 90-second duel → result → leaderboard.
  Timer bar + turn indicator + live score preview (same engine as the
  final score). AI answers each pick after a 650 ms cosmetic delay.
  Timeout auto-completes the draft and the result screen says so.
  "Play again" resets everything cleanly (new seed, fresh pool, timer).
- `src/components/HeroArt.tsx` — 12 original code-drawn SVG crests
  (one geometric glyph per hero, consistent style, solid role colours).
- `src/components/HeroCard.tsx` — pool cards with picked/banned states.
- `src/components/ScoreBreakdown.tsx` — every scoring component shown
  with signed value + bar (synergy / counter / balance / duplicate).
- `src/components/LeaderboardTable.tsx` — top-10 table.
- `src/index.css` — full rewrite: warm dark "booth arena" theme,
  cream text, gold accents, solid colours only (no gradients — the
  concept rejects the generic purple-blue gradient look).

### Tests (new)

- `src/engine/ai.test.ts` (9) — determinism, legality, greediness,
  and skill: greedy AI outscores a random drafter over 50 seeded duels
  and wins the majority.
- `src/engine/duel.test.ts` (4) — duels complete, deterministic,
  winner matches scores, no hero reused.
- `src/engine/leaderboard.test.ts` (4) — ordering, 10-entry cap,
  best score, clear.
- `src/App.test.tsx` (3, jsdom + fake timers) — full loop
  (title → ban → picks → result → save → leaderboard → play again),
  timeout auto-complete path, leaderboard clear.
- New dev deps (for the UI tests only): jsdom,
  @testing-library/react, @testing-library/jest-dom.

### Bugs found and fixed during this build

1. UI test failed: `getByText('Ban one hero')` matched multiple
   elements — Testing Library does not auto-cleanup under Vitest
   (globals off). Fixed by calling `cleanup()` explicitly in
   `afterEach`.
2. Two test-assertion bugs (not app bugs): asserting a timer label on
   the ban screen (timer only exists on the duel screen), and
   `getByText('Player')` matching both the table header and the saved
   row — fixed with a role-based query.
3. Lint warning: `ROLE_COLORS` exported from a component file
   (fast-refresh rule) — moved to `src/shared/palette.ts`.

## Verification (8 Dec 2026, VM — updated after the audit fixes, see bottom)

- `npm test` — **43/43 pass** (8 files: 8 scoring + 7 draft + 11 AI +
  4 duel + 5 leaderboard + 4 UI flow + 3 leaderboard-table + 1 calibration).
- `npm run typecheck` — clean. `npm run lint` — **0 warnings, 0 errors**.
- `npm run build` — clean.
- Static serve of `dist/` — `index.html`, CSS, JS all **HTTP 200**,
  correct title ("Pentadraft — Out-draft the machine in 90 seconds").
- Real-browser playtest — **done 8 Dec 2026 17:10–17:12 WIB** (see the
  "Real-browser verification" section below).

## NOT yet verified (honest)

- Visual polish of the SVG crests — constructed from simple geometric
  shapes; not yet eyeballed in a real render.

## Still to do (updated 8 Dec 2026 — game core, calibration, repo, docs done)

- ~~10,000-duel calibration~~ — done 8 Dec 2026, re-run after the ban
  fix; see `CALIBRATION.md`.
- ~~GitHub repo + GitHub Pages deploy + real-browser playtest~~ — done;
  live at <https://abditjikahuripan.github.io/pentadraft/>.
- ~~Methodology write-up + tooling explanation + `AI_WORKFLOW_STORY.md`~~
  — done 8 Dec 2026 (commit `33dce8a`).
- Demo video ≤3 minutes + Devpost submission (target 11–12 Jan 2027).

## Blocked / needs a plan B

**GitHub repo creation is blocked on login (8 Dec 2026).** The
`abditjikahuripan` GitHub account turned out not to exist at all
(404) after many failed login attempts; the saved password was
rejected, and `muhammadabdillah825@gmail.com` is not the account's
verified primary email (password reset rejected by GitHub, and no
GitHub mail exists in that mailbox). Per the standing
thoroughness/many-options rule, the fallback plans are:

- **Plan B:** create a fresh GitHub account under Abdi's Gmail and
  create `pentadraft` there (needs Abdi's explicit OK — never create
  an account silently).
- **Plan C:** Abdi creates the repo himself (2 minutes at
  github.com/new: name `pentadraft`, Public, README + MIT) and Muse
  pushes the code once access works; or host the demo elsewhere
  (e.g. Vercel/Netlify free tier) while the repo question is settled.
- The game code itself is unaffected — everything lives in this
  workspace (`pentadraft/`) and is ready to push the moment a repo
  exists. Repo creation is not on the critical path until deploy
  (25 Dec–4 Jan).

## Real-browser verification — 2026-12-08 17:10–17:12 WIB (CLOSED)
Live site https://abditjikahuripan.github.io/pentadraft/ playtested end-to-end in cloud browser. Full duel played: ban Korr Ironwall (AI banned Bruna Stoneheart), 5 alternating picks, timer 1:30 → 1:24 confirmed, live score 13 vs 17 mid-draft, result YOU WIN 42–40 (seed #1428320179) with transparent breakdown both sides. Leaderboard save/clear/play-again all work. Test data cleaned (leaderboard cleared). No functional bugs. Minor notes (non-blocking): "Clear leaderboard" has no confirm dialog; "Play again" goes straight to ban phase, skipping title screen.

## Playtest fixes + 10,000-duel calibration — 2026-12-08 ~20:15 WIB

Two minor notes from the real-browser playtest (17:10 WIB) fixed:

1. **"Clear leaderboard" now asks first** — `window.confirm('Clear the
   leaderboard? This removes all saved scores on this device.')` in
   `src/App.tsx` (`handleClearBoard`). New test: cancelling the dialog
   keeps the entries; confirming clears them.
2. **"Play again" returns to the title screen** — the result screen's
   button now calls `backToTitle` instead of starting a new duel
   directly, so the next duel starts deliberately. Full-duel test
   updated: play-again → title → Start duel → ban phase with the full
   12-hero pool.

### Calibration (pulled forward from 5 Jan 2027)

`src/engine/calibration.test.ts` runs 10,000 seeded duels per batch
through the same `playDuel` code path as the live game (seeds 1–10,000)
and writes the full numbers to `CALIBRATION.md`:

- Greedy vs greedy: player 56.6% / AI 36.6% / draw 6.8%; means 75.62
  vs 72.14 (gap 3.48 — first-pick edge, duel balanced).
- Random vs greedy: AI 58.1% / player 36.4% / draw 5.5%; means 67.30
  vs 63.20 (AI +4.10 — a real edge, not a coin flip; greedy human
  gains ~12.4 mean points over random: 75.62 vs 63.20).
- Component means: balance dominates (~43 of ~75 total), synergy ~32
  greedy / ~25 random, counter ~0 when both sides draft greedily
  (symmetric, as expected), duplicate penalty ~0 greedy / −0.80 random.
- No scoring-formula or roster changes — v1 weights stay as-is.

### Flaky UI test — root cause found and fixed

The full-duel UI test failed intermittently (~2 in 10 full-suite runs).
It was NOT a logic bug: the failure was always `TestTimeoutError:
Test timed out in 5000ms`. The two longest UI tests take ~2.5–4 s of
wall clock even idle, so any CPU contention (parallel workers on a
shared 1.5-CPU VM) pushed them over Vitest's 5 s default timeout.
Reproduced on demand: 12 parallel runs of `App.test.tsx` failed 12/12
with the same timeout. Fix: `describe('PENTADRAFT UI flow',
{ timeout: 30_000 })` in `src/App.test.tsx` (comment explains why).
Verified: 8/8 parallel runs pass after the fix. The duel seed comes
from `Date.now()` under fake timers (fake clock starts at real now),
so seeds vary run to run — the flow is seed-independent, only the
wall-clock budget was the problem.

Also fixed while here: `tsconfig.app.json` `"types"` now includes
`"node"` (`@types/node` was already a devDependency) so the
calibration test's `node:fs`/`node:path` imports typecheck.

### Verification (8 Dec 2026, VM)

- `npm test` — **37/37 pass** (7 files: 8 scoring + 7 draft + 9 AI +
  4 duel + 4 leaderboard + 4 UI flow + 1 calibration).
- `npm run typecheck` — clean. `npm run lint` — **0 warnings, 0 errors**.
- `npm run build` — clean (dist: 239.91 kB JS / 75.25 kB gzip).

## Independent audit fixes (F1–F8) — 8 Dec 2026 ~21:40 WIB

An independent audit (`AUDIT.md`, repo commit `72204cf`) found two
must-fix items before submission plus six minor ones. All eight
fixed the same evening:

- **F1 (critical, SK):** hero "Vex Quickblade" shared the exact name
  of LoL champion Vex the Gloomist, and "Milo Brightmend" was one
  letter from LoL champion Milio (same support/healer role). Both
  renamed after checking the replacements against the LoL roster:
  **Vex → Ryn Quickblade** (`ryn`), **Milo → Wren Brightmend**
  (`wren`) — neither "Ryn" nor "Wren" is a LoL champion (checked
  against the full 173-champion A–Z list, 8 Dec 2026; the only hits
  are player summoner names). Renamed everywhere: `heroes.ts`,
  `HeroArt.tsx`, tests, `METHODOLOGY.md` §3.
- **F2 (moderate, false claim):** the AI ban was seeded-random, not
  strategic — at ban time every hero scored identically (15) under
  the greedy evaluator. Fixed in code, not just in docs: new
  `banValue` heuristic (`src/engine/ai.ts`) — a hero's synergy
  potential against the pool (shared-trait count; Wren 6 … Zara 2)
  — with `BAN_JITTER_WINDOW = 1`, so only near-best heroes can be
  banned. New tests prove it: exact `banValue` values, and over 500
  seeds Zara/Ryn/Tessa are never banned while Wren is banned
  repeatedly. `METHODOLOGY.md` §2/§5, `PROGRESS.md`, and the
  `chooseBan` docstring rewritten to the true behaviour.
- **Calibration re-run (F2 consequence):** the targeted ban changed
  the numbers — Batch A 56.6% → 53.9% player wins (means 75.62 →
  73.69 vs 72.14 → 71.12; first-pick edge 3.48 → 2.57); Batch B AI
  58.1% → 57.3% (means 67.30 → 66.21 vs 63.20 → 62.38; edge 4.10 →
  3.83). Conclusions unchanged (balanced; AI is a real opponent).
  `CALIBRATION.md` and `METHODOLOGY.md` §7 updated with the new
  numbers; scoring weights still v1, unchanged.
- **Skill-test fix (found while fixing F2):** the 50-duel AI-vs-random
  test failed under the new ban (26/50 wins) because the simulated
  random side was using the new targeted ban, unlike calibration
  Batch B. Rewrote it as 200 duels with `randomBan` on the random
  side (measured 130/200 wins, 65.0%, mean gap ~5.9); thresholds now
  55% wins + higher mean, with real margin.
- **F3:** README "Verification" updated to 43/43 + real-browser
  playtest done; `duel.ts`/`scoring.ts` docstrings fixed (Jan 2027 →
  8 Dec 2026); `PROGRESS.md` stale 35/35 sections updated.
- **F4:** "from the first commit" corrected to "from the first code
  commit (`efc723e`)" in `AI_WORKFLOW_STORY.md` §1/§2 and
  `TOOLING.md` (initial commit `25b98e3` was only LICENSE + README).
- **F5:** `.junie/WORKLOG.md` added — reconstructed from
  `PROGRESS.md` + git history, clearly labelled as a reconstruction
  with no verbatim prompts; Junie claims in `AI_WORKFLOW_STORY.md`
  §3 softened with the same caveat.
- **F6:** `calibration.test.ts` now rewrites `CALIBRATION.md` only
  when the numbers change (timestamp stripped before comparing).
- **F7:** `loadEntries` now validates all fields (name, score,
  result ∈ WIN/LOSS/DRAW, myScore, aiScore, date, seed);
  `LeaderboardTable` guards `toLowerCase` with `?? 'DRAW'`; tests
  added (malformed storage entries dropped; table renders a
  missing-result entry without throwing).
- **F8:** `AI_WORKFLOW_STORY.md` §6 evidence index now lists
  `33dce8a` and `72204cf`.

### Verification after the audit fixes (8 Dec 2026, VM)

- `npm test` — **43/43 pass** (8 files: 8 scoring + 7 draft + 11 AI +
  4 duel + 5 leaderboard + 4 UI flow + 3 leaderboard-table + 1 calibration).
- `npm run typecheck` — clean. `npm run lint` — **0 warnings, 0 errors**.
- `npm run build` — clean.

### Roster originality re-check (8 Dec 2026, VM)

- One more hero renamed to **Korr Ironwall** (`korr`): its previous
  name was judged too close to LoL champions Kayle and Kayn (same
  4-letter `Ka--` pattern the audit had flagged for the earlier
  renames). The first replacement candidate was checked against the
  full 173-champion Data Dragon list (v16.23.1) and rejected — it is
  exactly one edit from Kayn. "Korr" is ≥3 edits from every LoL
  champion and has no VALORANT agent collision. Role, traits, art,
  and scoring unchanged — a mechanics-neutral rename.
- Calibration re-run after the rename produced identical numbers
  (Batch A 53.9% player wins, Batch B AI 57.3%), so `CALIBRATION.md`
  is untouched — the test only rewrites it when numbers change.
- Re-verified: `npm test` — **43/43 pass**; `npm run typecheck` —
  clean; `npm run lint` — **0 warnings, 0 errors**; `npm run build` —
  clean (240.23 kB / 75.34 kB gzip, unchanged).
