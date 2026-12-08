# Junie Guidelines — PENTADRAFT

These are the working rules for Junie (JetBrains AI coding agent) on this
project. They apply to every task Junie performs here.

## Project facts

- **PENTADRAFT** — a 90-second pentadraft mini game for the Cloud9 x
  JetBrains hackathon, Category 3 (Event Mini Game). Deadline: 13 Jan 2027
  02:00 WIB.
- Stack: TypeScript (strict) + Vite + React 19 + Vitest. No backend, no
  database, no API keys. Demo is hosted on GitHub Pages.
- All heroes are **fictional and original**. Never introduce names,
  artwork, stats, or data from VALORANT, League of Legends, or any other
  Riot Games title. Never fetch or commit GRID starter data.

## Hard rules

1. **Determinism first.** Game logic lives in pure TypeScript modules
   under `src/engine/` — no `Math.random`, no `Date.now()` in game
   logic. Use the seeded RNG in `src/engine/draft.ts` (`mulberry32`).
2. **Every engine change needs a test.** New scoring/draft behaviour must
   ship with Vitest assertions in the same change. Run `npm test` before
   declaring a task done.
3. **Type safety.** `npm run typecheck` (`tsc -b`, strict) must pass.
   Use `import type` for type-only imports. No `any`, no `@ts-ignore`
   without a comment explaining why.
4. **No new dependencies without a reason.** The game must run with zero
   runtime dependencies beyond React. Ask before adding any package.
5. **English only** in code, comments, UI text, and docs (the hackathon
   requires English submission materials).
6. **Keep the scoring formula transparent.** If you change a weight in
   `src/engine/scoring.ts`, update the comment block above the formula
   and note the change in README.md — never tune numbers silently.
7. **Style:** 2-space indent, single quotes, semicolons (see
   `.idea/codeStyles/Project.xml`).

## How to work

- Small, reviewable changes. One concern per change.
- After generating code, run `npm test` and `npm run typecheck` and
  report the results honestly — including failures.
- If a request conflicts with these guidelines or the hackathon rules
  (e.g. using Riot assets), say so and do not do it.
