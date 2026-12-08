# PENTADRAFT — Independent Audit Report

**Auditor:** independent (not the builder)
**Date:** 8 December 2026, ~21:35 WIB
**Scope:** repo `abditjikahuripan/pentadraft` (local `~/workspace/goals/cloud9-jetbrains-2026/draft-duel/`,
commit `72204cf`), live site https://abditjikahuripan.github.io/pentadraft/
**Docs read:** README.md, PROGRESS.md, METHODOLOGY.md, AI_WORKFLOW_STORY.md, TOOLING.md,
BUILD_PLAN.md, CONCEPT.md, CALIBRATION.md, SK_COMPLIANCE_STUDY.md ch. 4
**Rules:** no code changed, no commit/push, no Devpost submission. Only this file (AUDIT.md) was added.

## Verdict: MASIH ADA YANG HARUS DIPERBAIKI (not ready to submit as-is)

Two findings must be fixed before submission (F1: a real LoL champion name in the roster —
SK compliance risk; F2: a false claim about the AI ban in METHODOLOGY.md). Everything else
is minor documentation/hygiene. The game itself runs, all tests pass, and the live deploy
is current — but the submission documents must not contain a Riot name or a false claim.

---

## What was re-verified and found CLEAN

### 1. Test / typecheck / lint / build — re-run by the auditor, all green

```
npm test        — 37/37 pass (7 files: 8 scoring + 7 draft + 9 AI + 4 duel + 4 leaderboard + 4 UI flow + 1 calibration)
npm run typecheck (tsc -b, strict) — clean
npm run lint (oxlint) — 0 warnings, 0 errors (21 files, 116 rules)
npm run build   — clean, dist 239.91 kB JS / 75.25 kB gzip, 7.41 kB CSS
```

Matches the claimed numbers exactly (METHODOLOGY.md §6, PROGRESS.md).

### 2. Calibration numbers — reproduced exactly, all internally consistent

The auditor's re-run of `npm test` printed the same calibration line:
`greedy-vs-greedy player 56.6% / AI 36.6% / draw 6.8% (means 75.62 vs 72.14);
random-vs-greedy player 36.4% / AI 58.1% / draw 5.5% (means 63.20 vs 67.30)`.

Cross-checks against METHODOLOGY.md §7 and CALIBRATION.md:
- Win counts sum to 10,000 per batch: 5,660 + 3,659 + 681 = 10,000 ✓;
  3,645 + 5,805 + 550 = 10,000 ✓
- Component means sum to totals (within 0.01 rounding): Batch A player
  32.62 + 0.01 + 43.01 − 0.01 = 75.63 vs mean 75.62 ✓; Batch B player
  25.01 − 0.26 + 39.25 − 0.80 = 63.20 exactly ✓; Batch B AI
  27.43 + 0.26 + 40.33 − 0.72 = 67.30 exactly ✓
- Gaps: 75.62 − 72.14 = 3.48 ✓; 67.30 − 63.20 = 4.10 ✓;
  75.62 − 63.20 = 12.42 ≈ "~12.4" ✓; synergy 32.62 − 25.01 = 7.61 ≈ "+7.6" ✓;
  balance 43.01 − 39.25 = 3.76 ≈ "+3.8" ✓
- Worked example (§4): player 24 − 4 + 30 − 8 = 42 ✓; AI 24 + 4 + 20 − 8 = 40 ✓,
  and the breakdowns are internally consistent with the formula (e.g. player
  balance +30 = 3 roles × 10 with a 3-hero role triggering the −8 duplicate penalty).

### 3. The two latest fixes — verified in source AND in the live bundle

- (a) "Clear leaderboard" asks first: `src/App.tsx` `handleClearBoard` calls
  `window.confirm('Clear the leaderboard? This removes all saved scores on this device.')`.
  The exact string is present in the live bundle
  `https://abditjikahuripan.github.io/pentadraft/assets/index-DnBhbucl.js` (grep count 1).
  Covered by two UI tests (confirm → cleared; cancel → kept).
