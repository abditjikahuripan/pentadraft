/**
 * PENTADRAFT — draft-state helpers (pure functions, no UI).
 *
 * A duel draft: each side picks 5 heroes, alternating, from a shared
 * pool of 12 that shrinks as heroes are taken (Fearless-style — a hero
 * picked once cannot be picked again). One ban per side happens before
 * the first pick. All state transitions return new objects; nothing is
 * mutated in place, so any draft can be replayed from its pick log.
 */
import { HEROES } from '../shared/heroes';

export const TEAM_SIZE = 5;
export const BANS_PER_SIDE = 1;

/** Hero ids still available to pick. */
export type Pool = readonly string[];

export interface DraftState {
  pool: Pool;
  bans: readonly string[];
  myTeam: readonly string[];
  opponentTeam: readonly string[];
  /** 'ban' until both sides banned, then 'pick' until both teams are full. */
  phase: 'ban' | 'pick' | 'done';
}

export function createDraft(bannedFirst: readonly string[] = []): DraftState {
  const pool = HEROES.map((h) => h.id).filter((id) => !bannedFirst.includes(id));
  return {
    pool,
    bans: [...bannedFirst],
    myTeam: [],
    opponentTeam: [],
    phase: bannedFirst.length >= BANS_PER_SIDE * 2 ? 'pick' : 'ban',
  };
}

/** Ban a hero (removes it from the pool). Returns null if not allowed. */
export function banHero(state: DraftState, heroId: string): DraftState | null {
  if (state.phase !== 'ban') return null;
  if (!state.pool.includes(heroId)) return null;
  const bans = [...state.bans, heroId];
  return {
    pool: state.pool.filter((id) => id !== heroId),
    bans,
    myTeam: state.myTeam,
    opponentTeam: state.opponentTeam,
    phase: bans.length >= BANS_PER_SIDE * 2 ? 'pick' : 'ban',
  };
}

/**
 * Pick a hero for one side. Returns null if the pick is illegal
 * (wrong phase, hero not in pool, or that side already has 5 heroes).
 */
export function pickHero(
  state: DraftState,
  side: 'me' | 'opponent',
  heroId: string,
): DraftState | null {
  if (state.phase !== 'pick') return null;
  if (!state.pool.includes(heroId)) return null;
  const team = side === 'me' ? state.myTeam : state.opponentTeam;
  if (team.length >= TEAM_SIZE) return null;
  const myTeam = side === 'me' ? [...team, heroId] : state.myTeam;
  const opponentTeam = side === 'opponent' ? [...team, heroId] : state.opponentTeam;
  const done = myTeam.length === TEAM_SIZE && opponentTeam.length === TEAM_SIZE;
  return {
    pool: state.pool.filter((id) => id !== heroId),
    bans: state.bans,
    myTeam,
    opponentTeam,
    phase: done ? 'done' : 'pick',
  };
}

/** True when both teams have 5 heroes. */
export function isDraftComplete(state: DraftState): boolean {
  return state.phase === 'done';
}

/**
 * Deterministic PRNG (mulberry32) — the AI drafter and the calibration
 * simulations use this, never Math.random, so every duel is reproducible
 * from its seed.
 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher–Yates shuffle driven by a seeded RNG (deterministic). */
export function seededShuffle<T>(items: readonly T[], seed: number): T[] {
  const rand = mulberry32(seed);
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
