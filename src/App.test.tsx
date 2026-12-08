/**
 * UI flow tests for PENTADRAFT (jsdom + fake timers).
 *
 * Covers the whole loop a booth player walks: title → ban → 90-second
 * duel vs the AI → result screen with transparent scores → save to
 * the offline leaderboard → play again (clean reset). Plus the
 * timeout path: when the 90 seconds run out, the draft auto-completes
 * and the result screen says so.
 *
 * The AI "thinking" delay (650 ms) and the countdown are real
 * setTimeout/setInterval calls, driven here with fake timers.
 */
// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import App from './App';

function availableHeroButtons(): HTMLElement[] {
  return Array.from(document.querySelectorAll('button[data-testid^="hero-"]'));
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

/** Start a duel and finish the ban phase; returns when the duel screen is up. */
function startDuelAndBan() {
  fireEvent.click(screen.getByTestId('start-duel'));
  expect(screen.getByText('Ban one hero')).toBeInTheDocument();
  fireEvent.click(screen.getByTestId('hero-korr'));
  advance(800); // AI ban fires (700 ms)
  advance(1000); // duel starts (900 ms after the AI ban)
  expect(screen.getByText(/Your pick 1 of 5/)).toBeInTheDocument();
}

// Generous wall-clock timeout: these tests drive real React renders
// through fake timers, and each full duel takes ~3–4 s of wall clock
// even when idle. The default 5 s timeout trips under parallel load
// (shared CI/VM CPUs), which looked like a logic failure but was only
// the clock running out — see PROGRESS.md "Flaky UI test" note.
describe('PENTADRAFT UI flow', { timeout: 30_000 }, () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('plays a full duel: title → ban → picks → result → save → leaderboard → play again', () => {
    render(<App />);
    expect(screen.getByText('PENTADRAFT')).toBeInTheDocument();

    startDuelAndBan();

    // Five player picks; the AI answers each one.
    for (let round = 0; round < 5; round++) {
      const buttons = availableHeroButtons();
      expect(buttons.length).toBeGreaterThan(0);
      fireEvent.click(buttons[0]);
      if (screen.queryByText(/YOU WIN!|AI WINS|DRAW/)) break;
      advance(800); // AI pick fires (650 ms)
    }

    // Result screen with both transparent breakdowns.
    expect(screen.getByText(/YOU WIN!|AI WINS|DRAW/)).toBeInTheDocument();
    expect(screen.getByText('Your draft')).toBeInTheDocument();
    expect(screen.getByText('AI draft')).toBeInTheDocument();
    expect(screen.getByText(/Seed #/)).toBeInTheDocument();

    // Save to the leaderboard, then see it there.
    fireEvent.change(screen.getByTestId('player-name'), { target: { value: 'Tester' } });
    fireEvent.click(screen.getByTestId('save-score'));
    expect(screen.getByTestId('save-score')).toHaveTextContent('Saved!');
    fireEvent.click(screen.getByTestId('view-board-result'));
    expect(screen.getByText('Tester')).toBeInTheDocument();

    // Back to the result, then "Play again" returns to the title screen.
    fireEvent.click(screen.getByTestId('back-from-board'));
    fireEvent.click(screen.getByTestId('play-again'));
    expect(screen.getByTestId('start-duel')).toBeInTheDocument();
    expect(screen.getByText('Out-draft the machine in 90 seconds.')).toBeInTheDocument();

    // Starting a fresh duel from the title resets the pool cleanly.
    fireEvent.click(screen.getByTestId('start-duel'));
    expect(screen.getByText('Ban one hero')).toBeInTheDocument();
    // Clean reset: the full 12-hero pool is back.
    expect(document.querySelectorAll('[data-testid^="hero-"]')).toHaveLength(12);
  });

  it('auto-completes the draft when the 90 seconds run out', () => {
    render(<App />);
    startDuelAndBan();
    advance(91_000);
    expect(screen.getByText(/YOU WIN!|AI WINS|DRAW/)).toBeInTheDocument();
    expect(screen.getByText(/Time ran out/)).toBeInTheDocument();
  });

  it('leaderboard can be cleared from the title screen', () => {
    render(<App />);
    startDuelAndBan();
    for (let round = 0; round < 5; round++) {
      const buttons = availableHeroButtons();
      if (buttons.length === 0) break;
      fireEvent.click(buttons[0]);
      if (screen.queryByText(/YOU WIN!|AI WINS|DRAW/)) break;
      advance(800);
    }
    fireEvent.click(screen.getByTestId('save-score'));
    fireEvent.click(screen.getByTestId('back-title'));
    fireEvent.click(screen.getByTestId('view-board'));
    // The saved row (a <td>, distinct from the "Player" column header).
    expect(screen.getByRole('cell', { name: 'Player' })).toBeInTheDocument();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    fireEvent.click(screen.getByTestId('clear-board'));
    expect(screen.getByText(/No duels recorded yet/)).toBeInTheDocument();
  });

  it('cancelling the clear confirmation keeps the leaderboard', () => {
    render(<App />);
    startDuelAndBan();
    for (let round = 0; round < 5; round++) {
      const buttons = availableHeroButtons();
      if (buttons.length === 0) break;
      fireEvent.click(buttons[0]);
      if (screen.queryByText(/YOU WIN!|AI WINS|DRAW/)) break;
      advance(800);
    }
    fireEvent.click(screen.getByTestId('save-score'));
    fireEvent.click(screen.getByTestId('back-title'));
    fireEvent.click(screen.getByTestId('view-board'));
    expect(screen.getByRole('cell', { name: 'Player' })).toBeInTheDocument();
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    fireEvent.click(screen.getByTestId('clear-board'));
    // Entry survives the cancelled confirmation.
    expect(screen.getByRole('cell', { name: 'Player' })).toBeInTheDocument();
    expect(screen.queryByText(/No duels recorded yet/)).not.toBeInTheDocument();
  });
});
