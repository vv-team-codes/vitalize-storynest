import type { RouteId } from '../types/ekiddy';

// Pages hidden from the site for now. Their code stays in the repo;
// only the links to them are removed. To bring one back, delete it
// from this set. (5 Dec 2026: the site is one photo -> storybook or
// animation, so the extra studios and menus are hidden.)
export const HIDDEN_ROUTES: ReadonlySet<RouteId> = new Set<RouteId>([
  'story',
  'music',
  'comic',
  'library',
  'dashboard',
  'pricing',
  'admin',
]);

export const isRouteHidden = (route: RouteId): boolean => HIDDEN_ROUTES.has(route);

/** Where a link to a hidden page goes instead. */
export const hiddenRouteRedirect = (route: RouteId): RouteId =>
  route === 'story' || route === 'music' || route === 'comic' ? 'book' : 'home';