- (b) "Play again" returns to the title screen: the result screen's "Play again" button
  calls `backToTitle` (`src/App.tsx`, `data-testid="play-again"`), covered by the full-duel
  UI test (play-again → title → fresh duel with the full 12-hero pool).
- The live bundle hash (`index-DnBhbucl.js`) is identical to a fresh local `npm run build`
  from commit `72204cf` — the live deploy is current.

### 4. Live site + repo status

- `https://abditjikahuripan.github.io/pentadraft/` — HTTP 200, title
  "Pentadraft — Out-draft the machine in 90 seconds" ✓
- `assets/index-DnBhbucl.js` — HTTP 200 ✓; `assets/index-CYYmGEhy.css` referenced ✓
- GitHub API: repo `private: false`, license `spdx_id: MIT`, `default_branch: main` ✓
- Local `main` == `origin/main` at `72204cf`; working tree clean after the audit
  (see F6 — the auditor restored CALIBRATION.md after the test run dirtied it).

### 5. JetBrains evidence — present and as claimed (except F4/F5)

- `.idea/` committed: `draft-duel.iml`, `vcs.xml`, `modules.xml`, `misc.xml`,
  `codeStyles/Project.xml` (INDENT_SIZE 2 ✓), run configurations Dev/Test/Build ✓
- `.junie/guidelines.md` committed: exactly 7 numbered hard rules, matching
  AI_WORKFLOW_STORY.md §2's list ✓
- No `.air/` folder exists — consistent with "JetBrains Air not used" ✓
- No `docs/` screenshots folder exists — consistent with the story's honest gap note ✓
- `vite.config.ts` has `base: '/pentadraft/'` ✓; `package.json` version `0.2.0` ✓
- No `Math.random` calls in `src/` (only comments mentioning it); `Date.now` appears
  once, in `App.tsx:108`, only to seed a duel (the seed is shown on the result screen) ✓
- Category 3 fit: complete loop (title → ban → 90 s duel → score screen), clean reset
  via title screen, offline local top-10 leaderboard, session < 3 minutes ✓

---

## FINDINGS

### F1 — KRITIS (SK compliance): hero name "Vex" is a real League of Legends champion name

**Evidence:**
- `src/shared/heroes.ts:85-86`: `id: 'vex'`, `name: 'Vex Quickblade'` (Striker).
  Also listed in METHODOLOGY.md §3 roster table.
- Web search (verified 8 Dec 2026): **Vex the Gloomist is League of Legends' 157th
  champion**, released by Riot Games on 23 Sep 2021 (Dexerto, GamGem, LoL Wiki).
- Cloud9 rules (SK_COMPLIANCE_STUDY.md §4.2, §4.5): *"dilarang memakai nama/aset
  VALORANT atau LoL asli; semua harus orisinal"* and *"games must use original names,
  artwork, assets and presentation rather than recreating Riot content."*

**Why it matters:** this is a Riot-affiliated hackathon (Cloud9 is a LoL esports org;
LoL head coach is a judge). A hero sharing the exact name of a current LoL champion
is exactly the kind of thing the rule forbids. Whether it would disqualify the entry
is uncertain — the full name differs ("Vex Quickblade" vs "Vex the Gloomist") — but it
is a needless risk with a trivial fix.

**Related near-collision (same finding, lower risk):** "Milo Brightmend"
(`heroes.ts:121-122`) vs LoL champion **Milio the Gentle Flame** (163rd champion,
released 22–23 Mar 2023, verified via search) — one letter apart, and both are
support/healer-type characters (Milo is a Weaver with Rally/Warding; Milio is a
support enchanter). Recommend renaming both.

**Fix:** rename the hero (id + display name + every reference in docs/tests), e.g.
Vex → "Ryn Quickblade" / "Ash Quickblade" (check the replacement against the LoL
roster too), Milo → a clearly distinct name. Re-run tests + calibration + redeploy.

