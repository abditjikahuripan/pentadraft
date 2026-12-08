/**
 * PENTADRAFT — offline leaderboard table (top 10, localStorage).
 */
import type { LeaderboardEntry } from '../engine/leaderboard';

export default function LeaderboardTable({ entries }: { entries: LeaderboardEntry[] }) {
  if (entries.length === 0) {
    return (
      <p className="board-empty">
        No duels recorded yet — win your first duel and your score will appear here.
      </p>
    );
  }
  return (
    <table className="board-table">
      <thead>
        <tr>
          <th>#</th>
          <th>Player</th>
          <th>Score</th>
          <th>Result</th>
          <th>Date</th>
        </tr>
      </thead>
      <tbody>
        {entries.map((e, i) => (
          <tr key={`${e.date}-${e.seed}-${i}`}>
            <td>{i + 1}</td>
            <td>{e.name}</td>
            <td>
              <strong>{e.score}</strong> <span className="board-detail">({e.myScore}–{e.aiScore})</span>
            </td>
            <td>
              <span className={`result-badge result-${(e.result ?? 'DRAW').toLowerCase()}`}>
                {e.result ?? 'DRAW'}
              </span>
            </td>
            <td>{new Date(e.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
