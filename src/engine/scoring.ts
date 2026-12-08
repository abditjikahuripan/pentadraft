/**
 * PENTADRAFT — deterministic scoring engine.
 *
 * Pure functions only: same input always produces the same score.
 * No randomness, no model calls, no hidden state.
 *
 * Formula (shown to the player on the score screen):
 *   total = synergy + counter + balance + duplicatePenalty
 *
 * - synergy: +6 per trait shared by a pair of heroes on your team.
 * - counter: +2 per favourable role matchup vs the opponent's draft,
 *   −2 per unfavourable one (role counter cycle, see heroes.ts).
 * - balance: +10 per distinct role on your team, +5 more if no role
 *   appears more than twice.
 * - duplicatePenalty: −8 per hero beyond the second in the same role.
 *
 * These weights are the v1 starting point. They are tuned only from
 * real calibration data (10,000 AI-vs-AI simulations, 8 Dec 2026) and
 * every change is recorded in the README — never guessed silently.
 */
import type { Hero, Role } from '../shared/heroes';
import { sharedTraits, roleCounters } from '../shared/heroes';

export const SYNERGY_PER_SHARED_TRAIT = 6;
export const COUNTER_PER_MATCHUP = 2;
export const BALANCE_PER_ROLE = 10;
export const BALANCE_FULL_SPREAD_BONUS = 5;
export const DUPLICATE_PENALTY_PER_EXTRA = 8;

export interface ScoreBreakdown {
  /** +6 per trait shared by a pair of heroes on your team. */
  synergy: number;
  /** Net role-counter points vs the opponent's draft (can be negative). */
  counter: number;
  /** +10 per distinct role, +5 if no role appears more than twice. */
  balance: number;
  /** −8 per hero beyond the second in the same role (0 or negative). */
  duplicatePenalty: number;
  /** synergy + counter + balance + duplicatePenalty. */
  total: number;
}

/** Count how many heroes of each role are in a team. */
export function countRoles(team: readonly Hero[]): Readonly<Record<Role, number>> {
  const counts: Record<Role, number> = {
    Vanguard: 0,
    Striker: 0,
    Weaver: 0,
    Warden: 0,
  };
  for (const hero of team) counts[hero.role] += 1;
  return counts;
}

function synergyScore(team: readonly Hero[]): number {
  let score = 0;
  for (let i = 0; i < team.length; i++) {
    for (let j = i + 1; j < team.length; j++) {
      score += sharedTraits(team[i], team[j]).length * SYNERGY_PER_SHARED_TRAIT;
    }
  }
  return score;
}

function counterScore(myTeam: readonly Hero[], opponentTeam: readonly Hero[]): number {
  let score = 0;
  for (const mine of myTeam) {
    for (const theirs of opponentTeam) {
      if (roleCounters(mine.role, theirs.role)) score += COUNTER_PER_MATCHUP;
      else if (roleCounters(theirs.role, mine.role)) score -= COUNTER_PER_MATCHUP;
    }
  }
  return score;
}

function balanceScore(team: readonly Hero[]): number {
  if (team.length === 0) return 0;
  const counts = countRoles(team);
  const distinctRoles = (Object.values(counts) as number[]).filter((n) => n > 0).length;
  const maxPerRole = Math.max(...(Object.values(counts) as number[]));
  let score = distinctRoles * BALANCE_PER_ROLE;
  if (maxPerRole <= 2) score += BALANCE_FULL_SPREAD_BONUS;
  return score;
}

function duplicatePenalty(team: readonly Hero[]): number {
  const counts = countRoles(team);
  let penalty = 0;
  for (const n of Object.values(counts) as number[]) {
    if (n > 2) penalty -= (n - 2) * DUPLICATE_PENALTY_PER_EXTRA;
  }
  return penalty;
}

/**
 * Score `myTeam` against `opponentTeam`.
 * Both teams are expected to have 5 heroes, but the function works for
 * any team size (useful for mid-draft previews).
 */
export function scoreDraft(
  myTeam: readonly Hero[],
  opponentTeam: readonly Hero[],
): ScoreBreakdown {
  const synergy = synergyScore(myTeam);
  const counter = counterScore(myTeam, opponentTeam);
  const balance = balanceScore(myTeam);
  const dup = duplicatePenalty(myTeam);
  return { synergy, counter, balance, duplicatePenalty: dup, total: synergy + counter + balance + dup };
}

/** Human-readable one-liner for a breakdown, used on the score screen. */
export function describeScore(b: ScoreBreakdown): string {
  return (
    `+${b.synergy} synergy, ${b.counter >= 0 ? '+' : ''}${b.counter} counter, ` +
    `+${b.balance} balance, ${b.duplicatePenalty} duplicate penalty = ${b.total}`
  );
}
