import type { RouteId } from '../types/ekiddy';

// Studios hidden from the site for now. Their pages and code stay in
// the repo; only the links to them are removed. To bring one back,
// delete it from this set.
export const HIDDEN_ROUTES: ReadonlySet<RouteId> = new Set<RouteId>(['story', 'music', 'comic']);

export const isRouteHidden = (route: RouteId): boolean => HIDDEN_ROUTES.has(route);
