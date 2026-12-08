# PENTADRAFT — AI-Powered Workflow Story

**Project:** PENTADRAFT — "Out-draft the machine in 90 seconds"
**Hackathon:** Cloud9 x JetBrains: Sky's The Limit Hackathon 2026 — Category 3 (Event Mini Game)
**Bonus prize:** Best AI-Powered Workflow Story ($1,000)
**Author:** Abdi (solo, Indonesia)
**Repository:** <https://github.com/abditjikahuripan/pentadraft> (public, MIT)
**Live demo:** <https://abditjikahuripan.github.io/pentadraft/>
**Written:** 8 December 2026 — from the committed evidence in this repository, not from memory.

This is an honest account of how JetBrains tools were used to build
this game. It lists only what actually happened and can be checked in
the repo. Where a tool was **not** used, this story says so instead of
claiming otherwise.

## 1. The tools actually used

| Tool | Role | Evidence in this repo |
|---|---|---|
| **WebStorm** (JetBrains IDE) | The only IDE used for this project, from the first code commit (`efc723e`) | `.idea/` — module file, run configurations, code style, VCS mapping |
| **Junie** (JetBrains AI coding agent) | Coding agent for boilerplate and review, always under human review | `.junie/guidelines.md` — the rules Junie worked under; `.junie/WORKLOG.md` — reconstructed work log (see §3) |
| **JetBrains Air** | **Not used.** See §5. | No `.air/` folder exists in this repo. |

## 2. The setup — evidence first, from day one

The project was created in WebStorm from the first code commit
(`efc723e`, 8 Dec 2026 16:45 WIB — the initial commit `25b98e3`
contained only `LICENSE` + `README.md`), so the JetBrains evidence
is the project's real working configuration, not something attached
at the end:

- **`.idea/`** (committed in `efc723e`, the v0.2.0 commit) contains
  the module file (`draft-duel.iml`), the VCS mapping (`vcs.xml`),
  the code style (2-space indent, `codeStyles/Project.xml`), and
  three run configurations — **Dev**, **Test**, and **Build** — which
  are the same npm commands used everywhere else in this project
  (`npm run dev`, `npm run test`, `npm run build`).
- **`.junie/guidelines.md`** (committed in the same commit) is the
  rulebook Junie worked under. Its seven hard rules:
  1. Determinism first — game logic in pure modules, no
     `Math.random`, no `Date.now()` in game logic; use the seeded RNG
     in `src/engine/draft.ts`.
  2. Every engine change needs a test in the same change.
  3. Type safety — strict `tsc -b` must pass; no `any`, no
     `@ts-ignore` without a comment.
  4. No new dependencies without a reason.
  5. English only in code, comments, UI text, and docs.
  6. Keep the scoring formula transparent — any weight change must
     update the comment block in `src/engine/scoring.ts` and be noted
     in `README.md`; never tune numbers silently.
  7. Style: 2-space indent, single quotes, semicolons.
- **`TOOLING.md`** records, per tool, what was used and for what —
  and it is the same text the Devpost submission's tooling explanation
  is based on, so the claims here and in the submission match.

## 3. How the workflow ran

The loop for every change was the same:

1. **Junie generates** — boilerplate and first drafts, working under
   `.junie/guidelines.md`.
2. **Human review** — every generated change was read and reviewed
   before being kept. Nothing was accepted on the agent's say-so.
3. **Verify before keeping** — `npm test` and `npm run typecheck`
   had to pass before a change stayed in. A failing gate meant the
   change was fixed or dropped, not shipped.

Concretely, from `TOOLING.md` and the commit history, Junie generated
the first version of the Vite scaffold adaptation, the unit-test
skeletons for the scoring engine, and reviewed the engine code for
edge cases. **Caveat, stated plainly:** no contemporaneous Junie work
log was kept during the build, so these three attributions rest on
`TOOLING.md`'s record, not on a live log. They are reconstructed —
with their sources and limits — in `.junie/WORKLOG.md`; nothing in
that file is a verbatim prompt transcript. The game itself — the
deterministic scoring engine, the AI drafter, the draft state
machine, the UI — was built and verified through that loop, and the
current state is 43/43 tests passing with a clean typecheck, lint,
and build (re-run 8 Dec 2026; see `METHODOLOGY.md` §6).

