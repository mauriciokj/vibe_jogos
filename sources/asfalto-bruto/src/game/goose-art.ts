import { farolElevation } from './farol';
import { drawHelmet } from './helmet-art';
import { MAX_GAP, type GooseState } from './road-events';
import type { RaceState, Rider } from './types';
import type { Renderer } from './renderer';

const ink = '#192633';
const shell = '#fff9e6';
const shade = '#b0c9cd';

function bird(c: CanvasRenderingContext2D, x: number, y: number, size: number, beat: number, stolen: boolean, rider?:Rider) {
  c.save();
  c.translate(x,y);
  c.scale(size / 150, size / 150);
  c.lineJoin = 'round';
  c.lineWidth = 2.4;
  c.strokeStyle = ink;
  function shape(path: string, fill: string, outline = true) {
    const p = new Path2D(path);
    c.fillStyle = fill;
    c.fill(p);
    if (outline) c.stroke(p);
  }
  function wing(flap: number, color: string) {
    c.save();
    c.translate(-18,4);
    c.rotate(flap);
    shape('M 10 8 Q -10 20 -40 -1 L -69 -36 L -53 -29 L -68 -49 L -46 -40 L -57 -59 Q -16 -47 -6 -28 Z', color);
    shape('M -43 -26 L -27 -19 L -36 -33 L -18 -24 L -8 0 Z', '#738e9d', false);
    c.restore();
  }
  wing(.8 - beat * .45, shade);
  shape('M -39 8 L -66 15 L -54 19 L -68 25 L -37 23 Z', '#f78438');
  shape('M -50 0 L -71 -9 L -58 7 Q -40 35 2 20 Q 16 16 22 -4 L 33 -15 L 45 -14 Q 61 -15 58 -30 Q 57 -47 38 -46 Q 26 -46 19 -28 L 5 -8 Q -19 -21 -50 0 Z', shell);
  shape('M -54 10 Q -12 25 7 5 L 29 -15 Q 20 22 -8 22 Q -39 24 -54 10', shade, false);
  wing(-.26 + beat * .94, shell);
  shape('M 49 -28 L 59 -29 L 63 -24 L 79 -20 L 76 -14 L 53 -14 L 47 -19 Z', '#ff993c');
  shape('M 51 -20 L 75 -17 L 54 -16 Z', '#a04228', false);
  shape('M 28 -35 L 47 -29 L 44 -26 L 33 -29 Z', ink, false);
  c.fillStyle = ink; c.fillRect(39,-29,6,6);
  c.fillStyle = '#fff'; c.fillRect(42,-28,2,2);
  // The red neckerchief trails the head, leaving the wing silhouette clear.
  shape('M 15 -22 L 30 -12 L 25 -4 L 10 -13 L -7 -11 L -22 -23 L -9 -20 L -11 -26 Z', '#ef5340');
  if (stolen) {
    c.strokeStyle = ink; c.lineWidth = 3;
    c.beginPath(); c.moveTo(68,-15); c.lineTo(56,4); c.lineTo(79,6); c.closePath(); c.stroke();
    c.translate(67,15); c.rotate(.23); c.scale(1.35,1.35); c.translate(-44,-16);
    drawHelmet(c, rider?.helmetId, rider?.helmetColorId, true);
  }
  c.restore();
}

export function drawGoose(renderer: Renderer, run: GooseState & {race:RaceState; rider:Rider}, age: number, intro: boolean) {
  const {width:w, height:h} = renderer.canvas;
  const c = renderer.canvas.getContext('2d')!;
  const beat = Math.sin(age * 12);
  if (intro) {
    bird(c, w * .76, h * .44, Math.min(w * .35,h * .55), -.05, false);
    return;
  }
  if (run.phase === 'missed' || run.phase === 'escaped') return;
  const camera = renderer.cameraState();
  const rider = run.rider;
  const scale = camera.focal * Math.max(w,h*1.35) / (2 * (rider.z-camera.z));
  const x = w/2 + (rider.x-camera.x)*scale;
  const bikeHeight = Math.min(3.55*scale,h*.36);
  const y = camera.horizon + (camera.y - farolElevation(rider.z))*scale;
  if (run.phase === 'calling') {
    const pulse = (run.race.time-run.callTime)/.8;
    if (pulse >= 1) return;
    c.save(); c.globalAlpha = 1-pulse;
    c.strokeStyle = '#ffec8f'; c.lineWidth = 4;
    for (const angle of [0,Math.PI]) {
      c.beginPath(); c.arc(x,y-bikeHeight*.75,bikeHeight*(.2+pulse*.5),angle-.8,angle+.8);
      c.stroke();
    }
    c.restore();
    return;
  }
  const gap = run.gap/MAX_GAP;
  const size = Math.min(w*.32, bikeHeight*(1.02-.44*gap));
  // Cross behind the rear wheel if the bike crowds the left edge on a narrow screen.
  const side = Math.max(-1, Math.min(1, (.32 - x/w) * 10));
  const distance = Math.min(w*.28, size*(.72+gap*1.8));
  const flyX = Math.max(size*.55, Math.min(w-size*.55, x+side*distance));
  const flyY = y-bikeHeight*(.84-.63*gap)*Math.abs(side)+beat*size*.035;
  if (run.phase === 'caught' && !rider.recovery) {
    // The frozen rider is seen from behind, hair and ears exposed after the snatch.
    c.save(); c.translate(x,y); c.rotate(rider.lean*.65);
    c.scale(bikeHeight/128,bikeHeight/128);
    c.fillStyle = '#342b2b'; c.fillRect(-15,-126,30,26);
    c.fillStyle = '#c68a65'; c.fillRect(-16,-113,32,8); c.fillRect(-9,-108,18,9);
    c.fillStyle = '#432f26'; c.fillRect(-13,-120,26,14); c.fillRect(-10,-130,5,6);
    c.fillStyle = '#895438'; c.fillRect(-11,-124,18,3); c.restore();
  }
  c.save();
  c.translate(flyX,flyY);
  c.scale(side>0 ? -1 : 1,1);
  bird(c,0,0,size,beat,run.phase==='caught',rider);
  c.restore();
}
