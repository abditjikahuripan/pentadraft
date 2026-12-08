/**
 * DRAFT DUEL — hero card (pool grid).
 *
 * States: available (clickable), mine (picked by the player),
 * opponent (picked by the AI), banned, disabled (not your turn /
 * phase over). Picked and banned cards stay visible so the shrinking
 * pool is always readable.
 */
import type { Hero } from '../shared/heroes';
import { ROLE_COLORS } from '../shared/palette';
import HeroArt from './HeroArt';

export type CardState = 'available' | 'mine' | 'opponent' | 'banned' | 'disabled';

interface HeroCardProps {
  hero: Hero;
  state: CardState;
  onPick?: (id: string) => void;
  /** Highlight the hero the AI just picked. */
  highlight?: boolean;
}

export default function HeroCard({ hero, state, onPick, highlight = false }: HeroCardProps) {
  const colors = ROLE_COLORS[hero.role];
  const clickable = state === 'available' && onPick !== undefined;

  const body = (
    <>
      <span className="hero-art">
        <HeroArt hero={hero} size={72} />
        {state === 'mine' && <span className="card-flag flag-mine">YOUR PICK</span>}
        {state === 'opponent' && <span className="card-flag flag-ai">AI PICK</span>}
        {state === 'banned' && <span className="card-flag flag-banned">BANNED</span>}
      </span>
      <span className="hero-name">{hero.name}</span>
      <span className="hero-role" style={{ background: colors.main }}>
        {hero.role}
      </span>
      <span className="hero-traits">
        {hero.traits.map((t) => (
          <span key={t} className="trait-pill">
            {t}
          </span>
        ))}
      </span>
      <span className="hero-blurb">{hero.blurb}</span>
    </>
  );

  if (clickable) {
    return (
      <button
        type="button"
        className={`hero-card state-available${highlight ? ' highlight' : ''}`}
        onClick={() => onPick(hero.id)}
        data-testid={`hero-${hero.id}`}
        aria-label={`Pick ${hero.name}, ${hero.role}`}
      >
        {body}
      </button>
    );
  }
  return (
    <div
      className={`hero-card state-${state}${highlight ? ' highlight' : ''}`}
      data-testid={`hero-${hero.id}`}
      aria-label={`${hero.name}, ${hero.role}, ${state}`}
    >
      {body}
    </div>
  );
}
