/**
 * Unit tests for the offline leaderboard.
 * In Node (no localStorage) entries live in module memory, so the
 * same code path is testable here; in the browser it uses localStorage.
 */
import { describe, expect, it, beforeEach } from 'vitest';
import {
  clearLeaderboard,
  loadEntries,
  recordResult,
  bestScore,
  LEADERBOARD_KEY,
  MAX_ENTRIES,
} from './leaderboard';
import type { LeaderboardEntry } from './leaderboard';

function entry(score: number, name = 'Tester', date = '2026-12-08T10:00:00.000Z'): LeaderboardEntry {
  return {
    name,
    score,
    result: 'WIN',
    myScore: score,
    aiScore: score - 10,
    date,
    seed: 1,
  };
}

describe('leaderboard', () => {
  beforeEach(() => {
    clearLeaderboard();
  });

  it('starts empty and records in descending score order', () => {
    expect(loadEntries()).toEqual([]);
    recordResult(entry(40));
    recordResult(entry(75));
    recordResult(entry(55));
    expect(loadEntries().map((e) => e.score)).toEqual([75, 55, 40]);
  });

  it('keeps at most 10 entries', () => {
    for (let i = 0; i < 12; i++) recordResult(entry(10 + i));
    const entries = loadEntries();
    expect(entries).toHaveLength(MAX_ENTRIES);
    expect(entries[0].score).toBe(21);
    expect(entries[9].score).toBe(12);
  });

  it('bestScore returns 0 when empty and the top score otherwise', () => {
    expect(bestScore()).toBe(0);
    recordResult(entry(63));
    expect(bestScore()).toBe(63);
  });

  it('clear empties the board', () => {
    recordResult(entry(50));
    clearLeaderboard();
    expect(loadEntries()).toEqual([]);
    expect(bestScore()).toBe(0);
  });

  it('drops malformed stored entries instead of passing them to the table', () => {
    // localStorage is user-writable: entries may be missing fields,
    // have wrong types, or be outright junk. Only fully valid
    // entries may survive loading.
    const store = new Map<string, string>();
    const fakeStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    };
    const holder = globalThis as Record<string, unknown>;
    const prev = holder.localStorage;
    holder.localStorage = fakeStorage;
    try {
      const good = entry(42);
      const malformed: unknown[] = [
        { ...good, result: undefined }, // missing result
        { ...good, result: 'MAYBE' }, // invalid result value
        { ...good, score: '42' }, // wrong type
        { ...good, seed: 'one' }, // wrong type
        { ...good, date: 20261208 }, // wrong type
        { name: 7, score: 1, result: 'WIN', myScore: 1, aiScore: 0, date: '2026-12-08', seed: 1 },
        'not-an-object',
        null,
      ];
      store.set(LEADERBOARD_KEY, JSON.stringify([good, ...malformed]));
      const loaded = loadEntries();
      expect(loaded).toHaveLength(1);
      expect(loaded[0].score).toBe(42);
      expect(loaded[0].result).toBe('WIN');
    } finally {
      if (prev === undefined) delete holder.localStorage;
      else holder.localStorage = prev;
    }
  });
});
