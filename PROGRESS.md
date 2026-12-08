# DRAFT DUEL — Progress (8 Dec 2026)

## Done today — full game is PLAYABLE

**Scope jump:** on Abdi's order ("lebih keras dan menarik lagi"), the
build was pulled forward from the 30 Dec–4 Jan window. The game is now
a complete, playable loop in the browser — not a scaffold.

### Engine (new)

- `src/engine/ai.ts` — greedy AI drafter v1: uses the same public
  scoring engine as the player, seeded jitter (±2 points) among
  near-ties for variety. Bans deny the other side's best weapon.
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

## Verification (8 Dec 2026, VM)

- `npm test` — **35/35 pass** (6 files: 8 scoring + 7 draft + 9 AI +
  4 duel + 4 leaderboard + 3 UI flow).
- `npm run typecheck` — clean. `npm run lint` — **0 warnings, 0 errors**.
- `npm run build` — clean (dist: 239.79 kB JS / 75.20 kB gzip,
  7.41 kB CSS).
- Static serve of `dist/` — `index.html`, CSS, JS all **HTTP 200**,
  correct title ("Draft Duel — Out-draft the machine in 90 seconds").

## NOT yet verified (honest)

- **Real click-through in an actual browser** — no headless browser
  (Chromium/Firefox/Playwright/Puppeteer) is available in this VM.
  The full loop is covered by jsdom UI tests instead. Must be checked
  from the GitHub Pages public link at deploy time (25 Dec–4 Jan plan).
- Visual polish of the SVG crests — constructed from simple geometric
  shapes; not yet eyeballed in a real render.

## Still to do (unchanged from BUILD_PLAN.md, except the game core)

- 10,000-duel calibration (5–6 Jan 2027) + honest results in README.
- GitHub repo + GitHub Pages deploy + real-browser playtest.
- Methodology write-up + tooling explanation + `AI_WORKFLOW_STORY.md`.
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
  create `draft-duel` there (needs Abdi's explicit OK — never create
  an account silently).
- **Plan C:** Abdi creates the repo himself (2 minutes at
  github.com/new: name `draft-duel`, Public, README + MIT) and Muse
  pushes the code once access works; or host the demo elsewhere
  (e.g. Vercel/Netlify free tier) while the repo question is settled.
- The game code itself is unaffected — everything lives in this
  workspace (`draft-duel/`) and is ready to push the moment a repo
  exists. Repo creation is not on the critical path until deploy
  (25 Dec–4 Jan).
