/**
 * Unit tests for the deterministic scoring engine.
 *
 * The engine is the heart of PENTADRAFT, so its guarantees are tested
 * directly: determinism (same input → same score), a deliberately strong
 * draft beats a deliberately weak one, and a strong draft beats the
 * average of seeded random drafts.
 *
 * Fixtures (hand-computed, see comments):
 * - STRONG: kael, bruna, lyra, ryn, orin — 4 roles, shared traits
 *   (Fortify/Rally/Warding chains), synergy 30, balance 45.
 * - WEAK: kael, bruna, ryn, zara, kito — only 2 roles, 3 Strikers,
 *   synergy 18, balance 20, duplicate penalty −8.
 * - OPPONENT (fixed for both): durn, sable, wren, tessa, fenris.
 *   Counter vs this opponent is 0 for both teams, so the comparison
 *   isolates synergy + balance + duplicate penalty.
 *   STRONG total = 30 + 0 + 45 + 0 = 75.
 *   WEAK total   = 18 + 0 + 20 − 8 = 30.
 */
import { describe, expect, it } from 'vitest';
import { HEROES, getHero } from '../shared/heroes';
import { scoreDraft, describeScore, countRoles } from './scoring';
import { seededShuffle } from './draft';

const strong = ['kael', 'bruna', 'lyra', 'ryn', 'orin'].map(getHero);
const weak = ['kael', 'bruna', 'ryn', 'zara', 'kito'].map(getHero);
const opponent = ['durn', 'sable', 'wren', 'tessa', 'fenris'].map(getHero);

describe('scoreDraft', () => {
  it('is deterministic: same input gives the same breakdown', () => {
    const first = scoreDraft(strong, opponent);
    const second = scoreDraft(strong, opponent);
    expect(second).toEqual(first);
    expect(first.total).toBe(75);
  });

  it('does not depend on team order', () => {
    const shuffled = [...strong].reverse();
    expect(scoreDraft(shuffled, opponent).total).toBe(scoreDraft(strong, opponent).total);
  });

  it('breakdown parts sum to the total', () => {
    const b = scoreDraft(strong, opponent);
    expect(b.synergy + b.counter + b.balance + b.duplicatePenalty).toBe(b.total);
    expect(describeScore(b)).toContain('= 75');
  });

  it('strong draft beats weak draft', () => {
    const strongScore = scoreDraft(strong, opponent);
    const weakScore = scoreDraft(weak, opponent);
    expect(strongScore.total).toBe(75);
    expect(weakScore.total).toBe(30);
    expect(strongScore.total).toBeGreaterThan(weakScore.total);
  });

  it('strong draft beats the average of seeded random drafts', () => {
    const strongTotal = scoreDraft(strong, opponent).total;
    const totals: number[] = [];
    for (let seed = 1; seed <= 50; seed++) {
      const randomTeam = seededShuffle(HEROES, seed).slice(0, 5);
      totals.push(scoreDraft(randomTeam, opponent).total);
    }
    const mean = totals.reduce((a, b) => a + b, 0) / totals.length;
    const beaten = totals.filter((t) => strongTotal > t).length;
    expect(strongTotal).toBeGreaterThan(mean);
    expect(beaten).toBeGreaterThanOrEqual(35); // beats at least 70% of random drafts
  });

  it('counter component: a full Striker team crushes a Weaver team', () => {
    const strikers = ['ryn', 'zara', 'kito', 'ryn', 'zara'].map(getHero);
    const weavers = ['lyra', 'sable', 'wren', 'lyra', 'sable'].map(getHero);
    const b = scoreDraft(strikers, weavers);
    // 5 Strikers × 5 Weavers, Striker counters Weaver: 25 × +2 = +50.
    expect(b.counter).toBe(50);
  });

  it('duplicate penalty: three of one role costs 8 points', () => {
    const counts = countRoles(weak);
    expect(counts.Striker).toBe(3);
    expect(scoreDraft(weak, opponent).duplicatePenalty).toBe(-8);
    expect(scoreDraft(strong, opponent).duplicatePenalty).toBe(0);
  });

  it('empty team scores zero', () => {
    expect(scoreDraft([], opponent)).toEqual({
      synergy: 0,
      counter: 0,
      balance: 0,
      duplicatePenalty: 0,
      total: 0,
    });
  });
});
