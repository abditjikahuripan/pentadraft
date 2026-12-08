/**
 * DRAFT DUEL — role colour palette (shared by artwork and cards).
 *
 * Solid colours only, no gradients. Kept in its own module so
 * component files export components only (fast-refresh rule).
 */
import type { Role } from './heroes';

export const ROLE_COLORS: Readonly<
  Record<Role, { main: string; dark: string; light: string }>
> = {
  Vanguard: { main: '#C4452B', dark: '#7E2A1A', light: '#F2A08D' },
  Striker: { main: '#E08A1E', dark: '#8F5510', light: '#F5C078' },
  Weaver: { main: '#2E9E7B', dark: '#1B5E49', light: '#8AD8BC' },
  Warden: { main: '#3E6E9E', dark: '#274A6D', light: '#93B9D9' },
};
