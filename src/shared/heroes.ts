/**
 * PENTADRAFT — fictional hero roster.
 *
 * All 12 heroes are ORIGINAL characters created for this game.
 * No names, artwork, or data from VALORANT, League of Legends, or any
 * other Riot Games title are used anywhere in this project.
 *
 * Roles (4) and traits (8) are the two axes the deterministic scoring
 * engine reads: shared traits drive synergy, roles drive counters.
 */

export type Role = 'Vanguard' | 'Striker' | 'Weaver' | 'Warden';

export type Trait =
  | 'Fortify'
  | 'Rally'
  | 'Swift'
  | 'Arcane'
  | 'Shadow'
  | 'Focus'
  | 'Warding'
  | 'Surge';

export interface Hero {
  /** Stable machine id, used in draft state and scoring. */
  id: string;
  /** Display name — original, fictional. */
  name: string;
  role: Role;
  /** Exactly two traits per hero. Shared traits create synergy. */
  traits: [Trait, Trait];
  /** One-line flavour, shown on the hero card. */
  blurb: string;
}

/** The four roles. */
export const ROLES: readonly Role[] = ['Vanguard', 'Striker', 'Weaver', 'Warden'];

/**
 * Role counter cycle (rock-paper-scissors, transparent to the player):
 *   Striker counters Weaver
 *   Weaver  counters Vanguard
 *   Vanguard counters Warden
 *   Warden  counters Striker
 *
 * Each role counters exactly one role and is countered by exactly one.
 */
export const ROLE_COUNTERS: Readonly<Record<Role, Role>> = {
  Striker: 'Weaver',
  Weaver: 'Vanguard',
  Vanguard: 'Warden',
  Warden: 'Striker',
};

/** Returns true when role `a` counters role `b`. */
export function roleCounters(a: Role, b: Role): boolean {
  return ROLE_COUNTERS[a] === b;
}

export const HEROES: readonly Hero[] = [
  // ---- Vanguard (frontline) ----
  {
    id: 'kael',
    name: 'Kael Ironwall',
    role: 'Vanguard',
    traits: ['Fortify', 'Rally'],
    blurb: 'Holds the line so the team can breathe.',
  },
  {
    id: 'bruna',
    name: 'Bruna Stoneheart',
    role: 'Vanguard',
    traits: ['Fortify', 'Warding'],
    blurb: 'A wall that watches every angle.',
  },
  {
    id: 'durn',
    name: 'Durn the Bulwark',
    role: 'Vanguard',
    traits: ['Rally', 'Focus'],
    blurb: 'Marches first, never looks back.',
  },
  // ---- Striker (damage) ----
  {
    id: 'ryn',
    name: 'Ryn Quickblade',
    role: 'Striker',
    traits: ['Swift', 'Shadow'],
    blurb: 'Gone before you hear the blade.',
  },
  {
    id: 'zara',
    name: 'Zara Emberfang',
    role: 'Striker',
    traits: ['Swift', 'Surge'],
    blurb: 'Burns bright, strikes twice.',
  },
  {
    id: 'kito',
    name: 'Kito Nightarrow',
    role: 'Striker',
    traits: ['Shadow', 'Focus'],
    blurb: 'One arrow, one answer.',
  },
  // ---- Weaver (support / utility) ----
  {
    id: 'lyra',
    name: 'Lyra Moonweave',
    role: 'Weaver',
    traits: ['Arcane', 'Rally'],
    blurb: 'Threads moonlight into courage.',
  },
  {
    id: 'sable',
    name: 'Sable Hexbinder',
    role: 'Weaver',
    traits: ['Arcane', 'Shadow'],
    blurb: 'Binds the dark to do her bidding.',
  },
  {
    id: 'wren',
    name: 'Wren Brightmend',
    role: 'Weaver',
    traits: ['Rally', 'Warding'],
    blurb: 'Patches wounds, guards the camp.',
  },
  // ---- Warden (control / defense) ----
  {
    id: 'orin',
    name: 'Orin Gatekeeper',
    role: 'Warden',
    traits: ['Warding', 'Fortify'],
    blurb: 'Nothing passes without his say.',
  },
  {
    id: 'tessa',
    name: 'Tessa Stormward',
    role: 'Warden',
    traits: ['Surge', 'Arcane'],
    blurb: 'Calls the storm, keeps it leashed.',
  },
  {
    id: 'fenris',
    name: 'Fenris Frosthold',
    role: 'Warden',
    traits: ['Warding', 'Focus'],
    blurb: 'Cold patience, colder ground.',
  },
];

export const HERO_BY_ID: Readonly<Record<string, Hero>> = Object.fromEntries(
  HEROES.map((h) => [h.id, h]),
) as Readonly<Record<string, Hero>>;

/** Look up a hero by id; throws on unknown id (fail loudly, never silently). */
export function getHero(id: string): Hero {
  const hero = HERO_BY_ID[id];
  if (!hero) throw new Error(`Unknown hero id: ${id}`);
  return hero;
}

/** Traits shared by two heroes (0, 1, or 2). */
export function sharedTraits(a: Hero, b: Hero): Trait[] {
  return a.traits.filter((t) => b.traits.includes(t));
}
