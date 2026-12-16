import { FOREST_TRACK, FOREST_CORNERS, forestElevation } from './forest';
import { RURAL_CORNERS, ruralElevation } from './rural';
import { surfaceGrip, surfaceBraking } from './road-profile';
import { SALINAS, SALT_BENDS, saltElevation } from './salinas';
import { FAROL, FAROL_CORNERS, farolElevation } from './farol';
import { PORT_CORNERS } from './port';
import { plannedCornerHandling } from './equipment';
import type { Track, RaceCondition } from './types';

export { BIKES, getBike, handlingLabel, zeroToHundred } from './bikes';
export const TRACKS: Track[] = [
  { id: 'costa', name: 'Costa do Sol', region: 'RODOVIA LITORÂNEA', distance: 8400, difficulty: 'NORMAL', prize: 1400, index: 0, level: 0, theme: 'coast', sky: ['#567d9b', '#e0a6aa', '#fbd4ad'], land: ['#779b77', '#699271'], road: ['#555a5b', '#505557'], accent: '#deff70' },
  { id: 'serra', name: 'Serra da Fumaça', region: 'ESTRADA DA MONTANHA', distance: 9200, difficulty: 'DIFÍCIL', prize: 1850, index: 1, level: 1, theme: 'mountain', sky: ['#555f83', '#b794b1', '#f2c2b5'], land: ['#728b70', '#637e67'], road: ['#555962', '#50545c'], accent: '#b9a0f8' },
  { id: 'deserto', name: 'Vale Vermelho', region: 'FRONTEIRA DO DESERTO', distance: 10200, difficulty: 'BRUTAL', prize: 2300, index: 2, level: 2, theme: 'desert', sky: ['#69678d', '#e2908b', '#ffcb95'], land: ['#bc8165', '#b3785d'], road: ['#5c5356', '#564e51'], accent: '#ffac6f' },
  { id: 'porto', name: 'Porto Ferrugem', region: 'DISTRITO PORTUÁRIO', distance: 7800, difficulty: 'TÉCNICA', prize: 2200, index: 3, level: 1, theme: 'port', sky: ['#52697b','#c58c79','#f2cc98'], land: ['#797d76','#70766f'], road: ['#535f62','#4b575b'], accent: '#ffc16a' },
  { id: 'terra', name: 'Terra Brava', region: 'CAMINHOS DO INTERIOR', distance: 7200, difficulty: 'TERRA', prize: 2500, index: 4, level: 1, theme: 'rural', sky: ['#577f91','#dfa385','#f7d5a4'], land: ['#829454','#78874c'], road: ['#b77749','#b27346'], accent: '#efbd80' },
  FOREST_TRACK,
];
// TRACKS is also the server's allowlist for rooms, account races and ranking.
export const CAREER_TRACKS = [...TRACKS,FAROL,SALINAS];
export function getTrack(id: string): Track {
  return CAREER_TRACKS.find(t => t.id === id) ?? TRACKS[0];
}
export function clamp(v: number, min: number, max: number) { return Math.min(max, Math.max(min, v)); }
export interface Corner { start: number; end: number; bend: number; ramp: number; }
const cornerCache = new Map<string, Corner[]>();
export function trackCorners(trackId: string): Corner[] {
  const track = getTrack(trackId), cached = cornerCache.get(track.id);
  if (cached) return cached;
  if (trackId === SALINAS.id) return SALT_BENDS;
  if(trackId===FAROL.id)return FAROL_CORNERS;
  if(track.theme==='forest')return FOREST_CORNERS;
  if(track.theme==='port')return PORT_CORNERS;
  if(track.theme==='rural')return RURAL_CORNERS;
  const corners: Corner[] = [];
  const strengths = [1.65, 2.3, 1.4, 2.05, 2.6, 1.75];
  let start = 650;
  for (let i = 0; start < track.distance - 500; i++) {
    const length = [300, 270, 330, 260][i % 4];
    corners.push({ start, end: start + length, bend: (i % 2 ? -1 : 1) * strengths[i % strengths.length] * (1 + track.level * .12), ramp: 85 });
    start += length + [270, 180, 320, 220][i % 4] - track.level * 35;
  }
  cornerCache.set(track.id, corners);
  return corners;
}
export function curveAt(z: number, trackId: string) {
  const corner = trackCorners(trackId).find(c => z >= c.start && z <= c.end);
  if (!corner) return 0;
  const t = clamp(Math.min(z - corner.start, corner.end - z) / corner.ramp, 0, 1);
  return corner.bend * t * t * (3 - 2 * t);
}
export function cornerSpeed(curve: number, handling = 1.1) {
  return Math.sqrt(3000 * handling / Math.max(.01, Math.abs(curve)));
}
// Braking envelope: account for the distance still available before each bend.
// Used by AI and the HUD; movement itself never applies an automatic brake.
export function cornerPace(z: number, trackId: string, handling = 1.1, condition: RaceCondition = 'sunset', kneePadId?: string,x=0) {
  let speed = 120;
  for (let ahead = 0; ahead <= 240; ahead += 20) {
    const safe = cornerSpeed(curveAt(z + ahead, trackId), plannedCornerHandling(handling,kneePadId) * surfaceGrip(trackId,condition,z+ahead,x));
    speed = Math.min(speed, Math.sqrt(safe * safe + 2 * 19 * surfaceBraking(trackId,condition,z+ahead,x) * Math.max(0, ahead - 12)));
  }
  return speed;
}
export function cornerForces(speed: number, handling: number, curve: number, shoulder = false) {
  const load = speed * speed * Math.abs(curve) / (3000 * handling);
  const excess = Math.max(0, load - 1);
  return {
    lateral: (2.6 + speed * .0625) * handling * (shoulder ? .72 : 1) / (1 + excess * .9),
    drift: Math.sign(curve) * (4 * load + 4 * excess * excess),
    sliding: excess > .2,
  };
}
export function upcomingCorner(z: number, trackId: string, handling = 1.1, condition: RaceCondition = 'sunset', kneePadId?: string) {
  const c = trackCorners(trackId).find(c => c.end - 35 > z && c.start - z <= 240);
  return c ? { direction: c.bend > 0 ? 'right' : 'left', distance: Math.max(0, Math.round(c.start - z)), speed: Math.floor(cornerSpeed(c.bend, plannedCornerHandling(handling,kneePadId) * surfaceGrip(trackId,condition)) * 3.6 / 5) * 5, tight: Math.abs(c.bend) >= 2 } : null;
}
export function elevationAt(z: number, trackId: string) {
  const track=getTrack(trackId);
  if (trackId === SALINAS.id) return saltElevation(z);
  if(trackId===FAROL.id)return farolElevation(z);
  if(track.theme==='forest')return forestElevation(z);
  if(track.theme==='rural')return ruralElevation(z);
  if(track.theme==='port')return Math.sin(z/900)*2.5+Math.sin(z/260)*.6;
  const i = track.level;
  return (Math.sin(z / 640) * 17 + Math.sin(z / 265) * 3.5) * (i === 1 ? 2.5 : 1);
}
export function clockString(time: number) {
  return `${Math.floor(time / 60).toString().padStart(2, '0')}:${Math.floor(time % 60).toString().padStart(2, '0')}.${Math.floor(time % 1 * 10)}`;
}
export function money(amount: number) { return '$ ' + Math.round(amount).toLocaleString('pt-BR'); }
