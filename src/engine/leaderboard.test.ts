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
});
