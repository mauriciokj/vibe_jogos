import { beaconReply, LOOKOUT } from './farol';
import type { RaceState } from './types';

// Anchor the rocks at sea level. Keep the lantern clear of the top edge
// on wide screens, where the camera horizon is much higher.
export function drawBeacon(c: CanvasRenderingContext2D, w: number, h: number,
  horizon: number, parallax: number, z: number, state: RaceState, reducedMotion: boolean) {
  const distance = (z - (LOOKOUT.start + LOOKOUT.end) / 2) / 850;
  const approach = 1 + .24 * Math.exp(-distance * distance);
  const unit = Math.min(h / 448 * approach, w / 340, horizon / 142);
  if (unit <= 0) return;
  const x = w * .246 - parallax * Math.min(.32, w / 2300);
  const reply = beaconReply(state.time, state.farolSignalAt);
  const night = state.condition === 'night';
  const ink = night ? '#111e32' : '#273f50';
  const red = night ? '#b14441' : '#d44433';
  const stone = night ? '#192f40' : '#394f53';
  const white = night ? '#acb9bc' : '#fff6dc';
  c.save();
  c.translate(x, horizon + unit * 3);
  c.scale(unit, unit);
  const shape = (fill: string | CanvasGradient, ...points: number[]) => {
    c.fillStyle = fill;
    c.beginPath(); c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.closePath(); c.fill();
  };

  // Stepped promontory, lit from the seaward side.
  shape(stone, -102,0, -84,-4, -77,-9, -56,-15, -41,-23, -19,-29,
    12,-29, 36,-21, 53,-19, 64,-11, 75,-9, 89,0);
  shape(night ? '#304959' : '#657f77', -70,-9, -41,-23, -19,-29, 12,-29,
    36,-21, 53,-19, 64,-11, 52,-13, 39,-6, 22,-13, 14,-7, 5,-20, -32,-21);
  shape(night ? '#385a57' : '#87a16a', -47,-20, -24,-30, 13,-30, 41,-21, 5,-24, -28,-24);
  c.fillStyle = night ? '#638694' : '#acd9cf';
  c.fillRect(-98,0,43,1); c.fillRect(-29,1,37,1); c.fillRect(49,0,46,1);

  // Tapered tower and bands follow the same silhouette.
  const radius = (y: number) => 8 + (y + 94) / 16;
  const band = (top: number, bottom: number, color: string) =>
    shape(color, -radius(top),top, radius(top),top, radius(bottom),bottom, -radius(bottom),bottom);
  band(-94,-28,white); band(-83,-70,red); band(-55,-42,red);
  shape('#162b4952', -8,-94, -2,-94, -4,-28, -12,-28);
  c.fillStyle = ink;
  c.fillRect(-2,-65,3,6); c.fillRect(-2,-37,5,9); c.fillRect(-14,-29,28,2);
  c.fillRect(-12,-96,24,3); c.fillRect(-12,-102,24,1);
  for (let i = -11; i <= 11; i += 5.5) c.fillRect(i,-102,1,6);
  c.fillRect(-7,-110,14,14); c.fillRect(-9,-111,18,2); c.fillRect(-1,-121,2,6);
  shape(red, -9,-111, -6,-115, 0,-118, 6,-115, 9,-111);

  const sweep = reducedMotion ? .85 : Math.sin(state.time * .8 + .7);
  c.translate(0,-103);
  const reach = sweep * 155;
  const beam = c.createLinearGradient(0,0,reach,0);
  beam.addColorStop(0, reply ? '#ffd567fa' : night ? '#fff6c8cc' : '#fff6c28c');
  beam.addColorStop(1, '#fff7c000');
  shape(beam, 0,-3, reach,-3 - Math.abs(reach)*.14, reach,3 + Math.abs(reach)*.1, 0,3);
  const glow = c.createRadialGradient(0,0,1,0,0,reply ? 31 : 18);
  glow.addColorStop(0, reply ? '#ffdf67' : '#fff4ac'); glow.addColorStop(1, '#ffd46600');
  c.fillStyle = glow; c.fillRect(-32,-32,64,64);
  c.fillStyle = '#fffcd9'; c.fillRect(-5,-5,10,10);
  if (reply) {
    const count = Math.min(3, 1 + Math.floor((state.time - state.farolSignalAt!) / .7));
    c.fillStyle = '#ffdc72';
    for (let i = 0; i < count; i++) c.fillRect(16 + i * 9, 82 + i * 2, 5, 3);
  }
  c.restore();
}

interface Projection { x: number; y: number; scale: number; clip: number }
export function drawLookoutSign(c: CanvasRenderingContext2D, p: Projection, w: number) {
  c.save();
  c.beginPath(); c.rect(0, 0, w, p.clip); c.clip();
  c.translate(p.x, p.y); c.scale(p.scale, p.scale);
  c.fillStyle = '#596762'; c.fillRect(-1.32, -3.7, .16, 3.7); c.fillRect(1.16, -3.7, .16, 3.7);
  c.fillStyle = '#efdfb9'; c.fillRect(-2.15, -4.55, 4.3, 2.05);
  c.fillStyle = '#254c4b'; c.fillRect(-2.06, -4.46, 4.12, 1.87);
  c.fillStyle = '#fff0c9'; c.font = 'bold .56px sans-serif'; c.textAlign = 'center';
  c.fillText('MIRANTE', 0, -3.77); c.fillText('DA VIGIA', 0, -3.1);
  c.restore();
}

export function drawGalleryBay(c: CanvasRenderingContext2D, near: Projection, far: Projection, w: number) {
  c.save(); c.beginPath(); c.rect(0, 0, w, near.clip); c.clip();
  const panel = (points: number[], color: string) => {
    c.fillStyle = color; c.beginPath(); c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.closePath(); c.fill();
  };
  const n = near.scale, f = far.scale, ny = near.y - 8 * n, fy = far.y - 8 * f;
  panel([near.x-12*n,ny,near.x+12*n,ny,far.x+12*f,fy,far.x-12*f,fy], '#354749');
  panel([near.x+12*n,ny,near.x+12*n,near.y,far.x+12*f,far.y,far.x+12*f,fy], '#58635e');
  c.fillStyle = '#838d80'; c.fillRect(near.x-12*n, ny, n, 8*n);
  c.fillStyle = '#64736d'; c.fillRect(near.x-12*n, ny-.5*n, 24*n, .6*n);
  c.fillStyle = '#ffe6a2'; c.fillRect(near.x+8*n, ny+.3*n, 1.2*n, .16*n);
  c.restore();
}
