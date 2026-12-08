/**
 * PENTADRAFT — offline leaderboard (localStorage, no network).
 *
 * Top 10 results, newest best first, persisted in the player's own
 * browser. Works fully offline — a stated plus in the Category 3
 * brief. In environments without localStorage (unit tests in Node),
 * entries live in module memory instead, so the same code is testable.
 */
export type DuelOutcome = 'WIN' | 'LOSS' | 'DRAW';

export interface LeaderboardEntry {
  name: string;
  /** The player's final score (the ranked number). */
  score: number;
  result: DuelOutcome;
  myScore: number;
  aiScore: number;
  /** ISO date string, for display. */
  date: string;
  /** Duel seed — the duel is reproducible from it. */
  seed: number;
}

export const LEADERBOARD_KEY = 'pentadraft-leaderboard-v1';
export const MAX_ENTRIES = 10;

const VALID_RESULTS: readonly string[] = ['WIN', 'LOSS', 'DRAW'];

/**
 * Full-field validation for one stored entry. localStorage is
 * user-writable, so anything in it may be malformed or tampered
 * with — an entry missing a field must be dropped, never rendered.
 */
function isValidEntry(e: unknown): e is LeaderboardEntry {
  if (typeof e !== 'object' || e === null) return false;
  const v = e as Record<string, unknown>;
  return (
    typeof v.name === 'string' &&
    typeof v.score === 'number' &&
    typeof v.result === 'string' &&
    VALID_RESULTS.includes(v.result) &&
    typeof v.myScore === 'number' &&
    typeof v.aiScore === 'number' &&
    typeof v.date === 'string' &&
    typeof v.seed === 'number'
  );
}

let memoryEntries: LeaderboardEntry[] | null = null;

function storageAvailable(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage !== null;
  } catch {
    return false;
  }
}

export function loadEntries(): LeaderboardEntry[] {
  if (storageAvailable()) {
    try {
      const raw = localStorage.getItem(LEADERBOARD_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(isValidEntry);
    } catch {
      return [];
    }
  }
  return memoryEntries === null ? [] : [...memoryEntries];
}

function persist(entries: LeaderboardEntry[]): void {
  if (storageAvailable()) {
    try {
      localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(entries));
      return;
    } catch {
      // Fall through to memory.
    }
  }
  memoryEntries = [...entries];
}

/** Record one result; returns the updated top-10 list. */
export function recordResult(entry: LeaderboardEntry): LeaderboardEntry[] {
  const entries = [...loadEntries(), entry]
    .sort((a, b) => b.score - a.score || b.date.localeCompare(a.date))
    .slice(0, MAX_ENTRIES);
  persist(entries);
  return entries;
}

export function clearLeaderboard(): void {
  persist([]);
  if (storageAvailable()) {
    try {
      localStorage.removeItem(LEADERBOARD_KEY);
    } catch {
      // Memory fallback already cleared above.
    }
  }
}

export function bestScore(): number {
  const entries = loadEntries();
  return entries.length === 0 ? 0 : entries[0].score;
}
