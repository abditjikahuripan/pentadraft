/**
 * Unit tests for the AI drafter.
 *
 * Guarantees: determinism (same state + seed → same pick), legality
 * (never picks a banned or out-of-pool hero), greediness (the chosen
 * pick is within the jitter window of the best available), and skill
 * (the greedy AI beats a random drafter over seeded duels).
 */
import { describe, expect, it } from 'vitest';
import { banHero, createDraft, mulberry32, pickHero } from './draft';
import { chooseBan, choosePick, evaluatePick } from './ai';
import { playDuel, randomStrategy } from './duel';
import { getHero } from '../shared/heroes';

describe('choosePick', () => {
  it('is deterministic for the same state and seed', () => {
    const d = banHero(banHero(createDraft(), 'kael')!, 'vex')!;
    expect(choosePick(d, 'me', mulberry32(7))).toBe(choosePick(d, 'me', mulberry32(7)));
  });

  it('only picks heroes still in the pool', () => {
    let d = banHero(banHero(createDraft(), 'kael')!, 'vex')!;
    const rand = mulberry32(11);
    for (let i = 0; i < 5; i++) {
      const pick = choosePick(d, 'me', rand);
      expect(pick).not.toBeNull();
      expect(d.pool).toContain(pick!);
      d = pickHero(d, 'me', pick!)!;
      const aiPick = choosePick(d, 'opponent', rand);
      expect(aiPick).not.toBeNull();
      expect(d.pool).toContain(aiPick!);
      d = pickHero(d, 'opponent', aiPick!)!;
    }
    expect(d.phase).toBe('done');
    expect(choosePick(d, 'me', rand)).toBeNull();
  });

  it('picks within the jitter window of the best available value', () => {
    const d = banHero(banHero(createDraft(), 'kael')!, 'vex')!;
    const rand = mulberry32(3);
    const pick = choosePick(d, 'me', rand)!;
    const values = d.pool.map((id) => evaluatePick(d, 'me', id));
    const best = Math.max(...values);
    expect(evaluatePick(d, 'me', pick)).toBeGreaterThanOrEqual(best - 2);
  });

  it('never picks a hero the opponent already took', () => {
    let d = banHero(banHero(createDraft(), 'kael')!, 'vex')!;
    d = pickHero(d, 'opponent', 'bruna')!;
    const rand = mulberry32(5);
    for (let i = 0; i < 20; i++) {
      expect(choosePick(d, 'me', rand)).not.toBe('bruna');
    }
  });
});

describe('chooseBan', () => {
  it('is deterministic and bans a hero from the pool', () => {
    const d = createDraft();
    const ban = chooseBan(d, 'opponent', mulberry32(9));
    expect(ban).toBe(chooseBan(d, 'opponent', mulberry32(9)));
    expect(ban).not.toBeNull();
    expect(d.pool).toContain(ban!);
  });

  it('returns null outside the ban phase', () => {
    const d = banHero(banHero(createDraft(), 'kael')!, 'vex')!;
    expect(d.phase).toBe('pick');
    expect(chooseBan(d, 'opponent', mulberry32(1))).toBeNull();
  });
});

describe('AI skill vs random', () => {
  it('greedy AI outscores a random drafter over 50 seeded duels', () => {
    let aiTotal = 0;
    let randomTotal = 0;
    let aiWins = 0;
    for (let seed = 1; seed <= 50; seed++) {
      // Greedy plays the 'me' side, random plays the 'opponent' side via
      // the duel's AI slot: swap by playing greedy as opponent instead.
      const r = playDuel(seed, randomStrategy);
      aiTotal += r.aiScore.total;
      randomTotal += r.myScore.total;
      if (r.winner === 'opponent') aiWins++;
    }
    expect(aiTotal / 50).toBeGreaterThan(randomTotal / 50);
    expect(aiWins).toBeGreaterThanOrEqual(30); // AI wins at least 60%
  });

  it('a greedy-vs-greedy duel is deterministic', () => {
    const a = playDuel(42, (s, side, rand) => choosePick(s, side, rand));
    const b = playDuel(42, (s, side, rand) => choosePick(s, side, rand));
    expect(b.log).toEqual(a.log);
    expect(b.myScore).toEqual(a.myScore);
  });

  it('every hero in the fixture is a known hero', () => {
    const r = playDuel(1, randomStrategy);
    for (const entry of r.log) expect(() => getHero(entry.heroId)).not.toThrow();
  });
});