### F2 — MODERATE (false claim): the AI ban is random, not strategic

**Claim (METHODOLOGY.md §5):** *"Ban. The AI bans the hero whose greedy value for the
opponent is highest — it denies the player's best weapon, not a random hero."*
Same claim in PROGRESS.md ("Bans deny the other side's best weapon"), in the
`chooseBan` docstring in `src/engine/ai.ts`, and in the handoff summary
("AI ban rejects opponent's best weapon").

**Evidence (measured by the auditor, temp test, removed afterwards):**
- At ban time both teams are empty, so `evaluatePick(state, side, heroId)` scores
  every hero identically: synergy 0 + counter 0 + balance (10 + 5 spread) = **15**.
  Measured: all 12 heroes → value 15, exactly one distinct value.
- AI ban distribution over 200 seeds is uniform (11–23 bans per hero) — i.e. a
  seeded uniform random pick, not a targeted denial.
- The `chooseBan` test in `src/engine/ai.test.ts` only asserts determinism and
  legality (ban is in the pool); it never asserts the ban targets the opponent's
  best weapon, so the suite cannot catch this.

**Why it matters:** the methodology write-up is a judged submission document.
A judge (or anyone) reading `ai.ts` can see the ban cannot differentiate. The
calibration numbers themselves remain valid (same code path — and note the
simulated player's ban in `playDuel` defaults to the same `chooseBan`, so both
bans in Batch A are equally random), but the narrative about bans is wrong.

**Fix (either):** (a) implement a real ban heuristic — e.g. value each hero by its
average synergy potential across the roster, or by its value inside a typical
greedy 5-hero team — and add a test asserting the ban is not uniform over seeds;
or (b) correct METHODOLOGY.md §5, PROGRESS.md, and the `chooseBan` docstring to
state honestly that the AI ban is seeded-random.

### F3 — MINOR (stale docs): README "Verification" section contradicts the rest of the file

- README "Run it" block: *"npm test … — 35 tests, all passing"* — the suite is now 37.
- README "Verification (8 Dec 2026, VM)": *"npm test — 35/35 pass (… 3 UI flow …)"*
  and *"Not yet verified: a real click-through in an actual browser"* — but the same
  file's "Still to do" section records the real-browser playtest as done
  (8 Dec 17:10 WIB, YOU WIN 42–40), and the suite is 37/37 (4 UI flow + 1 calibration).
- Same staleness in PROGRESS.md's early section (35/35) and in `src/engine/duel.ts`
  docstring ("calibration runs (Jan 2027)" — calibration already ran 8 Dec 2026).

**Fix:** update README to 37/37 with the correct file breakdown and mark the browser
playtest done in the Verification section.

### F4 — MINOR (inaccurate wording): "from the first commit" is literally false

- AI_WORKFLOW_STORY.md §2 and TOOLING.md claim WebStorm was used "from the first
  commit" / "the project was created in WebStorm from the first commit".
- `git show 25b98e3` (Initial commit) contains only `LICENSE` + `README.md` — no
  `.idea/`, no code at all. `.idea/` first appears in `efc723e` (verified via
  `git show --stat efc723e`).
- Substance is fine (same day, very next commit), but the wording is provably
  inaccurate to anyone checking `git log` — and this story is the basis for a
  $1,000 bonus judged on the workflow account.

**Fix:** reword to "from the first code commit (`efc723e`)" / "since the project was
created in WebStorm".

### F5 — MINOR (evidence gap): Junie usage claims have no work log in the repo

- AI_WORKFLOW_STORY.md / TOOLING.md assert Junie "generated the first version of the
  Vite scaffold adaptation, the unit-test skeletons for the scoring engine, and
  reviewed the engine code for edge cases".
