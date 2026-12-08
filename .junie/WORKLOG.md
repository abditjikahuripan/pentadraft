# Junie Work Log — PENTADRAFT

**Status: RECONSTRUCTED — 8 December 2026.**
No contemporaneous Junie work log was kept while the game was built,
so this file was reconstructed after the fact from the records that
do exist: `PROGRESS.md`, `TOOLING.md`, `AI_WORKFLOW_STORY.md`, and the
git history (`git log`, `git show`). Read it as a reconstruction, not
as a live transcript:

- **No prompt text in this file is verbatim.** Task descriptions are
  paraphrases of the work as recorded in `PROGRESS.md` / `TOOLING.md`,
  not quotes of prompts that were actually sent.
- Entries marked **[recorded]** rest on a specific committed record
  (cited). Entries marked **[asserted in TOOLING.md]** rest only on
  the tooling doc's say-so — no separate evidence exists for them.
- Where the record does not say who (Junie vs human) did a step, this
  log says so instead of guessing.

## 1. Vite scaffold adaptation [asserted in TOOLING.md]

- **Task (paraphrased):** adapt the Vite + React + TypeScript
  scaffold to the project layout (`src/shared/` for data,
  `src/engine/` for pure logic), with Vitest configured.
- **Result:** first version of the adapted scaffold, committed in
  `efc723e` (the v0.2.0 commit, 8 Dec 2026 16:45 WIB) together with
  `.idea/` and `.junie/guidelines.md`.
- **Human review:** the scaffold was kept only after `npm test` and
  `npm run typecheck` passed; the engine was then built on top of it.
- **Source:** `TOOLING.md` ("Junie generated the first version of
  the Vite scaffold adaptation"); `git show --stat efc723e`.

## 2. Scoring-engine unit-test skeletons [asserted in TOOLING.md]

- **Task (paraphrased):** write the first unit-test skeletons for
  the deterministic scoring engine.
- **Result:** `src/engine/scoring.test.ts` as committed in `efc723e` —
  strong vs weak draft fixtures, determinism, team-order
  independence, counter and duplicate-penalty cases (8 tests).
- **Human review:** assertions were checked by running the suite;
  two assertions later turned out to be wrong (see §3) and were
  fixed — the review gate, not the generator, is what kept the
  suite honest.
- **Source:** `TOOLING.md`; `src/engine/scoring.test.ts`.

## 3. Engine code review — issues found by the review loop [recorded]

The following issues were found and fixed during the build. The
record (`PROGRESS.md`) attributes them to the review loop as a
whole; it does **not** say Junie found each one, so this log does
not claim that either.

1. **Empty-team balance bug** — an empty team briefly received the
   +5 spread bonus; fixed so an empty team scores 0.
   Source: `PROGRESS.md` ("Bugs found and fixed during this build").
2. **Testing Library cleanup** — UI test failed because Testing
   Library does not auto-cleanup under Vitest; fixed with an
   explicit `cleanup()` in `afterEach`. Source: `PROGRESS.md`.
3. **Two wrong test assertions** (not app bugs) — a timer label
   asserted on the wrong screen, and a text query matching two
   elements; fixed with role-based queries. Source: `PROGRESS.md`.
4. **Fast-refresh lint warning** — a constant exported from a
   component file; fixed by moving it to `src/shared/palette.ts`.
   Source: `PROGRESS.md`.
5. **Flaky UI test, root cause found by reproduction** — the
   full-duel test failed ~2 in 10 runs; reproduced on demand (12
   parallel runs failed 12/12 with the same `TestTimeoutError`) and
   fixed with a 30 s timeout on that suite, with an explanatory
   comment; verified 8/8 parallel runs passing afterwards.
   Source: `PROGRESS.md` ("Flaky UI test" section); commit `0046e4a`.
6. **Missing Vite `base`** — found during the rename to PENTADRAFT:
   assets would 404 on GitHub Pages; fixed to `base: '/pentadraft/'`
   and verified live. Source: `PROGRESS.md`; commit `8dc7183`.

## 4. Playtest fixes + 10,000-duel calibration [recorded]

- **Task (paraphrased):** fix the two minor notes from the
  real-browser playtest (8 Dec 2026 17:10 WIB) and run the
  10,000-duel calibration that had been scheduled for January.
- **Result:** "Clear leaderboard" now asks for confirmation;
  "Play again" returns to the title screen; calibration completed
  with no scoring-weight changes. Commit `0046e4a`.
- **Human review:** `npm test` 37/37, typecheck, lint, and build all
  green before the push; live site re-verified HTTP 200.
- **Source:** `PROGRESS.md` ("Playtest fixes + 10,000-duel
  calibration"); commit `0046e4a`.

## 5. Methodology + workflow story documents [recorded — human-only]

- `METHODOLOGY.md` and `AI_WORKFLOW_STORY.md` were written by the
  human (see `AI_WORKFLOW_STORY.md` §4: "Junie never wrote
  submission text"). **Junie was not involved in these documents.**
  Commits `33dce8a` and `72204cf`.

## 6. Independent audit fixes F1–F8 [recorded — not Junie]

- On 8 Dec 2026 (evening) an independent audit (`AUDIT.md`) found
  two real LoL name collisions in the roster (Vex, Milo) and a false
  claim about the AI ban, plus six minor doc/hygiene issues. The
  fixes — hero renames (Vex → Ryn, Milo → Wren), a real targeted
  ban heuristic (`banValue`), calibration re-run, and the doc
  corrections — were performed by the Muse agent, **not by Junie**.
- **Source:** `AUDIT.md`; `PROGRESS.md` (audit-fixes section).

## What this log does NOT prove

- It does not prove Junie wrote any specific line of code — the
  build was squashed into few commits, and the log is a
  reconstruction from the records above.
- The three Junie attributions in `TOOLING.md` (§1–§2 here) rest on
  that document's word, not on a contemporaneous log. They are
  kept in `AI_WORKFLOW_STORY.md` with this caveat, not as
  independently verified facts.
