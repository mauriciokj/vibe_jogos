import type { Corner } from './content';
import type { Track } from './types';

export const SALINAS: Track = {
  id: 'salinas', name: 'Salinas do Espelho', region: 'COSTA DO SAL',
  distance: 3000, difficulty: 'ALAGAMENTOS', level: 1, index: 7, prize: 1450,
  theme: 'salinas', sky: ['#467fae', '#f3a7ab', '#ffe3b1'],
  land: ['#86d0cb', '#81c9c7'], road: ['#485465', '#445061'], accent: '#ffca68',
};

export const SALT_BENDS: Corner[] = [
  { start: 480, end: 655, bend: -1.82, ramp: 62 },
  { start: 705, end: 892, bend: 1.87, ramp: 64 },
  { start: 1410, end: 1580, bend: 2.12, ramp: 53 },
  { start: 1620, end: 1795, bend: -2.07, ramp: 55 },
  { start: 2250, end: 2520, bend: -1.51, ramp: 88 },
];

// Wet side in road coordinates. Endpoints align with the renderer's 3 m segments.
export const CROSSINGS = [
  { start: 390, end: 564, wet: 1 },
  { start: 1320, end: 1476, wet: -1 },
  { start: 2160, end: 2340, wet: 1 },
];
export function saltWater(z: number, x: number) {
  return Math.abs(x) <= 7 && CROSSINGS.some(c => z >= c.start && z < c.end && x*c.wet >= 0);
}

export function saltElevation(z: number) {
  return Math.sin(z / 375) * 1.8 + Math.sin(z / 91) * .35;
}
