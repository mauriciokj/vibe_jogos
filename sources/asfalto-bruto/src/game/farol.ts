import type { Corner } from './content';
import type { Track } from './types';

export const FAROL: Track = {
  id: 'farol', name: 'Serra do Farol', region: 'ESCARPA DA VIGIA',
  distance: 4600, difficulty: 'COTOVELOS', prize: 1850, index: 6, level: 1,
  theme: 'coast', sky: ['#485478', '#d78e86', '#ffd69d'],
  land: ['#677f6b', '#627863'], road: ['#505862', '#4c545d'], accent: '#ffdb85',
};

export const FAROL_CORNERS: Corner[] = [
  { start: 280, end: 540, bend: 1.35, ramp: 90 },
  { start: 680, end: 890, bend: -2.7, ramp: 55 },
  { start: 940, end: 1160, bend: 2.9, ramp: 60 },
  { start: 1480, end: 1850, bend: -1.65, ramp: 105 },
  { start: 2100, end: 2400, bend: 2.1, ramp: 75 },
  { start: 2640, end: 2820, bend: -3.05, ramp: 55 },
  { start: 2870, end: 3080, bend: 2.85, ramp: 65 },
  { start: 3300, end: 3680, bend: -1.2, ramp: 110 },
  { start: 3950, end: 4200, bend: 2.15, ramp: 70 },
];

export const GALLERY = { start: 1260, end: 1356 };
export const LOOKOUT = { start: 1900, end: 2010 };
export function farolElevation(z: number) {
  return 23 * Math.sin((z - 610) / 780) + 4 * Math.sin(z / 230);
}
export function atLookout(z: number) {
  return z >= LOOKOUT.start && z < LOOKOUT.end;
}
export function beaconReply(time: number, receivedAt?: number) {
  if (receivedAt === undefined) return false;
  const age = time - receivedAt;
  return age >= 0 && age < 5;
}