- The repo contains no Junie work log — only `.junie/guidelines.md`. BUILD_PLAN.md §2
  item 3 explicitly required *"Junie rules + memory + log ringkasan task Junie yang
  dipakai (prompt → hasil → review manusia)"* — that log was never committed.
- The $1,000 bonus is judged on "how clearly and completely they show the team's use
  of … Junie". The story is honest about the missing screenshots, but the specific
  Junie claims rest on assertion, not on committed evidence.

**Fix:** add a brief Junie work log (even a short `.junie/WORKLOG.md`: task → what was
generated → what human review changed), or soften the claims to what the committed
evidence actually shows.

### F6 — MINOR (hygiene): `npm test` mutates a tracked file

- `src/engine/calibration.test.ts` rewrites `CALIBRATION.md` (new `Generated:`
  timestamp) on every run. The auditor's re-run left `M CALIBRATION.md` in
  `git status` — the diff was only the timestamp (`2026-12-08T13:18:17.064Z` →
  `2026-12-08T14:35:14.093Z`); all numbers identical, which is itself good
  evidence the calibration reproduces exactly.
- The auditor restored the file (`git checkout -- CALIBRATION.md`); tree is clean.

**Fix:** only rewrite the file when the numbers change, or move the timestamp out
of the committed file.

### F7 — MINOR (robustness): leaderboard rendering is not defensive against malformed entries

- `loadEntries` (`src/engine/leaderboard.ts`) validates only `name` (string) and
  `score` (number). `LeaderboardTable.tsx` calls `e.result.toLowerCase()` — a stored
  entry missing `result` would throw and blank the screen.
- Reachable only via tampered localStorage ( `recordResult` always writes all
  fields), so low severity.

**Fix:** validate all fields in `loadEntries`, or use `(e.result ?? 'DRAW')` in the table.

### F8 — TRIVIAL (staleness): AI_WORKFLOW_STORY §6 evidence index omits the docs commits

- The commit list ends at `0046e4a`; the methodology commits `33dce8a` and `72204cf`
  are not listed.

---

## Observations (not findings)

- METHODOLOGY.md §8 honestly discloses that booth mode (second screen / 30 s idle
  auto-reset) is a concept idea, not a built feature — good; BUILD_PLAN.md §3 still
  describes it as part of the design, so keep the methodology's wording in the
  submission, not the plan's.
- Per-hero dominance (pick rates / per-composition win rates) is still unmeasured —
  already disclosed in METHODOLOGY.md §8 as outstanding; the calibration data needed
  for it was not recorded. Worth doing before submission if time allows, since the
  build plan promised it.
- No human-player evaluation exists yet — also already disclosed (§8). This is the
  biggest remaining *product* risk, distinct from the findings above.
- The 30 s Vitest timeout on the UI suite (added to fix flakiness) is a workaround,
  not a root-cause fix for slow tests; acceptable, documented, and verified 8/8.

## Pre-submit checklist (from SK_COMPLIANCE_STUDY.md §4.6) — status after this audit

| Item | Status |
|---|---|
| Devpost registration | Done (per parent context) |
| Built with ≥1 JetBrains tool, `.idea`/`.junie` committed | ✅ (F4/F5 are wording/evidence polish, not missing tools) |
| Category 3 (Event Mini Game) | ✅ fits |
| Public repo + LICENSE in root + MIT detected | ✅ verified via GitHub API |
| Working demo link (GitHub Pages, no login) | ✅ HTTP 200, current bundle |
| Text description + methodology + tooling explanation | ⚠️ methodology contains F2's false ban claim — fix first |
| Demo video ≤3 min, public YouTube | ❌ not yet made (scheduled Jan 2027) |
| New project (after 17 Nov 2026) | ✅ |
| Bonus: AI workflow story URL | ⚠️ exists, but see F4/F5 |
| No real Riot names/assets | ❌ **F1 — "Vex" (and near-miss "Milo") must be renamed** |
| Submit before 13 Jan 2027 02:00 WIB | On track (target 11–12 Jan) |