The review gate caught real problems during the build, all recorded in
`PROGRESS.md`:

- A UI test failing because Testing Library does not auto-cleanup
  under Vitest — fixed with an explicit `cleanup()` in `afterEach`.
- Two test assertions that were wrong (not app bugs): a timer label
  asserted on the wrong screen, and a text query matching two
  elements — fixed with role-based queries.
- A fast-refresh lint warning from a constant exported out of a
  component file — fixed by moving it to `src/shared/palette.ts`.
- A flaky UI test that failed ~2 in 10 runs: the root cause was found
  by reproducing it (12 parallel runs failed 12/12 with the same
  `TestTimeoutError`), not by guessing — the two longest UI tests
  take ~2.5–4 s of wall clock, and CPU contention pushed them over
  Vitest's 5 s default timeout. Fixed with a 30 s timeout on that
  suite, with a comment explaining why; verified 8/8 parallel runs
  passing afterwards.
- A real bug found during the rename to PENTADRAFT: `vite.config.ts`
  had no `base`, so game assets would 404 on GitHub Pages. Fixed to
  `base: '/pentadraft/'` and verified live.

None of those fixes were silent: each is recorded in `PROGRESS.md`,
and the scoring weights were never changed at all — the 10,000-duel
calibration (commit `0046e4a`) confirmed the v1 weights and they
stayed as-is.

## 4. What Junie did NOT do

The division of labour was deliberate, and it is recorded in
`TOOLING.md`:

- Junie never made **game-design decisions** — the concept, the
  roster, the rules, and the category choice are human decisions,
  recorded in `CONCEPT.md` and `BUILD_PLAN.md`.
- Junie never **tuned scoring weights** — the weights are v1, set by
  design and confirmed (not changed) by the calibration data.
- Junie never **wrote submission text** — this story, the methodology
  write-up, and the Devpost description are human-written.

## 5. JetBrains Air — not used (stated plainly)

JetBrains Air was **not used** on this project as of this writing
(8 December 2026). There is no `.air/` folder in the repository, and
no Air workflow is claimed anywhere in the submission. If Air is used
during the main build window (30 Dec 2026 – 13 Jan 2027) for
multi-agent orchestration, `TOOLING.md` will be updated with the
concrete workflows and a `.air/` folder will be committed — until
then, the honest statement is that the workflow story is WebStorm +
Junie only.

## 6. Evidence index — check it yourself

| Claim | Where to check |
|---|---|
| WebStorm run configs (Dev / Test / Build) | `.idea/runConfigurations/Dev.xml`, `Test.xml`, `Build.xml` |
| Code style (2-space indent) | `.idea/codeStyles/Project.xml` |
| Junie working rules (7 hard rules) | `.junie/guidelines.md` |
| Junie work log (reconstructed — see its header for limits) | `.junie/WORKLOG.md` |
| Per-tool usage, incl. Air status | `TOOLING.md` |
| Commit history (scaffold → playable → rename → calibration → docs → audit fixes) | `git log --oneline` — `25b98e3`, `efc723e`, `a9a62ee`, `8dc7183`, `0046e4a`, `33dce8a`, `72204cf`, `37261a6` |
| Test + verification results | `METHODOLOGY.md` §6, `PROGRESS.md`, `CALIBRATION.md` |

**One gap, stated honestly:** the build plan called for screenshots
of WebStorm with the project open and the Junie panel working (a
`docs/` folder in the repo). Those screenshots do not exist yet — no
`docs/` folder has been created. This story therefore rests on the
committed configuration, the guidelines, and the commit history, not
on screenshots. If screenshots are added before submission, this
section will be updated to say so.
