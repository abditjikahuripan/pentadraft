/**
 * PENTADRAFT — full-duel simulation (pure logic, no UI).
 *
 * Plays a whole duel from a seed: player ban, AI ban, then alternating
 * picks (player first) until both teams have 5 heroes. Used by the unit
 * tests and by the 10,000-duel calibration runs (8 Dec 2026) — the same
 * code path the live game uses, minus the human.
 *
 * A strategy is a function that picks a hero id from the current draft
 * state. The AI drafter (src/engine/ai.ts) is the default strategy.
 */
import { getHero } from '../shared/heroes';
import { banHero, createDraft, isDraftComplete, mulberry32, pickHero } from './draft';
import type { DraftState } from './draft';
import { chooseBan, choosePick } from './ai';
import { scoreDraft } from './scoring';
import type { ScoreBreakdown } from './scoring';

export type Strategy = (
  state: DraftState,
  side: 'me' | 'opponent',
  rand: () => number,
) => string | null;

/** Greedy AI strategy (same logic as the in-game opponent). */
export const greedyStrategy: Strategy = (state, side, rand) => choosePick(state, side, rand);

/** Uniformly random legal pick — the baseline the AI must beat. */
export const randomStrategy: Strategy = (state, _side, rand) => {
  if (state.phase !== 'pick' || state.pool.length === 0) return null;
  return state.pool[Math.floor(rand() * state.pool.length)];
};

/** Random legal ban — the baseline for ban quality. */
export const randomBan: Strategy = (state, _side, rand) => {
  if (state.phase !== 'ban' || state.pool.length === 0) return null;
  return state.pool[Math.floor(rand() * state.pool.length)];
};

export interface DuelResult {
  state: DraftState;
  myScore: ScoreBreakdown;
  aiScore: ScoreBreakdown;
  winner: 'me' | 'opponent' | 'draw';
  /** Pick/ban log in order, for replay and debugging. */
  log: { action: 'ban' | 'pick'; side: 'me' | 'opponent'; heroId: string }[];
}

/**
 * Play one full duel. `myBan`/`myStrategy` drive the player side;
 * the AI side always uses the greedy drafter. Fully deterministic for
 * a given seed and pair of strategies.
 */
export function playDuel(
  seed: number,
  myStrategy: Strategy,
  myBan: Strategy = (state, side, rand) => chooseBan(state, side, rand),
): DuelResult {
  const rand = mulberry32(seed);
  let state = createDraft();
  const log: DuelResult['log'] = [];

  // Ban phase: player bans, then AI bans.
  const myBanPick = myBan(state, 'me', rand);
  if (myBanPick !== null) {
    state = banHero(state, myBanPick) ?? state;
    log.push({ action: 'ban', side: 'me', heroId: myBanPick });
  }
  const aiBanPick = chooseBan(state, 'opponent', rand);
  if (aiBanPick !== null) {
    state = banHero(state, aiBanPick) ?? state;
    log.push({ action: 'ban', side: 'opponent', heroId: aiBanPick });
  }

  // Pick phase: alternate, player first.
  let turn: 'me' | 'opponent' = 'me';
  while (!isDraftComplete(state)) {
    const pick =
      turn === 'me' ? myStrategy(state, 'me', rand) : choosePick(state, 'opponent', rand);
    if (pick === null) break; // strategy failed — should never happen
    const next = pickHero(state, turn, pick);
    if (next === null) break; // illegal pick — should never happen
    state = next;
    log.push({ action: 'pick', side: turn, heroId: pick });
    turn = turn === 'me' ? 'opponent' : 'me';
  }

  const myHeroes = state.myTeam.map(getHero);
  const aiHeroes = state.opponentTeam.map(getHero);
  const myScore = scoreDraft(myHeroes, aiHeroes);
  const aiScore = scoreDraft(aiHeroes, myHeroes);
  const winner =
    myScore.total > aiScore.total ? 'me' : aiScore.total > myScore.total ? 'opponent' : 'draw';
  return { state, myScore, aiScore, winner, log };
}
