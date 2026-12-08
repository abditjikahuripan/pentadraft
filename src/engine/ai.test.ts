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
import { BAN_JITTER_WINDOW, banValue, chooseBan, choosePick, evaluatePick } from './ai';
import { playDuel, randomBan, randomStrategy } from './duel';
import { getHero } from '../shared/heroes';

describe('choosePick', () => {
  it('is deterministic for the same state and seed', () => {
    const d = banHero(banHero(createDraft(), 'korr')!, 'ryn')!;
    expect(choosePick(d, 'me', mulberry32(7))).toBe(choosePick(d, 'me', mulberry32(7)));
  });

  it('only picks heroes still in the pool', () => {
    let d = banHero(banHero(createDraft(), 'korr')!, 'ryn')!;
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
    const d = banHero(banHero(createDraft(), 'korr')!, 'ryn')!;
    const rand = mulberry32(3);
    const pick = choosePick(d, 'me', rand)!;
    const values = d.pool.map((id) => evaluatePick(d, 'me', id));
    const best = Math.max(...values);
    expect(evaluatePick(d, 'me', pick)).toBeGreaterThanOrEqual(best - 2);
  });

  it('never picks a hero the opponent already took', () => {
    let d = banHero(banHero(createDraft(), 'korr')!, 'ryn')!;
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
    const d = banHero(banHero(createDraft(), 'korr')!, 'ryn')!;
    expect(d.phase).toBe('pick');
    expect(chooseBan(d, 'opponent', mulberry32(1))).toBeNull();
  });

  it('banValue ranks heroes by synergy potential (exact values)', () => {
    const d = createDraft();
    // Wren shares Rally with Korr/Durn/Lyra (3) and Warding with
    // Bruna/Orin/Fenris (3): 6. Zara shares Swift with Ryn (1) and
    // Surge with Tessa (1): 2. Korr shares Fortify with Bruna/Orin
    // (2) and Rally with Durn/Lyra/Wren (3): 5.
    expect(banValue(d, 'wren')).toBe(6);
    expect(banValue(d, 'korr')).toBe(5);
    expect(banValue(d, 'kito')).toBe(4);
    expect(banValue(d, 'ryn')).toBe(3);
    expect(banValue(d, 'zara')).toBe(2);
  });

  it('bans only near-best heroes — never a low-potential hero, and the top hero does get banned', () => {
    const d = createDraft();
    const values = d.pool.map((id) => ({ id, value: banValue(d, id) }));
    const best = Math.max(...values.map((v) => v.value));
    const bans = new Map<string, number>();
    for (let seed = 1; seed <= 500; seed++) {
      const ban = chooseBan(d, 'opponent', mulberry32(seed))!;
      expect(d.pool).toContain(ban);
      expect(banValue(d, ban)).toBeGreaterThanOrEqual(best - BAN_JITTER_WINDOW);
      bans.set(ban, (bans.get(ban) ?? 0) + 1);
    }
    // Lowest-potential heroes are outside the jitter window, so a
    // uniform-random ban would hit them ~1/12 of the time — observing
    // zero bans over 500 seeds proves the ban is targeted, not uniform.
    expect(bans.get('zara') ?? 0).toBe(0);
    expect(bans.get('ryn') ?? 0).toBe(0);
    expect(bans.get('tessa') ?? 0).toBe(0);
    // The single best hero is always eligible, so it must be banned
    // at least once over 500 seeds.
    expect(bans.get('wren') ?? 0).toBeGreaterThan(0);
  });
});

describe('AI skill vs random', () => {
  it('greedy AI outscores a random drafter over 200 seeded duels', () => {
    // Same setup as calibration Batch B: the random side bans and
    // picks uniformly at random, the AI side uses the greedy drafter
    // with the targeted ban. 200 duels (not 50) because the old
    // 50-duel threshold sat exactly on the measured value (30/50)
    // and had no margin; at 200 duels the measured AI win rate is
    // 65.0% (130/200) and the mean gap is ~5.9 points, so the
    // thresholds below (55% wins, higher mean) leave real margin.
    let aiTotal = 0;
    let randomTotal = 0;
    let aiWins = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const r = playDuel(seed, randomStrategy, randomBan);
      aiTotal += r.aiScore.total;
      randomTotal += r.myScore.total;
      if (r.winner === 'opponent') aiWins++;
    }
    expect(aiTotal / 200).toBeGreaterThan(randomTotal / 200);
    expect(aiWins).toBeGreaterThanOrEqual(110); // AI wins at least 55%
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
