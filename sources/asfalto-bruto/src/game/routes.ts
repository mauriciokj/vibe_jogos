import { TRACKS, CAREER_TRACKS } from './content';
import { CONDITIONS, raceCondition } from './conditions';

// Menu entries combine a base track and condition without changing save or room IDs.
export const CAREER_ROUTES = CAREER_TRACKS.flatMap(track => CONDITIONS.map(condition => ({
  id: `${track.id}:${condition.id}`,
  name: `${track.name} · ${condition.name}`,
  track,
  condition,
})));
export const RACE_ROUTES = CAREER_ROUTES.filter(r=>TRACKS.includes(r.track));
export function raceRoute(trackId: string, condition: unknown, routes = RACE_ROUTES) {
  return routes.find(r=>r.track.id===trackId && r.condition.id===raceCondition(condition)) ?? RACE_ROUTES[1];
}
export function routeFromId(id: string, routes = RACE_ROUTES) {
  return routes.find(r=>r.id===id) ?? RACE_ROUTES[1];
}
export function nextRaceRoute(trackId: string, condition: unknown, routes = RACE_ROUTES) {
  return routes[routes.indexOf(raceRoute(trackId,condition,routes))+1] ?? null;
}
