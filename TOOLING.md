# TOOLING.md — How this project uses JetBrains tools

PENTADRAFT is built for the **Cloud9 x JetBrains: Sky's The Limit
Hackathon 2026** (Category 3: Event Mini Game). The hackathon rules
require the project to be built with **at least one JetBrains tool**,
and the submission guidance explicitly encourages committing the
`.idea`, `.junie`, or `.air` folder as proof. This file documents
exactly what was used and for what — it is also the basis of the
"Tooling Explanation" in the Devpost submission form.

## WebStorm (JetBrains IDE) — the primary IDE

- **Role:** the only IDE used for this project, from the first code
  commit (`efc723e` — the initial commit `25b98e3` contained only
  `LICENSE` + `README.md`). All code in this repo was written,
  refactored, debugged, and tested from WebStorm.
- **Evidence in this repo:**
  - `.idea/` — module file, run configurations (`Dev`, `Test`,
    `Build`), code style (2-space indent, single quotes), VCS mapping.
  - Run configurations are the same commands used in CI and in the
    README (`npm run dev`, `npm run test`, `npm run build`).
- **What it was used for:** TypeScript + React development, refactoring
  the engine into pure modules, running Vitest from the IDE, and
  debugging the draft/scoring logic.

## Junie (JetBrains AI Coding Agent) — AI coding agent

- **Role:** coding agent for boilerplate and review, always under human
  review. Junie generated the first version of the Vite scaffold
  adaptation, the unit-test skeletons for the scoring engine, and
  reviewed the engine code for edge cases.
- **Evidence in this repo:**
  - `.junie/guidelines.md` — the project rules Junie worked under
    (determinism, tests for every engine change, no Riot assets, no
    new dependencies without a reason).
  - Every Junie-generated change was reviewed and verified by running
    `npm test` and `npm run typecheck` before being kept.
- **What it was NOT used for:** Junie never made game-design decisions,
  never tuned scoring weights, and never wrote submission text. Those
  stayed human decisions, recorded in `CONCEPT.md` / `BUILD_PLAN.md`.

## JetBrains Air — orchestration (if used)

- **Status (prep phase, Dec 2026): not yet used.** If Air is used
  during the main build window (30 Dec 2026 – 13 Jan 2027) for
  multi-agent orchestration, this section will be updated with the
  concrete workflows and a `.air/` folder will be committed.
  Nothing is claimed here that has not actually happened.

## Honesty note

Tooling claims in the Devpost submission will match this file exactly.
No tool is listed that was not actually used on this project.
