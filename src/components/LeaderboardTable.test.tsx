/**
 * Unit tests for the leaderboard table rendering.
 *
 * Defense in depth: even if a malformed entry somehow reaches the
 * table (loadEntries normally filters it out), rendering must not
 * throw and blank the screen.
 */
// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import LeaderboardTable from './LeaderboardTable';
import type { LeaderboardEntry } from '../engine/leaderboard';

function validEntry(): LeaderboardEntry {
  return {
    name: 'Tester',
    score: 42,
    result: 'WIN',
    myScore: 42,
    aiScore: 40,
    date: '2026-12-08T10:00:00.000Z',
    seed: 1,
  };
}

describe('LeaderboardTable', () => {
  it('renders a valid entry', () => {
    render(<LeaderboardTable entries={[validEntry()]} />);
    expect(screen.getByText('Tester')).toBeTruthy();
    expect(screen.getByText('WIN')).toBeTruthy();
  });

  it('renders an entry with a missing result instead of throwing', () => {
    const broken = { ...validEntry(), result: undefined } as unknown as LeaderboardEntry;
    expect(() => render(<LeaderboardTable entries={[broken]} />)).not.toThrow();
    expect(screen.getByText('DRAW')).toBeTruthy();
  });

  it('shows the empty state when there are no entries', () => {
    render(<LeaderboardTable entries={[]} />);
    expect(screen.getByText(/No duels recorded yet/)).toBeTruthy();
  });
});
