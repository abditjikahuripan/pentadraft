/**
 * Unit tests for draft-state helpers.
 * Draft state is immutable: every transition returns a new object.
 */
import { describe, expect, it } from 'vitest';
import {
  banHero,
  createDraft,
  isDraftComplete,
  mulberry32,
  pickHero,
  seededShuffle,
} from './draft';

describe('createDraft', () => {
  it('starts with all 12 heroes in the pool, in ban phase', () => {
    const d = createDraft();
    expect(d.pool).toHaveLength(12);
    expect(d.bans).toHaveLength(0);
    expect(d.myTeam).toHaveLength(0);
    expect(d.phase).toBe('ban');
  });
});

describe('banHero / pickHero', () => {
  it('two bans move the draft into pick phase', () => {
    const d0 = createDraft();
    const d1 = banHero(d0, 'kael');
    expect(d1).not.toBeNull();
    expect(d1!.phase).toBe('ban');
    expect(d1!.pool).not.toContain('kael');
    const d2 = banHero(d1!, 'vex');
    expect(d2).not.toBeNull();
    expect(d2!.phase).toBe('pick');
    expect(d2!.bans).toEqual(['kael', 'vex']);
  });

  it('cannot ban or pick a hero that is not in the pool', () => {
    const d0 = createDraft();
    expect(banHero(d0, 'nope')).toBeNull();
    const d1 = banHero(banHero(d0, 'kael')!, 'vex')!;
    expect(pickHero(d1, 'me', 'kael')).toBeNull(); // banned hero
    expect(pickHero(d1, 'me', 'nope')).toBeNull();
  });

  it('a picked hero leaves the pool and cannot be picked again', () => {
    const d0 = banHero(banHero(createDraft(), 'kael')!, 'vex')!;
    const d1 = pickHero(d0, 'me', 'bruna');
    expect(d1).not.toBeNull();
    expect(d1!.myTeam).toEqual(['bruna']);
    expect(d1!.pool).not.toContain('bruna');
    expect(pickHero(d1!, 'opponent', 'bruna')).toBeNull();
  });

  it('draft completes when both teams have 5 heroes', () => {
    let d = banHero(banHero(createDraft(), 'kael')!, 'vex')!;
    const myPicks = ['bruna', 'lyra', 'zara', 'orin', 'tessa'];
    const oppPicks = ['durn', 'kito', 'sable', 'milo', 'fenris'];
    for (let i = 0; i < 5; i++) {
      d = pickHero(d, 'me', myPicks[i])!;
      d = pickHero(d, 'opponent', oppPicks[i])!;
    }
    expect(isDraftComplete(d)).toBe(true);
    expect(d.phase).toBe('done');
    expect(d.pool).toHaveLength(0); // 12 − 2 bans − 10 picks
    expect(pickHero(d, 'me', 'bruna')).toBeNull(); // no picks after done
  });
});

describe('seeded randomness', () => {
  it('mulberry32 is deterministic per seed', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    expect(a()).toBe(b());
    expect(a()).toBe(b());
    expect(mulberry32(42)()).not.toBe(mulberry32(43)());
  });

  it('seededShuffle is deterministic per seed', () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8];
    expect(seededShuffle(items, 7)).toEqual(seededShuffle(items, 7));
    expect(seededShuffle(items, 7)).not.toEqual(seededShuffle(items, 8));
    expect(seededShuffle(items, 7)).toHaveLength(items.length);
  });
});
