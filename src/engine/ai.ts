/**
 * PENTADRAFT — AI drafter v1 (deterministic, seeded).
 *
 * The AI uses the same public scoring engine as the player
 * (src/engine/scoring.ts) — no hidden knowledge, no model calls.
 * Greedy pick: simulate adding each candidate hero to the AI team and
 * keep the best resulting score. To avoid a perfectly predictable
 * opponent, candidates within 2 points of the best are chosen with the
 * seeded RNG — the duel is still fully reproducible from its seed.
 *
 * Bans deny the most flexible building block: the AI bans a hero with
 * the highest synergy potential against the pool (see `banValue`) —
 * the hero that shares the most traits with the heroes still
 * available, i.e. the one that would fit into the most good drafts.
 * At ban time both teams are empty, so a hero's potential is the same
 * for either side; the ban denies it to whoever would have taken it.
 *
 * No Math.random anywhere — callers pass the seeded rand from
 * mulberry32 (src/engine/draft.ts).
 */
import { getHero, sharedTraits } from '../shared/heroes';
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

/** Jitter window for bans: candidates this close to the best ban value are equally eligible. */
export const BAN_JITTER_WINDOW = 1;

/**
 * Synergy potential of a hero: the number of traits it shares with
 * the other heroes still in the pool (each shared trait with each
 * other hero counts once). A hero with a high potential is the most
 * flexible building block of a good draft — it fits into many
 * high-synergy teams — so denying it hurts the opponent the most.
 *
 * With the full 12-hero pool the values are: Wren 6; Korr, Bruna,
 * Durn, Lyra, Orin, Fenris 5; Kito, Sable 4; Ryn, Tessa 3; Zara 2.
 * (The average per other hero would rank identically, because the
 * pool size is fixed at ban time, so the integer total is used
 * directly.)
 */
export function banValue(state: DraftState, heroId: string): number {
  const hero = getHero(heroId);
  return state.pool
    .filter((id) => id !== heroId)
    .reduce((sum, id) => sum + sharedTraits(hero, getHero(id)).length, 0);
}

/**
 * Ban a hero with (near-)top synergy potential against the pool.
 * The ban is targeted, not uniform: only heroes within
 * BAN_JITTER_WINDOW of the best value can be banned, so low-potential
 * heroes (e.g. Zara, value 2) are never banned. The seeded RNG only
 * breaks ties among the near-best, so the ban stays deterministic
 * for a given seed. Returns null when banning is not possible.
 */
export function chooseBan(
  state: DraftState,
  _side: 'me' | 'opponent',
  rand: () => number,
): string | null {
  if (state.phase !== 'ban' || state.pool.length === 0) return null;
  const valued = state.pool.map((id) => ({ id, value: banValue(state, id) }));
  const best = Math.max(...valued.map((v) => v.value));
  const nearBest = valued.filter((v) => v.value >= best - BAN_JITTER_WINDOW);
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
