import { FAROL, GALLERY } from './farol';
import { CROSSINGS, SALINAS } from './salinas';
import type { RaceState, Rider } from './types';

export const START = GALLERY.start - 65;
export const LAST_CALL = GALLERY.end + 64;
export const SPRINT = 400;
export const MAX_GAP = 55;
export type Phase = 'calling' | 'chase' | 'caught' | 'escaped' | 'missed';

export class GooseState {
  phase: Phase = 'calling';
  calls = 0;
  callTime = -10;
  finish = 0;
  gap = 34;
  launchSpeed = 0;
  endedAt?: number;
}
export class CrossingState {
  clean: boolean[] = [];
  splits: number[] = [];
  dry = true;
  flockAt?: number;
}

// Plain data only. Checkpoints resume in the middle of a crossing or chase.
export function enableRoadEvents(s:RaceState) {
  if (s.multiplayer) return;
  if (s.trackId===FAROL.id) s.goose ??= new GooseState();
  if (s.trackId===SALINAS.id) s.salt ??= new CrossingState();
}

export function callGoose(g:GooseState,p:Rider,time:number) {
    if (g.phase !== 'calling' || p.z < START || p.z > LAST_CALL) return;
    g.callTime = time;
    if (++g.calls === 3) {
      g.finish = p.z + SPRINT;
      g.launchSpeed = Math.min(37.5, p.speed + 8);
      g.phase = 'chase';
    }
}

export function chase(g:GooseState,p:Rider,time:number,before:number,dt:number) {
    if (g.phase !== 'calling' && g.phase !== 'chase') return;
    if (g.phase === 'calling') {
      if (p.z > LAST_CALL) g.phase = 'missed';
      return;
    }
    // From a slow start the goose needs a run-up too. Cruise speed is 135 km/h.
    const gooseSpeed = Math.min(37.5, g.launchSpeed + (time - g.callTime) * 8);
    g.gap = Math.min(MAX_GAP, g.gap + (p.z - before) - gooseSpeed * dt);
    if (g.gap <= 0) {
      g.gap = 0;
      g.phase = 'caught';
    } else if (p.z >= g.finish) {
      g.phase = 'escaped';
    }
    if (g.phase !== 'chase') g.endedAt=time;
}

export function crossSalt(g:CrossingState,p:Rider,time:number) {
    const crossing = CROSSINGS[g.clean.length];
    if (!crossing || p.z < crossing.start) return;
    if (p.z < crossing.end) {
      if (p.recovery || p.x * crossing.wet >= 0 || Math.abs(p.x) > 7) g.dry = false;
      return;
    }
    g.clean.push(g.dry);
    g.splits.push(time);
    g.dry = true;
    if (g.clean.length === CROSSINGS.length && g.clean.every(Boolean)) {
      g.flockAt = time;
    }
}
