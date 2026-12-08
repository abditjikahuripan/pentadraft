/**
 * DRAFT DUEL — AI drafter v1 (deterministic, seeded).
 *
 * The AI uses the same public scoring engine as the player
 * (src/engine/scoring.ts) — no hidden knowledge, no model calls.
 * Greedy pick: simulate adding each candidate hero to the AI team and
 * keep the best resulting score. To avoid a perfectly predictable
 * opponent, candidates within 2 points of the best are chosen with the
 * seeded RNG — the duel is still fully reproducible from its seed.
 *
 * Bans deny the other side's best weapon: the AI bans the hero whose
 * greedy value for the *opponent* is highest.
 *
 * No Math.random anywhere — callers pass the seeded rand from
 * mulberry32 (src/engine/draft.ts).
 */
import { getHero } from '../shared/heroes';
import { scoreDraft } from './scoring';
import type { DraftState } from './draft';

/** Jitter window: candidates this close to the best are equally eligible. */
export const AI_JITTER_WINDOW = 2;

/**
 * Score `side`'s team would have after adding `heroId`,
 * against the other side's current team.
 */
export function evaluatePick(
  state: DraftState,
  side: 'me' | 'opponent',
  heroId: string,
): number {
  const team = (side === 'me' ? state.myTeam : state.opponentTeam).map(getHero);
  const opponent = (side === 'me' ? state.opponentTeam : state.myTeam).map(getHero);
  return scoreDraft([...team, getHero(heroId)], opponent).total;
}

/**
 * Pick the best hero for `side` from the pool (greedy + seeded jitter).
 * Returns null when picking is not possible (wrong phase / empty pool /
 * team already full).
 */
export function choosePick(
  state: DraftState,
  side: 'me' | 'opponent',
  rand: () => number,
): string | null {
  if (state.phase !== 'pick' || state.pool.length === 0) return null;
  const team = side === 'me' ? state.myTeam : state.opponentTeam;
  if (team.length >= 5) return null;

  const valued = state.pool.map((id) => ({ id, value: evaluatePick(state, side, id) }));
  const best = Math.max(...valued.map((v) => v.value));
  const nearBest = valued.filter((v) => v.value >= best - AI_JITTER_WINDOW);
  return nearBest[Math.floor(rand() * nearBest.length)].id;
}

/**
 * Ban the hero that would be most valuable to the *other* side right
 * now. Returns null when banning is not possible.
 */
export function chooseBan(
  state: DraftState,
  side: 'me' | 'opponent',
  rand: () => number,
): string | null {
  if (state.phase !== 'ban' || state.pool.length === 0) return null;
  const other: 'me' | 'opponent' = side === 'me' ? 'opponent' : 'me';
  const valued = state.pool.map((id) => ({ id, value: evaluatePick(state, other, id) }));
  const best = Math.max(...valued.map((v) => v.value));
  const nearBest = valued.filter((v) => v.value >= best - AI_JITTER_WINDOW);
  return nearBest[Math.floor(rand() * nearBest.length)].id;
}

/**
 * Suggestion used when the player's timer runs out: the same greedy
 * logic, labelled as an auto-pick in the UI.
 */
export function suggestPick(
  state: DraftState,
  side: 'me' | 'opponent',
  rand: () => number,
): string | null {
  return choosePick(state, side, rand);
}
