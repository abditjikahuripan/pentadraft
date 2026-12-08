/**
 * PENTADRAFT — transparent score breakdown.
 *
 * Every component of the deterministic formula is shown with its
 * signed value and a bar, so the player sees *why* the draft scored
 * what it did. Nothing is hidden behind a single number.
 */
import type { ScoreBreakdown } from '../engine/scoring';

const BAR_SCALE = 60; // bars are sized against this maximum component value

function Row({ label, value, note }: { label: string; value: number; note: string }) {
  const width = Math.min(100, (Math.abs(value) / BAR_SCALE) * 100);
  const signed = value > 0 ? `+${value}` : `${value}`;
  return (
    <div className="score-row">
      <span className="score-label">{label}</span>
      <span className="score-bar-track">
        <span
          className={`score-bar-fill ${value < 0 ? 'negative' : value === 0 ? 'zero' : ''}`}
          style={{ width: `${width}%` }}
        />
      </span>
      <span className="score-value">{signed}</span>
      <span className="score-note">{note}</span>
    </div>
  );
}

export default function ScoreBreakdownView({
  title,
  breakdown,
}: {
  title: string;
  breakdown: ScoreBreakdown;
}) {
  return (
    <section className="score-panel" aria-label={`${title} score breakdown`}>
      <h3>{title}</h3>
      <Row label="Synergy" value={breakdown.synergy} note="+6 per shared trait pair" />
      <Row label="Counter" value={breakdown.counter} note="±2 per role matchup" />
      <Row label="Balance" value={breakdown.balance} note="+10 per role, +5 spread" />
      <Row label="Duplicate" value={breakdown.duplicatePenalty} note="−8 per extra same-role hero" />
      <div className="score-total">
        <span>Total</span>
        <strong>{breakdown.total}</strong>
      </div>
    </section>
  );
}
