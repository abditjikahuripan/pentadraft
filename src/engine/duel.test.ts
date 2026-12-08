/**
 * Unit tests for full-duel simulation: a duel always completes with
 * two full teams, the pick/ban log is replayable, and the winner
 * matches the score comparison.
 */
import { describe, expect, it } from 'vitest';
import { playDuel, randomStrategy, greedyStrategy } from './duel';

describe('playDuel', () => {
  it('completes with two teams of 5 and an empty pool', () => {
    const r = playDuel(1, greedyStrategy);
    expect(r.state.phase).toBe('done');
    expect(r.state.myTeam).toHaveLength(5);
    expect(r.state.opponentTeam).toHaveLength(5);
    expect(r.state.pool).toHaveLength(0);
    expect(r.state.bans).toHaveLength(2);
    expect(r.log.filter((l) => l.action === 'pick')).toHaveLength(10);
    expect(r.log.filter((l) => l.action === 'ban')).toHaveLength(2);
  });

  it('is deterministic for a given seed and strategies', () => {
    const a = playDuel(123, randomStrategy);
    const b = playDuel(123, randomStrategy);
    expect(b).toEqual(a);
    expect(playDuel(124, randomStrategy).log).not.toEqual(a.log);
  });

  it('winner matches the score comparison', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const r = playDuel(seed, randomStrategy);
      const expected =
        r.myScore.total > r.aiScore.total
          ? 'me'
          : r.aiScore.total > r.myScore.total
            ? 'opponent'
            : 'draw';
      expect(r.winner).toBe(expected);
      // No hero appears twice across both teams or bans.
      const used = [...r.state.myTeam, ...r.state.opponentTeam, ...r.state.bans];
      expect(new Set(used).size).toBe(used.length);
    }
  });

  it('score breakdowns sum to their totals', () => {
    const r = playDuel(7, greedyStrategy);
    for (const b of [r.myScore, r.aiScore]) {
      expect(b.synergy + b.counter + b.balance + b.duplicatePenalty).toBe(b.total);
    }
  });
});
