/**
 * PENTADRAFT — original code-drawn hero artwork (SVG, no image files).
 *
 * Every hero gets a consistent crest: a dark rounded badge in the
 * role's dark colour, a disc in the role's main colour, and one
 * geometric glyph in cream. All 12 glyphs are simple shapes drawn in
 * code — no artwork, names, or data from any Riot Games title.
 *
 * Role palette (solid colours only, no gradients):
 *   Vanguard — ember red    Striker — amber
 *   Weaver   — teal          Warden  — steel blue
 */
import type { JSX } from 'react';
import type { Hero } from '../shared/heroes';
import { ROLE_COLORS } from '../shared/palette';

const CREAM = '#F2EAD9';

/**
 * One geometric glyph per hero, drawn in a 48×48 box.
 * Keep the shapes simple and bold — they render at ~40–90px.
 */
function Glyph({ id }: { id: string }): JSX.Element {
  switch (id) {
    case 'korr': // tower with battlements
      return <path d="M12 44 V20 h5 V14 h4 V20 h6 V14 h4 V20 h5 V44 Z" fill={CREAM} />;
    case 'bruna': // mountain peaks
      return <polygon points="6,44 20,16 27,30 33,12 42,44" fill={CREAM} />;
    case 'durn': // double chevron (march forward)
      return (
        <>
          <polygon points="10,12 24,24 38,12 38,20 24,32 10,20" fill={CREAM} />
          <polygon points="10,28 24,40 38,28 38,36 24,48 10,36" fill={CREAM} />
        </>
      );
    case 'ryn': // twin crossed blades
      return (
        <g stroke={CREAM} strokeWidth={4.5} strokeLinecap="round">
          <line x1="12" y1="10" x2="36" y2="38" />
          <line x1="36" y1="10" x2="12" y2="38" />
        </g>
      );
    case 'zara': // flame
      return <path d="M24 6 C31 15 37 21 37 29 a13 13 0 1 1 -26 0 C11 21 17 15 24 6 Z" fill={CREAM} />;
    case 'kito': // arrow, up-right
      return (
        <>
          <line x1="10" y1="38" x2="34" y2="14" stroke={CREAM} strokeWidth={4.5} strokeLinecap="round" />
          <polygon points="30,8 42,8 42,20" fill={CREAM} />
        </>
      );
    case 'lyra': // crescent moon — outer arc left (r=19 semicircle),
      // inner arc same side with r=26.56 so it bites INTO the disc.
      // (Old path used r=15: chord 38px forces min radius 19, so the
      // inner arc traced the SAME semicircle as the outer one -> zero
      // area, nothing rendered. Inner arc MUST be >= 19 AND stay on the
      // left side; routing it right would make a leaf/blob, not a moon.)
      return <path d="M31 5 A19 19 0 1 0 31 43 A26.56 26.56 0 0 1 31 5 Z" fill={CREAM} />;
    case 'sable': // hex ring
      return (
        <polygon
          points="24,7 39,15 39,33 24,41 9,33 9,15"
          fill="none"
          stroke={CREAM}
          strokeWidth={4}
          strokeLinejoin="round"
        />
      );
    case 'wren': // mend cross
      return (
        <>
          <rect x="20" y="8" width="8" height="32" fill={CREAM} />
          <rect x="8" y="20" width="32" height="8" fill={CREAM} />
        </>
      );
    case 'orin': // gate arch
      return (
        <g stroke={CREAM} strokeWidth={4.5} strokeLinecap="round" fill="none">
          <path d="M11 43 V21 A13 13 0 0 1 37 21 V43" />
          <line x1="9" y1="43" x2="39" y2="43" />
        </g>
      );
    case 'tessa': // lightning bolt
      return <polygon points="27,5 13,27 22,27 19,43 35,21 25,21" fill={CREAM} />;
    case 'fenris': // snowflake
      return (
        <g stroke={CREAM} strokeWidth={3.5} strokeLinecap="round">
          <line x1="24" y1="8" x2="24" y2="40" />
          <line x1="11" y1="16" x2="37" y2="32" />
          <line x1="37" y1="16" x2="11" y2="32" />
        </g>
      );
    default:
      return <circle cx="24" cy="24" r="12" fill={CREAM} />;
  }
}

export default function HeroArt({ hero, size = 96 }: { hero: Hero; size?: number }) {
  const colors = ROLE_COLORS[hero.role];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      role="img"
      aria-label={`${hero.name} artwork`}
      style={{ display: 'block' }}
    >
      <rect x="2" y="2" width="92" height="92" rx="18" fill={colors.dark} />
      <circle cx="48" cy="48" r="34" fill={colors.main} />
      <circle cx="48" cy="48" r="34" fill="none" stroke={colors.light} strokeWidth="1.5" opacity="0.45" />
      <g transform="translate(24 24)">
        <Glyph id={hero.id} />
      </g>
    </svg>
  );
}
