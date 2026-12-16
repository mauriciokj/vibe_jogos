import { saltSky, saltPonds, saltReflection, saltScenery } from './salinas-art';
import { FAROL, GALLERY, LOOKOUT } from './farol';
import { drawBeacon, drawGalleryBay, drawLookoutSign } from './farol-art';
import { forestRoad, forestCover, forestMudStrip, FOREST_NARROWS, FOREST_MUD, FOREST_HAIRPIN, FOREST_WILDLIFE } from './forest';
import { forestSprite, forestHorizon, monkeySprite, forestCanopySprite, forestPropSprite, forestSignSprite, forestAnimalSprite, type ForestProp } from './forest-art';
import { RaceCamera, type CameraPose } from './race-camera';
import { arrestScene, type ArrestScene } from './arrest';
import { arrestPerson } from './arrest-art';
import { PORT_CREW, portWorker } from './port-workers';
import { drawFallenRider } from './fallen-rider-art';
import { POLICE_BIKE_ID } from './bikes';
import type { AbandonedBike } from './types';
import { EXPLOSION_SECONDS } from './recovery';
import { pedestrianSprite } from './recovery-art';
import { drawTrackHazard } from './hazard-art';
import { obstacleShape, trafficDirection } from './hazards';
import { bankStrength } from './rural';
import { finishScene, type FinishPoliceArrival, type FinishPolicePose } from './finish';
import { finishBanner, finishFan, finishOfficer } from './finish-art';
import { roadHalf, trafficShape } from './road-profile';
import { farmSprite, tractorSprite, folkloreSprite, type FarmProp } from './rural-art';
import { GUARD_RAIL_X, hasGuardRail } from './guardrails';
import { portSprite, portHorizon, type PortProp } from './port-art';
import { PORT_WORKS } from './port';
import { jumpHeight, stunting } from './stunts';
import { conditionTrack, raceCondition, scenicAppearance, seaColors } from './conditions';
import { mermaidSprite } from './mermaid';
import { clamp, curveAt, elevationAt, getBike, getTrack } from './content';
import { nearestTarget } from './simulation';
import { bikeSprite, carSprite, truckSprite } from './sprites';
import { scenerySprite, visualHash } from './scenery';
import { getKneePad, kneeSupport } from './equipment';
import { TAUNTS } from './banter';
import type { RaceState, Rider, Track } from './types';

interface Point { x: number; y: number; scale: number; road: number; clip: number; }
interface RoadPoint { z: number; x: number; y: number; scale: number; worldX: number; clip: number; }
export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private w = 1280; private h = 720;
  private projectionWidth = 1280;
  private points: RoadPoint[] = [];
  private shake = 0;
  private localId = 'player';
  private winnerId: string | null = null;
  private finishPolice:FinishPolicePose|null=null;
  private arrest:ArrestScene|null=null;
  private arrestSource:RaceState|null=null;
  private arrestCamera:CameraPose|null=null;
  private pullback = 0;
  private cinematic = false;
  private centerX = 640;
  private player(state: RaceState) { return state.riders.find(r => r.id === this.localId) ?? state.riders[0]; }
  private focal = .9;
  private reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private raceCamera=new RaceCamera();
  resetCamera(){this.raceCamera.reset();this.arrest=null;this.arrestSource=null;this.arrestCamera=null;this.shake=0;}
  cameraState(){return {...this.camera,focal:this.focal,mode:this.arrest?'arrest':this.raceCamera.mode};}
  private camera = { z: 0, y: 0, x: 0, horizon: 0, trackId: 'costa' };
  constructor(public canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }
  resize() {
    const bounds = this.canvas.getBoundingClientRect();
    const ratio = bounds.width / Math.max(1, bounds.height);
    this.w = Math.min(1600, Math.round(bounds.width));
    this.h = Math.round(this.w / ratio);
    this.projectionWidth = Math.max(this.w, this.h * 1.35);
    this.canvas.width = this.w; this.canvas.height = this.h;
    this.ctx.imageSmoothingEnabled = false;
  }
  hit() { this.shake = 7; }
  private polygon(coords: number[], fill: string) {
    const c = this.ctx; c.fillStyle = fill; c.beginPath();
    for (let i = 0; i < coords.length; i += 2) i === 0 ? c.moveTo(coords[i], coords[i + 1]) : c.lineTo(coords[i], coords[i + 1]);
    c.closePath(); c.fill();
  }
  private background(track: Track, z: number, state: RaceState) {
    const c = this.ctx, w = this.w, h = this.h;
    const horizon = this.camera.horizon - h * .02;
    const condition=raceCondition(state.condition), sea=seaColors(condition);
    const sky = c.createLinearGradient(0, 0, 0, horizon + 40);
    track.sky.forEach((col, i) => sky.addColorStop(i / 2, col));
    c.fillStyle = sky; c.fillRect(0, 0, w, h);
    const parallax = Math.sin(z / 950) * 65;
    const sunX = w * .74 - parallax * .2;
    const sunY = h * .225;
    if(condition==='night') {
      c.fillStyle='#d7ead8';
      for(let i=0;i<70;i++) { const x=visualHash(i*39+7)*w,y=visualHash(i*51+3)*h*.3;c.globalAlpha=.35+visualHash(i)*.6;c.fillRect(x,y,i%6===0?2:1,1); }
      c.globalAlpha=1;
      const halo=c.createRadialGradient(sunX,sunY,0,sunX,sunY,h*.13);halo.addColorStop(0,'#9bbbd22a');halo.addColorStop(1,'#9bbbd200');c.fillStyle=halo;c.fillRect(sunX-h*.13,sunY-h*.13,h*.26,h*.26);
      c.fillStyle='#d8e4d7';c.beginPath();c.arc(sunX,sunY,h*.032,0,Math.PI*2);c.fill();
      c.fillStyle='#aebec1';for(let i=0;i<5;i++){c.beginPath();c.arc(sunX+(visualHash(i+20)-.5)*h*.038,sunY+(visualHash(i+40)-.5)*h*.038,h*.003,0,Math.PI*2);c.fill();}
    } else if(condition!=='rain') {
      const glow=c.createRadialGradient(sunX,sunY,h*.02,sunX,sunY,h*.24);
      glow.addColorStop(0,'#ffeecb50');glow.addColorStop(1,'#ffeecb00');c.fillStyle=glow;c.fillRect(sunX-h*.24,0,h*.48,h*.48);
      c.fillStyle=condition==='day'?'#fff7d8':'#ffe7b5';c.beginPath();c.arc(sunX,sunY,h*(condition==='day'?.042:.073),0,Math.PI*2);c.fill();
      if(condition==='sunset')for(let i=0;i<5;i++){c.fillStyle=track.sky[1];c.fillRect(sunX-h*.08,sunY+10+i*8,h*.16,1+i*.5);}
    }
    c.fillStyle=condition==='rain'?'#283f4d40':condition==='night'?'#91a9bc16':condition==='day'?'#f4fcf088':'#f8d4c44a';
    for(let i=0;i<7;i++) {
      const x=((i*293-parallax*.12)%(w+240))-100,y=h*(.09+(i%3)*.045);
      if(condition==='rain')continue;
      else {c.fillRect(x,y,95+i%4*31,3);c.fillRect(x+40,y+4,140,2);}
    }
    if(condition==='rain')for(let layer=0;layer<2;layer++) {
      const cloud=[0,0,w,0];
      for(let x=w;x>=-24;x-=24)cloud.push(x,h*(.1+layer*.065)+Math.sin(x*.006+layer*2)*h*.025+Math.sin(x*.017+layer)*h*.014);
      this.polygon(cloud,layer?'#314a5724':'#20394635');
    }
    if (track.theme === 'salinas') { saltSky(c,w,h,horizon,parallax); return; }
    if(track.theme==='forest'){forestHorizon(c,w,h,horizon,parallax,condition);return;}
    if(track.theme==='port'){portHorizon(c,w,h,horizon,parallax,condition);return;}
    const mountains=condition==='night'?['#293952','#304559','#375559']:condition==='rain'?['#6b828e','#5e7884','#58777a']:condition==='day'?['#84acb7','#6b9b9b',track.theme==='desert'?'#b48b70':'#527e72']:['#827c97','#73768b',track.theme==='desert'?'#aa796f':'#667e7f'];
    for (let layer = 0; layer < 3; layer++) {
      const coords = [-50, horizon + 45];
      for (let x = -50; x <= w + 70; x += 16) {
        const p = x + parallax * (layer + 1);
        let mountain = (Math.sin(p * .006 + layer) * .45 + Math.sin(p * .012 + layer * 2) * .28 + Math.sin(p * .023) * .1 + .6);
        if (track.theme === 'coast') mountain *= clamp((x / w - .2) * 2, .07, 1);
        const y = horizon - mountain * (h * .14 - layer * h * .027) + layer * 13;
        coords.push(x, Math.round(y / 3) * 3);
      }
      coords.push(w + 70, horizon + 60);
      this.polygon(coords, mountains[layer]);
      // Light and shaded ridges add depth without covering the mountain silhouette.
      c.save(); c.beginPath();
      for (let i = 0; i < coords.length; i += 2) i ? c.lineTo(coords[i], coords[i + 1]) : c.moveTo(coords[i], coords[i + 1]);
      c.closePath(); c.clip();
      for (let i = 0; i < 12; i++) {
        const x = i * w / 9 - parallax * (layer + 1), y = horizon - h * .13;
        this.polygon([x, y, x + 25, horizon, x + w * .17, horizon, x + w * .025, y + 16], layer === 2 ? '#acaf9a20' : '#e8bdba16');
      }
      c.restore();
    }
    if (track.theme === 'coast') {
      // The horizon is visible beyond the projected road on descents.
      // Cover the entire bay. The beach follows the road geometry below.
      c.fillStyle = sea.water; c.fillRect(0, horizon, w, h - horizon);
      c.fillStyle = sea.foam;
      for (let i = 0; i < 38; i++) {
        const x = visualHash(i * 11) * w, y = horizon + 2 + visualHash(i * 17) * h * .045;
        const glint = this.reducedMotion ? 1 : 1 + .25 * Math.sin(i + state.time);
        c.fillRect(x, y, (4 + visualHash(i * 7) * 36) * glint, 1);
      }
      if(track.id===FAROL.id)drawBeacon(c,w,h,horizon,parallax,z,state,this.reducedMotion);
    }
  }
  private buildRoad(state: RaceState) {
    const player = this.player(state);
    const pose=(x:number,z:number,speed:number,walking=false):CameraPose=>{
      const pace=this.reducedMotion?0:clamp(speed/70,0,1),blend=(a:number,b:number)=>a+(b-a)*this.pullback;
      const follow=walking?12:blend(12-pace*3.4,54),height=walking?6.3:blend(6.5-pace*1.7,12),focal=walking?.9:blend(.9-pace*.2,.9);
      const slope=(elevationAt(z+35,state.trackId)-elevationAt(z,state.trackId))/35;
      const vibration=this.reducedMotion?0:Math.sin(z*.7)*pace*.55;
      const scale=focal*this.projectionWidth/(2*follow);
      return {x:walking?x*.6:blend(x*.6,0),z:z-follow,y:elevationAt(z,state.trackId)+height,focal,horizon:blend(this.h*.8-height*scale+slope*this.w*.25+vibration,this.h*.3)/this.h};
    };
    const f=player.recovery,o=f?.origin;
    const normal=pose(player.x,player.z,player.speed);
    const origin=pose(o?.x ?? f?.bikeX ?? player.x,o?.z ?? Math.min(player.z,f?.bikeZ ?? player.z),o?.speed ?? 0);
    const walking=pose(player.x,Math.min(player.z,f?.bikeZ ?? player.z),0,true);
    let selected=this.raceCamera.update(state,player,normal,origin,walking);
    if(this.arrest && this.arrestCamera){
      const t=this.reducedMotion?1:this.arrest.pullback,from=this.arrestCamera;
      const to:CameraPose={x:player.x*.6,z:player.z-22,y:elevationAt(player.z,state.trackId)+7.5,horizon:.34,focal:.9};
      selected={x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t,z:from.z+(to.z-from.z)*t,horizon:from.horizon+(to.horizon-from.horizon)*t,focal:from.focal+(to.focal-from.focal)*t};
    }
    const camZ=selected.z,camY=selected.y,cameraX=selected.x,horizon=selected.horizon*this.h;
    this.focal=selected.focal;
    const road: RoadPoint[] = [],segment=3,start=Math.floor(camZ/segment)*segment;
    let wx=0,dx=0;
    this.centerX=this.w*(.5-(this.w>this.h?.17:0)*this.pullback);
    this.camera={z:camZ,y:camY,x:cameraX,horizon,trackId:state.trackId};
    const nearZ = camZ + 1.01;
    const nearScale = this.focal / 1.01 * this.projectionWidth / 2;
    road.push({ z: nearZ, x: this.centerX - cameraX * nearScale, y: horizon - (elevationAt(nearZ, state.trackId) - camY) * nearScale, scale: nearScale, worldX: 0, clip: this.h });
    for (let i = 0; i < 520; i++) {
      const z = start + i * segment, dz = z - camZ;
      if (z <= nearZ) continue;
      const curve = curveAt(z, state.trackId);
      dx += curve * .0008 * segment;
      wx += dx * segment;
      const scale = this.focal / dz * this.projectionWidth / 2;
      const x = this.centerX + (wx - cameraX) * scale;
      const y = horizon - (elevationAt(z, state.trackId) - camY) * scale;
      road.push({ z, x, y, scale, worldX: wx, clip: this.h });
    }
    this.points = road;
  }
  private road(state: RaceState, track: Track) {
    const c = this.ctx, w = this.w, h = this.h;
    const points = this.points, condition=raceCondition(state.condition), sea=seaColors(condition);
    let maxY = h;
    // Near-to-far hill clipping recorded for both terrain and sprites.
    for (const p of points) { p.clip = maxY; maxY = Math.min(maxY, p.y); }
    for (let i = points.length - 2; i >= 0; i--) {
      const a = points[i], b = points[i + 1];
      if (a.y <= b.y || b.y >= a.clip || a.y < 0) continue;
      const alt = Math.floor(a.z / 12) % 2 === 0;
      const stripe = Math.floor(a.z / 3) % 2 === 0;
      const half=roadHalf(state.trackId,a.z),rural=track.theme==='rural',forest=track.theme==='forest';
      const aw = half * a.scale, bw = roadHalf(state.trackId,b.z) * b.scale;
      c.save(); c.beginPath(); c.rect(0, 0, w, a.clip); c.clip();
      this.polygon([0, a.y, w, a.y, w, b.y, 0, b.y], track.land[alt ? 0 : 1]);
      if (track.theme === 'salinas') saltPonds(c,a,b);
      if(rural && a.y-b.y>1.2)for(const side of [-1,1])for(let field=0;field<3;field++){
        const l=side*(12+field*8),r=side*(15+field*8);
        this.polygon([a.x+l*a.scale,a.y,a.x+r*a.scale,a.y,b.x+r*b.scale,b.y,b.x+l*b.scale,b.y],condition==='night'?'#303e3528':'#435a3120');
      }
      if (track.theme === 'coast') {
        this.polygon([0, a.y, a.x - aw * 2.7, a.y, b.x - bw * 2.7, b.y, 0, b.y], sea.water);
        this.polygon([a.x - aw * 2.7, a.y, a.x - aw * 2.2, a.y, b.x - bw * 2.2, b.y, b.x - bw * 2.7, b.y], sea.sand);
      }
      if(track.theme==='port'){
        this.polygon([0,a.y,a.x-aw*2,a.y,b.x-bw*2,b.y,0,b.y],sea.water);
        this.polygon([a.x-aw*2,a.y,a.x-aw*1.88,a.y,b.x-bw*1.88,b.y,b.x-bw*2,b.y],alt?'#bca06c':'#43545b');
      }
      this.polygon([a.x - aw * 1.13, a.y, a.x + aw * 1.13, a.y, b.x + bw * 1.13, b.y, b.x - bw * 1.13, b.y], rural?(condition==='night'?'#665640':condition==='rain'?'#775b43':'#a18a52'):condition==='night' ? '#636e6d' : alt ? '#c2b9a0' : '#bab39b');
      this.polygon([a.x - aw, a.y + 1, a.x + aw, a.y + 1, b.x + bw, b.y - .5, b.x - bw, b.y - .5], track.road[alt ? 0 : 1]);
      if(condition==='rain' && alt && !rural) {
        // Broad reflections follow the road surface, with no extra obstacles.
        for(const lane of [-3.3,3.3])this.polygon([a.x+(lane-1)*a.scale,a.y,a.x+(lane+.6)*a.scale,a.y,b.x+(lane+.6)*b.scale,b.y,b.x+(lane-1)*b.scale,b.y],'#b9d2d51a');
      }
      if(forest) {
        const ma=forestMudStrip(a.z),mb=forestMudStrip(b.z);
        if(ma && mb) {
          this.polygon([a.x+ma.left*a.scale,a.y,a.x+ma.right*a.scale,a.y,b.x+mb.right*b.scale,b.y,b.x+mb.left*b.scale,b.y],condition==='night'?'#594836':condition==='rain'?'#79583b':'#987049');
          for(const t of [.27,.72]){
            const ax=ma.left+(ma.right-ma.left)*t,bx=mb.left+(mb.right-mb.left)*t;
            this.polygon([a.x+(ax-.13)*a.scale,a.y,a.x+(ax+.13)*a.scale,a.y,b.x+(bx+.13)*b.scale,b.y,b.x+(bx-.13)*b.scale,b.y],'#392f274c');
          }
          if(visualHash(Math.floor(a.z/9)*31)>.65)this.polygon([a.x+(ma.left+.2)*a.scale,a.y,a.x+(ma.right-.2)*a.scale,a.y,b.x+(mb.right-.2)*b.scale,b.y,b.x+(mb.left+.2)*b.scale,b.y],condition==='rain'?'#d4b69245':'#c8a5753b');
        }
      }
      // Fine aggregate, patches and lane wear are anchored to the road in world space.
      const row = Math.floor(a.z / 3);
      if (a.scale > 1 && b.y < h && a.y > h * .42) {
        for (let dot = 0; dot < 18; dot++) {
          const hash = visualHash(row * 97 + dot * 17);
          const mix = visualHash(row * 53 + dot);
          const scale = b.scale + (a.scale - b.scale) * mix;
          const x = b.x + (a.x - b.x) * mix + (hash * half * 1.8 - half * .9) * scale;
          const y = b.y + (a.y - b.y) * mix;
          const exposure = this.reducedMotion ? 0 : this.player(state).speed * .012;
          const distance = this.focal * this.projectionWidth / (2 * scale);
          const trail = exposure / (distance + exposure);
          c.strokeStyle = dot % 3 ? '#c7c6af30' : '#121e2640';
          c.lineWidth = Math.max(1, scale * .028);
          c.beginPath(); c.moveTo(x, y);
          c.lineTo(x - (x - this.w / 2) * trail, y - (y - this.camera.horizon) * trail - .5);
          c.stroke();
        }
        if (row % 11 === 0) {
          const x = (visualHash(row) * half * 1.14 - half * .57) * a.scale + a.x;
          c.strokeStyle = '#202e3140'; c.lineWidth = Math.max(.5, a.scale * .015);
          c.beginPath(); c.moveTo(x, a.y); c.lineTo(x - a.scale * .25, a.y - (a.y - b.y) * .4); c.lineTo(x + a.scale * .16, b.y); c.stroke();
        }
      }
      if(rural) {
        // Two worn wheel paths per direction; no painted four-lane highway.
        for(const lane of [-2.1,2.1])for(const wheel of [-.7,.7]){
          const l=lane+wheel-.17,r=lane+wheel+.17;
          this.polygon([a.x+l*a.scale,a.y,a.x+r*a.scale,a.y,b.x+r*b.scale,b.y,b.x+l*b.scale,b.y],condition==='rain'?'#362e2522':'#efd0a02c');
        }
        if(condition==='rain' && Math.floor(a.z/33)%4===1){
          const lane=Math.floor(a.z/132)%2?-2.9:2.9;
          this.polygon([a.x+(lane-.5)*a.scale,a.y,a.x+(lane+.5)*a.scale,a.y,b.x+(lane+.5)*b.scale,b.y,b.x+(lane-.5)*b.scale,b.y],'#b6bab03a');
        }
        for(const side of [-1,1]){
          const sa=bankStrength(a.z,side),sb=bankStrength(b.z,side);if(!sa&&!sb)continue;
          const ax=side*(half+.75+(1-sa)*3.5),bx=side*(half+.75+(1-sb)*3.5);
          const ah=sa*(3.1+Math.sin(a.z/35)*.35),bh=sb*(3.1+Math.sin(b.z/35)*.35);
          const topA=a.x+(ax+side*1.6)*a.scale,topB=b.x+(bx+side*1.6)*b.scale;
          this.polygon([a.x+ax*a.scale,a.y,topA,a.y-ah*a.scale,topB,b.y-bh*b.scale,b.x+bx*b.scale,b.y],condition==='night'?'#65422f':condition==='rain'?'#794a32':alt?'#985638':'#9c593a');
          this.polygon([topA,a.y-ah*a.scale,a.x+(ax+side*3.7)*a.scale,a.y-ah*.7*a.scale,b.x+(bx+side*3.7)*b.scale,b.y-bh*.7*b.scale,topB,b.y-bh*b.scale],track.land[1]);
          if(a.scale>.45 && sa>.3){
            for(let pebble=0;pebble<3;pebble++){
              const level=.1+visualHash(row*13+pebble)*.7,x=a.x+(ax+side*1.6*level)*a.scale,y=a.y-ah*level*a.scale;
              c.fillStyle=pebble%2?'#d69b6855':'#573a2877';c.beginPath();c.ellipse(x,y,a.scale*(.08+visualHash(row)*.09),a.scale*.045,.3,0,Math.PI*2);c.fill();
            }
            if(row%4===0){c.strokeStyle='#503e2b88';c.lineWidth=Math.max(.6,a.scale*.024);c.beginPath();c.moveTo(topA,a.y-ah*a.scale);c.lineTo(topA-side*a.scale*.45,a.y-ah*a.scale*.73);c.lineTo(topA-side*a.scale*.35,a.y-ah*a.scale*.52);c.stroke();}
          }
          c.strokeStyle=condition==='night'?'#677c50':'#a7a458';c.lineWidth=Math.max(.7,a.scale*.045);c.beginPath();c.moveTo(topA,a.y-ah*a.scale);c.lineTo(topB,b.y-bh*b.scale);c.stroke();
        }
      }
      if (track.theme === 'salinas') saltReflection(c,a,b);
      if(!rural)for (const sign of [-1, 1]) {
        const curbA = aw * sign, curbB = bw * sign;
        this.polygon([a.x + curbA * 1.02,a.y,a.x + curbA * 1.065,a.y,b.x + curbB * 1.065,b.y,b.x + curbB * 1.02,b.y], track.theme==='port'?(stripe?'#d9b264':'#344951'):stripe ? '#dbd2b6' : '#b97864');
        const edge = .97 * sign;
        this.polygon([a.x + aw * edge - a.scale * .065, a.y, a.x + aw * edge + a.scale * .065, a.y, b.x + bw * edge + b.scale * .065, b.y, b.x + bw * edge - b.scale * .065, b.y], '#e1dac1');
        const centerA = (forest?forestRoad(a.z).center:0)+.12*sign,centerB=(forest?forestRoad(b.z).center:0)+.12*sign;
        this.polygon([a.x+a.scale*(centerA-.035),a.y,a.x+a.scale*(centerA+.035),a.y,b.x+b.scale*(centerB+.035),b.y,b.x+b.scale*(centerB-.035),b.y],'#eac783');
        if(stripe && (!forest || sign>0 && forestRoad(a.z).narrow<.8)) {
          const laneA=forest?2.1:half*.5*sign,laneB=forest?2.1:roadHalf(state.trackId,b.z)*.5*sign;
          this.polygon([a.x+(laneA-.055)*a.scale,a.y,a.x+(laneA+.055)*a.scale,a.y,b.x+(laneB+.055)*b.scale,b.y,b.x+(laneB-.055)*b.scale,b.y],'#d8d2bb');
        }
      }
      if (track.id === FAROL.id && a.z >= GALLERY.start && a.z < GALLERY.end) {
        this.polygon([a.x-aw,a.y,a.x+aw,a.y,b.x+bw,b.y,b.x-bw,b.y], '#1a283744');
      }
      if(forest && forestCover(a.z)>.01) {
        const shade=forestCover(a.z)*(.13+(Math.floor(a.z/12)%3===0?.06:0));
        this.polygon([0,a.y,w,a.y,w,b.y,0,b.y],`rgba(10,30,22,${shade})`);
      }
      if (a.z - this.player(state).z > 140) {
        c.fillStyle = `rgba(${condition==='night'?'34,57,76':condition==='rain'?'130,154,164':condition==='day'?'185,218,220':'203,183,165'},${clamp((a.z - this.player(state).z - 140) / 1600, 0, .35)})`;
        // Overlapping hundreds of subpixel strips paints a bright bar across the sea.
        c.fillRect(0, b.y, w, a.y - b.y + (track.theme === 'coast' ? 0 : .1));
      }
      if (Math.abs(a.z - track.distance) < 1.6) {
        for (let col = 0; col < 18; col++) for (let row = 0; row < 2; row++) {
          const l = col / 9 - 1, r = (col + 1) / 9 - 1;
          const t = row / 2, u = (row + 1) / 2;
          const ax = a.x + (b.x - a.x) * t, bx = a.x + (b.x - a.x) * u;
          const ap = aw + (bw - aw) * t, bp = aw + (bw - aw) * u;
          this.polygon([ax + ap * l, a.y + (b.y - a.y) * t, ax + ap * r, a.y + (b.y - a.y) * t, bx + bp * r, a.y + (b.y - a.y) * u, bx + bp * l, a.y + (b.y - a.y) * u], (col + row) % 2 ? '#242c30' : '#eeebd3');
        }
      }
      c.restore();
    }
  }
  private project(z: number, lateral: number): Point | null {
    const pts = this.points;
    if (!pts.length || z < pts[0].z || z > pts[pts.length - 1].z) return null;
    let lo = 0, hi = pts.length - 1;
    while (lo + 1 < hi) { const mid = (lo + hi) >> 1; if (pts[mid].z <= z) lo = mid; else hi = mid; }
    const a = pts[lo], b = pts[lo + 1], t = clamp((z - a.z) / (b.z - a.z), 0, 1);
    const scale = this.focal / Math.max(1, z - this.camera.z) * this.projectionWidth / 2;
    const wx = a.worldX + (b.worldX - a.worldX) * t;
    const road = this.centerX + (wx - this.camera.x) * scale;
    return { x: road + lateral * scale, y: this.camera.horizon - (elevationAt(z, this.camera.trackId) - this.camera.y) * scale, scale, road, clip: a.clip };
  }
  private scenery(state: RaceState, track: Track, z: number, i: number) {
    if (track.theme === 'salinas') {
      if (i%3!==1 && i%5!==1) return;
      const p = this.project(z, (i%2 ? -1 : 1) * (i%5===1 ? 23 : 30));
      if (!p || p.scale<.48 || p.y>p.clip+10 || p.x<-p.scale*15 || p.x>this.w+p.scale*15) return;
      this.ctx.save();
      this.ctx.translate(p.x,p.y);
      this.ctx.scale(p.scale,p.scale);
      saltScenery(this.ctx,i,this.reducedMotion ? 0 : state.time);
      this.ctx.restore();
      return;
    }
    if (track.id === FAROL.id && z >= GALLERY.start - 8 && z <= GALLERY.end + 8) return;
    if(track.theme==='forest') {
      const c=this.ctx,condition=raceCondition(state.condition),half=forestRoad(z).half,cover=forestCover(z);
      for(const layer of [1,0])for(const side of [-1,1]) {
        if(!layer && FOREST_WILDLIFE.some(a=>a.side===side && Math.abs(a.z-z)<24))continue;
        const lateral=side*(half+5+layer*10+visualHash(i*17+side)*3);
        const p=this.project(z,lateral);if(!p || p.y>p.clip+20 || p.scale<.16)continue;
        const height=p.scale*(17+layer*5+cover*3+visualHash(i*31)*4),width=height*(layer?.9:.8);
        c.save();c.beginPath();c.rect(0,0,this.w,p.clip);c.clip();
        if(layer)c.globalAlpha=.85;
        c.drawImage(forestSprite(condition,i+(side>0?2:0)+layer),p.x-width/2,p.y-height,width,height);c.restore();
      }
      return;
    }
    if(track.theme==='rural') {
      const side=i%2?1:-1;
      let kind:FarmProp='tree',lateral=side*(11+visualHash(i*17)*7),height=10,width=8.6;
      if(i%19===3){kind='house';lateral=side*25;height=9;width=13;}
      else if(i%23===7){kind='barn';lateral=side*28;height=12;width=17;}
      else if(i%29===11){kind='windmill';lateral=side*22;height=15;width=12;}
      else if(i%7===0){kind='hay';lateral=side*11;height=3.4;width=5;}
      else if(i%3!==0)return;
      const p=this.project(z,lateral);if(!p || p.y>p.clip+20 || p.scale<.16)return;
      const c=this.ctx;c.save();c.beginPath();c.rect(0,0,this.w,p.clip);c.clip();
      c.drawImage(farmSprite(kind,raceCondition(state.condition),i),p.x-p.scale*width/2,p.y-p.scale*height,p.scale*width,p.scale*height);c.restore();return;
    }
    if(track.theme==='port'){
      let kind:PortProp, lateral:number, width:number,height:number;
      if(i%17===0){kind='ship';lateral=-44;width=55;height=30;}
      else if(i%7===0){kind='crane';lateral=-26;width=25;height=22;}
      else if(i%7===3){kind='warehouse';lateral=24;width=23;height=16;}
      else if(i%3===0){kind='containers';lateral=i%2?-20:18;width=13;height=10;}
      else if(i%2===0){kind='lamp';lateral=8.6;width=10;height=9;}
      else return;
      const p=this.project(z,lateral);if(!p || p.y>p.clip+20 || p.scale<.16)return;
      const c=this.ctx;c.save();c.beginPath();c.rect(0,0,this.w,p.clip);c.clip();
      c.drawImage(portSprite(kind,raceCondition(state.condition),i),p.x-p.scale*width/2,p.y-p.scale*height,p.scale*width,p.scale*height);c.restore();return;
    }
    const side = i % 2 ? 1 : -1;
    // Leave only low roadside vegetation between the rider and the beacon.
    if (track.id === FAROL.id && side < 0) return;
    const lateral = side * (9.2 + visualHash(i * 13) * 5);
    const p = this.project(z, lateral);
    if (!p || p.y > p.clip + 20 || p.y < 0 || p.scale < .16) return;
    const c = this.ctx;
    c.save(); c.beginPath(); c.rect(0, 0, this.w, p.clip); c.clip();
    const kind = i % 17 === 6 && side > 0 ? 'building' : track.theme === 'coast' ? 'palm' : track.theme === 'mountain' ? 'pine' : 'cactus';
    const height = p.scale * (kind === 'palm' ? 13.5 : kind === 'pine' ? 12 : kind === 'building' ? 7.5 : 7);
    const width = height * 192 / 224;
    c.fillStyle = '#263e3628'; c.beginPath(); c.ellipse(p.x + width * .15, p.y, width * .34, p.scale * .24, -.1, 0, Math.PI * 2); c.fill();
    c.drawImage(scenerySprite(kind, i), p.x - width / 2, p.y - height, width, height);
    c.restore();
  }
  private roadside(state: RaceState) {
    const c = this.ctx, pz = this.camera.z;
    // Real projected points make markers sweep past faster as they approach the camera.
    if(state.trackId!=='terra')for (let i = Math.floor(pz / 8) + 100; i >= Math.floor((pz - 12) / 8); i--) {
      const z = i * 8;
      for (const side of [-1, 1]) {
        const p = this.project(z, side * (state.trackId==='mata'?roadHalf(state.trackId,z)+.7:GUARD_RAIL_X));
        const next = this.project(z + 8, side * (state.trackId==='mata'?roadHalf(state.trackId,z+8)+.7:GUARD_RAIL_X));
        if (next && hasGuardRail(state.trackId,side)) {
          // The beam can still cross the viewport after its nearest post has left it.
          // Clip its length at the camera plane and its projected face at the terrain.
          const near = p ?? this.project(this.points[0].z, side * GUARD_RAIL_X);
          if (near) {
            c.save(); c.beginPath(); c.rect(0, 0, this.w, near.clip); c.clip();
            this.polygon([near.x,near.y-near.scale*.65,near.x,near.y-near.scale*.92,next.x,next.y-next.scale*.92,next.x,next.y-next.scale*.65], '#a3aaa1');
            this.polygon([near.x,near.y-near.scale*.895,near.x,near.y-near.scale*.92,next.x,next.y-next.scale*.92,next.x,next.y-next.scale*.895], '#e4dfc0');
            c.restore();
          }
        }
        if (!p || p.y-p.scale*1.08 >= p.clip || p.y < 0) continue;
        c.save(); c.beginPath(); c.rect(0, 0, this.w, p.clip); c.clip();
        c.fillStyle = '#e3dfc7'; c.fillRect(p.x-p.scale*.055,p.y-p.scale*1.08,Math.max(1,p.scale*.11),p.scale*1.08);
        c.fillStyle = '#f0a372'; c.fillRect(p.x-p.scale*.055,p.y-p.scale*.96,Math.max(1,p.scale*.11),p.scale*.2);
        c.restore();
      }
    }
    if(state.trackId==='terra') {
      const condition=raceCondition(state.condition);
      for(let i=Math.floor(pz/12)+65;i>=Math.floor((pz-12)/12);i--)for(const side of [-1,1]){
        const z=i*12;if(bankStrength(z,side)>0 || bankStrength(z+12,side)>0)continue;
        const p=this.project(z,side*6.7),q=this.project(z+12,side*6.7);if(!p || !q || p.y>p.clip+3)continue;
        c.save();c.beginPath();c.rect(0,0,this.w,p.clip);c.clip();
        c.fillStyle=condition==='night'?'#7b7760':'#9e8b63';c.fillRect(p.x-p.scale*.08,p.y-p.scale*1.4,Math.max(1,p.scale*.16),p.scale*1.4);
        for(const level of [.55,1.12]){c.strokeStyle=condition==='night'?'#9eab9277':'#596747aa';c.lineWidth=Math.max(.6,p.scale*.025);c.beginPath();c.moveTo(p.x,p.y-p.scale*level);c.lineTo(q.x,q.y-q.scale*level);c.stroke();}
        c.restore();
      }
      for(let z=430;z<7200;z+=1380){const p=this.project(z,5.9);if(!p || p.y>p.clip+3)continue;c.save();c.beginPath();c.rect(0,0,this.w,p.clip);c.clip();c.drawImage(farmSprite('tractorSign',condition),p.x-p.scale*1.6,p.y-p.scale*3.7,p.scale*3.2,p.scale*3.7);c.restore();}
    }
    // Crop the transparent sprite padding: these are full-sized roadside shrubs,
    // close enough to cross the edge of the view as the player passes them.
    if(state.trackId!=='porto' && state.trackId!=='mata' && state.trackId!=='salinas')for (let i = Math.floor(pz / 8) + 55; i >= Math.floor((pz - 12) / 8); i--) {
      for (const side of [-1, 1]) {
        if(state.trackId==='terra' && bankStrength(i*8+4,side)>0)continue;
        const p = this.project(i*8+4,side*(roadHalf(state.trackId,i*8+4)+1.1+visualHash(i*71+side)*2.5));
        if (!p || p.y > p.clip + 3 || p.scale < .7) continue;
        const kind = i%7===0 ? 'rock' : 'bush';
        const h = p.scale*(kind === 'rock' ? 1.3 : .85), w = h*(kind === 'rock' ? 2.2 : 3.1);
        c.save(); c.beginPath(); c.rect(0,0,this.w,p.clip); c.clip();
        c.drawImage(scenerySprite(kind,i),0,kind==='rock'?140:168,192,kind==='rock'?84:56,p.x-w/2,p.y-h,w,h);
        c.restore();
      }
    }
    if(state.trackId==='porto')for(const work of PORT_WORKS){
      const p=this.project(work.start-180,work.side*8.5);if(!p || p.y>p.clip+3)continue;
      c.save();c.beginPath();c.rect(0,0,this.w,p.clip);c.clip();
      c.drawImage(portSprite('works',raceCondition(state.condition)),p.x-p.scale*2.6,p.y-p.scale*4.6,p.scale*5.2,p.scale*4.6);c.restore();
    }
    // Curves are signposted ahead, using the actual track curvature.
    for (let i = Math.floor(pz/160); i < Math.floor(pz/160)+8; i++) {
      const z=i*160+45, curve=curveAt(z,state.trackId);
      if(Math.abs(curve)<.45) continue;
      const side=curve>0?-1:1, p=this.project(z,side*(roadHalf(state.trackId,z)+1.4));
      if(!p || p.y>p.clip+3) continue;
      c.save(); c.beginPath(); c.rect(0,0,this.w,p.clip);c.clip();
      c.fillStyle='#66746b';c.fillRect(p.x-p.scale*.055,p.y-p.scale*2.4,p.scale*.11,p.scale*2.4);
      c.fillStyle='#e6cc8c';c.fillRect(p.x-p.scale*.8,p.y-p.scale*3.6,p.scale*1.6,p.scale*1.35);
      const cx=p.x,cy=p.y-p.scale*2.9,s=p.scale*.45,d=curve>0?1:-1;
      c.strokeStyle='#293c3b';c.lineWidth=Math.max(1,p.scale*.16);c.beginPath();c.moveTo(cx-d*s*.6,cy-s*.7);c.lineTo(cx+d*s*.5,cy);c.lineTo(cx-d*s*.6,cy+s*.7);c.stroke();c.restore();
    }
  }
  private speedFlow(state: RaceState, menu: boolean) {
    const player = this.player(state);
    if (menu || this.reducedMotion || player.speed < 20) return;
    const c = this.ctx, pace = clamp((player.speed - 20) / 45, 0, 1);
    // Project the same roadside fleck at both ends of a short exposure. The
    // resulting trails follow bends, depend on real speed and leave actors clear.
    const first = Math.floor((player.z - 12) / 3);
    for (let i = first + 34; i >= first; i--) {
      for (const side of [-1, 1]) {
        const z = i * 3 + visualHash(i * 31) * 2;
        const x = side * (roadHalf(state.trackId,z)+1.2 + visualHash(i * 19 + side) * 4.5);
        const p = this.project(z, x), tail = this.project(z + player.speed * .035, x);
        if (!p || !tail || p.y > p.clip + 2 || p.y < this.camera.horizon || p.x < -120 || p.x > this.w + 120) continue;
        const alpha = pace * clamp((p.y - this.camera.horizon) / (this.h * .45), 0, 1) * .42;
        c.strokeStyle = `rgba(234,224,182,${alpha})`; c.lineWidth = Math.max(1, p.scale * .035);
        c.beginPath(); c.moveTo(tail.x, tail.y); c.lineTo(p.x, p.y); c.stroke();
      }
    }
    // Wind stays at the periphery; no blur over traffic or combat targets.
    const vanishing = this.project(player.z + 180, 0);
    if (!vanishing) return;
    for (let i = 0; i < 24; i++) {
      const side = i % 2 ? 1 : -1;
      const t = (visualHash(i * 43) + player.z / 24) % 1;
      const travel = .5 + t * .8;
      const dx = side * this.w * (.5 + visualHash(i * 13) * .15);
      const dy = this.h * (.12 + visualHash(i * 29) * .42);
      const x = vanishing.x + dx * travel, y = vanishing.y + dy * travel;
      if (Math.abs(x - this.w / 2) < this.w * .3) continue;
      const length = (.035 + pace * .09) * travel * travel;
      c.strokeStyle = `rgba(244,235,205,${Math.sin(t * Math.PI) * pace * pace * .24})`;
      c.lineWidth = 1 + pace;
      c.beginPath(); c.moveTo(x - dx * length, y - dy * length); c.lineTo(x, y); c.stroke();
    }
  }
  private pedestrian(r:Rider,state:RaceState){
    const f=r.recovery!,p=this.project(r.z,r.x);if(!p || p.y>p.clip+80)return;
    const c=this.ctx,h=Math.min(p.scale*3.15,this.h*.34),w=h*88/128,sliding=f.phase==='sliding';
    c.save();c.beginPath();c.rect(0,0,this.w,r.id===this.localId?this.h:p.clip);c.clip();
    const rising=f.phase==='gettingUp'?clamp(1-f.timer/.75,0,1):0;
    const fallen=sliding || f.phase==='gettingUp' || f.phase==='exploding';
    if(fallen){
      drawFallenRider(c,r,rising,(x,z,height)=>{const point=this.project(z,x);return point?{x:point.x,y:point.y-height*point.scale}:null;});
      c.restore();
      return;
    }
    c.fillStyle='#13232c70';c.beginPath();c.ellipse(p.x,p.y,w*.4,h*.055,0,0,Math.PI*2);c.fill();
    c.translate(p.x,p.y-h*.5);
    if(f.phase==='mounting')c.scale(1,.75);
    c.drawImage(pedestrianSprite(r,f.phase==='walking'&&(!r.finishedOnFoot || r.speed>.1)?Math.floor(f.cycle*2)%8:-1,f.facingZ<-.1,!!r.finishedOnFoot&&r.id===this.winnerId),-w/2,-h/2,w,h);
    c.restore();
    if(f.hitCooldown>.7){c.fillStyle='#ffe09b';c.font=`bold ${Math.max(11,h*.19)}px monospace`;c.textAlign='center';c.fillText('✦',p.x,p.y-h-5);}
  }
  private fallenBike(r:Rider,state:RaceState,abandoned?:AbandonedBike){
    if(!abandoned && r.recovery?.bikeTaken)return;
    const f=abandoned?{...abandoned,phase:'walking' as const,timer:0}:r.recovery!,p=this.project(f.bikeZ,f.bikeX);if(!p || p.y>p.clip+55)return;
    const c=this.ctx,h=Math.min(p.scale*3.55,this.h*.36),w=h*88/128;
    c.save();c.beginPath();c.rect(0,0,this.w,p.clip);c.clip();c.fillStyle='#17293380';c.beginPath();c.ellipse(p.x,p.y,h*.36,h*.07,0,0,Math.PI*2);c.fill();
    c.translate(p.x,p.y-h*.07);c.scale(1,.6);c.rotate(1.4);
    if(f.phase==='exploding')c.filter='grayscale(1) brightness(.27)';
    c.drawImage(bikeSprite(abandoned?.color ?? r.color,'parked',1,r.profile==='police',0,getBike(abandoned?.bikeId ?? r.bikeId).style,'',0,'',false,'integral','white',(abandoned?.bikeId ?? r.bikeId)===POLICE_BIKE_ID),-w/2,-h/2,w,h);c.restore();
    if(f.bikeVZ>1 || Math.abs(f.bikeVX)>1){c.fillStyle=state.trackId==='terra'?'#bd9d67':'#ffd998';for(let i=0;i<6;i++)c.fillRect(p.x+(Math.sin(state.time*22+i)*w*.4),p.y+(i%3)*2,Math.max(1,p.scale*.06),2);}
    if(f.phase==='exploding'){this.bikeExplosion(p.x,p.y,h,EXPLOSION_SECONDS-f.timer);return;}
    const local=state.riders.find(p=>p.id===this.localId),stealable=!abandoned && !state.multiplayer && r.profile==='police' && r.integrity>0 && f.phase!=='mounting' && !!local?.recovery && !local.stolenPoliceBike;
    if(!abandoned && (r.id===this.localId || stealable) && !this.arrest && r.finishedAt===null){
      const viewer=stealable?local!:r,distance=Math.round(Math.hypot(viewer.x-f.bikeX,viewer.z-f.bikeZ)),label=`${stealable?'ROUBAR MOTO':'SUA MOTO'} · ${distance}m`,y=p.y-h*.58;
      c.font=`700 ${this.w<500?11:13}px Barlow,sans-serif`;c.textAlign='center';const tw=c.measureText(label).width,x=clamp(p.x,tw/2+8,this.w-tw/2-8);
      c.fillStyle='#172f36ed';c.fillRect(x-tw/2-7,y-20,tw+14,23);c.fillStyle='#deff70';c.fillText(label,x,y-4);this.polygon([p.x-5,y+4,p.x+5,y+4,p.x,y+12],'#deff70');
    }
  }
  private bikeExplosion(x:number,y:number,size:number,age:number){
    const c=this.ctx,t=clamp(age/EXPLOSION_SECONDS,0,1),s=size*1.25;
    c.save();
    // A single deterministic burst; expanding smoke replaces fire as it cools.
    for(let i=0;i<9;i++){
      const a=i*2.399,spread=.2+t*.65,rx=x+Math.cos(a)*s*spread*.55,ry=y-s*(.15+t*.7)+Math.sin(a)*s*.17;
      const radius=s*(.12+t*.22)*(i%2?.8:1);
      c.globalAlpha=(.6-t*.26)*Math.min(1,age*6);c.fillStyle=i%2?'#394247':'#606164';
      c.beginPath();c.ellipse(rx,ry,radius,radius*.8,0,0,Math.PI*2);c.fill();
    }
    if(t<.66){
      c.globalAlpha=Math.min(1,age*15)*(1-t/.66);
      const radius=s*(.18+Math.sin(Math.min(1,t*2)*Math.PI)*.57);
      for(let i=0;i<7;i++){
        const a=i*2.399,rx=x+Math.cos(a)*radius*.47,ry=y-s*.2+Math.sin(a)*radius*.4;
        c.fillStyle=i%2?'#ff742d':'#ffb33e';c.beginPath();c.arc(rx,ry,radius*.52,0,Math.PI*2);c.fill();
      }
      c.fillStyle='#fff0a3';c.beginPath();c.ellipse(x,y-s*.2,radius*.42,radius*.36,0,0,Math.PI*2);c.fill();
    }
    c.globalAlpha=1-t;
    for(let i=0;i<16;i++){
      const a=i*2.399,travel=s*t*(.8+(i%3)*.25),px=x+Math.cos(a)*travel,py=y-s*.2-Math.abs(Math.sin(a))*travel+s*t*t*.8;
      c.fillStyle=i%3?'#ffd878':'#3e3934';c.fillRect(px,py,Math.max(2,s*.025),Math.max(2,s*.018));
    }
    c.restore();
  }
  private rider(r: Rider, state: RaceState, targetId: string | undefined) {
    if(this.arrest && r.id===this.localId){
      if(!this.arrest.standing && r.recovery){this.pedestrian(r,state);return;}
      this.arrestFigure(r,r.x,r.z,false);return;
    }
    if(r.recovery){this.pedestrian(r,state);return;}
    const p = this.project(r.z, r.x);
    if (!p || p.y < 0 || p.y > p.clip + 100) return;
    const c = this.ctx, player = r.id === this.localId;
    const support=kneeSupport(r,curveAt(r.z,state.trackId),state.trackId),kneeSide=support>.35 && r.attack?.kind!=='kick'?(r.kneeSide ?? 0):0;
    const skid=state.trackId==='mata'?(r.mudSlip ?? 0):0;
    const leanAngle=r.lean*.65*(1-support)+support*(r.kneeSide ?? 0)*.59+skid*(r.mudSide ?? 1)*(.22+Math.sin(skid*14)*.18);
    let height = p.scale * 3.55;
    height = Math.min(height, this.h * .36);
    const width = height * 88 / 128;
    if (height < 3) return;
    c.save(); c.beginPath(); c.rect(0, 0, this.w, player ? this.h : p.clip); c.clip();
    c.fillStyle = '#15293670'; c.beginPath(); c.ellipse(p.x, p.y - 2, width * .4, height * .045, 0, 0, Math.PI * 2); c.fill();
    if (r.immune && Math.floor(state.time * 10) % 2) c.globalAlpha = .48;
    if(state.trackId==='terra' && r.speed>12 && !r.crash && !(r.jumpTime!>0)){
      const wet=raceCondition(state.condition)==='rain';c.fillStyle=wet?'#80684455':'#dbb87e35';
      for(let i=0;i<5;i++){const age=((r.z*.08+i*.21)%1+1)%1;const size=height*(.025+age*.06);c.beginPath();c.ellipse(p.x+(i%2?1:-1)*width*(.16+age*.52),p.y-height*.03-age*height*.045,size,size*.3,0,0,Math.PI*2);c.fill();}
    }
    if(skid>0 && !r.crash){
      c.fillStyle='#8a593bdd';
      for(let i=0;i<9;i++){const phase=((r.z*.12+i*.17)%1+1)%1,size=height*(.012+phase*.013);c.beginPath();c.ellipse(p.x+(i%2?1:-1)*width*(.2+phase*.6),p.y-phase*height*.1,size,size*.55,0,0,Math.PI*2);c.fill();}
    }
    const lift=jumpHeight(r)*p.scale;
    c.translate(p.x, p.y-lift);
    if (r.crash) {
      c.rotate(1.25); c.translate(-height * .23, -width * .14);
      for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f9cd8b' : '#d2b78d'; c.fillRect(-width * .8 + Math.sin(state.time * 13 + i) * width, -height * .2 - i * 3, 4, 4); }
    } else { c.rotate(leanAngle); if (!this.reducedMotion) c.translate(0, Math.sin(r.z * 1.1) * Math.min(1, r.speed / 50) * height * .003); }
    const struck=this.finishPolice?.hit && this.finishPolice.targetId===r.id;
    const parked=this.finishPolice?.id===r.id && this.finishPolice.phase!=='arriving' || this.arrest?.police.id===r.id && this.arrest.police.phase!=='arriving';
    if(struck)c.rotate(this.finishPolice!.side*.14);
    const champion=r.id===this.winnerId && r.finishedAt!==null && !struck;
    const pose = parked?'parked':champion?'celebrate':r.attack && r.attack.age > .08 ? r.attack.kind : 'ride';
    const frame=parked?Math.floor(state.time*8)%2:champion?(this.reducedMotion?0:Math.floor(state.time*3)%3):getBike(r.bikeId).style==='bicycle'?Math.floor((r.pedalPhase ?? 0)*4/Math.PI)%8:r.speed > 8 ? Math.floor(r.z * 1.6) % 3 : 0;
    c.drawImage(bikeSprite(r.color, pose, r.attack?.side ?? 1, r.profile === 'police', frame, getBike(r.bikeId).style,getKneePad(r.kneePadId)?.color,kneeSide,r.weaponId,stunting(r),r.helmetId,r.helmetColorId,r.bikeId===POLICE_BIKE_ID), -width / 2, -height, width, height);
    if(struck){c.strokeStyle='#ffeaa0';c.lineWidth=Math.max(1,height*.018);for(let i=0;i<5;i++){const a=i*Math.PI*.4;c.beginPath();c.moveTo(Math.cos(a)*width*.3,-height*.77+Math.sin(a)*width*.3);c.lineTo(Math.cos(a)*width*.48,-height*.77+Math.sin(a)*width*.48);c.stroke();}}
    if((r.nitroTime ?? 0)>0 && !r.crash){
      for(const side of [-1,1]){
        const x=side*width*.26,flicker=.8+Math.sin(state.time*45)*.2;
        c.fillStyle='#73dffe';c.beginPath();c.moveTo(x-width*.04,-height*.14);c.lineTo(x+width*.04,-height*.14);c.lineTo(x,height*.09*flicker);c.closePath();c.fill();
        c.fillStyle='#f1ffdf';c.fillRect(x-width*.015,-height*.14,width*.03,height*.09);
      }
    }
    c.restore();
    if(champion && height>30){
      c.save();c.textAlign='center';c.font="700 12px 'Barlow Condensed',sans-serif";const text=player?'VOCÊ VENCEU':`${r.name} VENCEU`,tw=c.measureText(text).width,y=p.y-height-8;
      c.fillStyle='#172c32d9';c.fillRect(p.x-tw/2-5,y-12,tw+10,17);c.fillStyle='#deff70';c.fillText(text,p.x,y);c.restore();
    }
    if (!this.cinematic && !champion && !player && height > 58 && !r.crash && p.y < p.clip + 5) {
      c.save();
      c.font = `600 ${clamp(height * .13, 10, 13)}px monospace`; c.textAlign = 'center';
      const y = p.y - lift - height - 12;
      c.fillStyle = '#172c32b8'; const tw = c.measureText(r.name).width; c.fillRect(p.x - tw / 2 - 7, y - 13, tw + 14, 19);
      c.fillStyle = targetId === r.id ? '#dfff71' : '#f4edd8'; c.fillText(r.name, p.x, y);
      if (r.health < 98) { c.fillStyle = '#253e42'; c.fillRect(p.x - 21, y + 9, 42, 3); c.fillStyle = r.health < 30 ? '#ff826b' : r.color; c.fillRect(p.x - 21, y + 9, 42 * r.health / 100, 3); }
      if (r.attack) { c.fillStyle = '#ff9b65'; c.font = 'bold 20px monospace'; c.fillText('!', p.x, y - 23); }
      if (targetId === r.id) { c.strokeStyle = '#e2ff7b'; c.lineWidth = 2; c.beginPath(); c.moveTo(p.x - width * .5, p.y - height * .5 - 8); c.lineTo(p.x - width * .5 - 7, p.y - height * .5); c.lineTo(p.x - width * .5, p.y - height * .5 + 8); c.stroke(); }
      c.restore();
    }
    if(!this.cinematic && r.speech && r.speech.until>state.time && !r.crash && !r.out && height>40) {
      const text=TAUNTS[r.speech.index];if(!text)return;
      c.save();c.font=`600 ${player?13:11}px 'Barlow',sans-serif`;c.textAlign='center';c.textBaseline='middle';
      const headX=p.x+Math.sin(leanAngle)*height*.9,headY=p.y-lift-Math.cos(leanAngle)*height;
      const bw=c.measureText(text).width+24,bh=29,bx=clamp(headX-bw/2,8,this.w-bw-8),by=Math.max(12,headY-42);
      c.fillStyle='#f0f1ddec';c.strokeStyle='#2b4d4e';c.lineWidth=1.5;c.beginPath();c.roundRect(bx,by,bw,bh,7);c.fill();c.stroke();
      const tip=clamp(headX,bx+12,bx+bw-12);c.beginPath();c.moveTo(tip-5,by+bh-1);c.lineTo(tip,by+bh+7);c.lineTo(tip+5,by+bh-1);c.fill();
      c.fillStyle='#183036';c.fillText(text,bx+bw/2,by+bh/2);c.restore();
    }
  }
  private atmosphere(state: RaceState) {
    const condition=raceCondition(state.condition),c=this.ctx,w=this.w,h=this.h;
    if(condition==='night') {
      c.fillStyle='#08182e24';c.fillRect(0,0,w,h);
      // Project a headlight pool entirely inside the roadway.
      const me=this.player(state),a=this.project(me.z+4,me.x),b=this.project(me.z+95,me.x);
      if(a&&b) {
        const glow=c.createLinearGradient(0,b.y,0,a.y);glow.addColorStop(0,'#d5eac500');glow.addColorStop(.7,'#d5eac524');glow.addColorStop(1,'#d5eac500');
        c.save();c.beginPath();c.moveTo(a.x-2.5*a.scale,a.y);c.lineTo(b.x-3*b.scale,b.y);c.lineTo(b.x+3*b.scale,b.y);c.lineTo(a.x+2.5*a.scale,a.y);c.closePath();c.fillStyle=glow;c.fill();c.restore();
      }
    }
    if(condition!=='rain')return;
    const time=this.reducedMotion?0:state.time,pace=this.player(state).speed/70;
    c.strokeStyle='#deedf66b';c.lineWidth=1;
    c.beginPath();
    for(let i=0;i<(this.reducedMotion?35:100);i++) {
      const x=(visualHash(i*79+1)*w-time*(30+pace*28)+w*1000)%w;
      const y=(visualHash(i*47+5)*h+time*(340+visualHash(i)*260))%h;
      const len=6+visualHash(i*7)*15;c.moveTo(x,y);c.lineTo(x-3-pace*4,y+len);
    }
    c.stroke();
    // Small splashes on the visible shoulder; bounded work regardless of speed.
    c.strokeStyle='#d2e8e946';c.beginPath();
    for(let i=0;i<18;i++){const age=(time*1.7+visualHash(i*13))%1,x=visualHash(i*91)*w,y=h*(.6+visualHash(i*51)*.35);c.moveTo(x-age*4,y);c.lineTo(x+age*4,y);}
    c.stroke();
  }
  private finishArea(state: RaceState, entities: {z:number;draw:()=>void}[]) {
    const length=getTrack(state.trackId).distance,half=roadHalf(state.trackId),c=this.ctx,condition=raceCondition(state.condition);
    if(this.camera.z<length-1500 || this.camera.z>length+80)return;
    for(const side of [-1,1]){
      for(let i=0;i<2;i++){
        const z=length+10+i*25,x=side*(half+4.5);
        entities.push({z,draw:()=>{
          const p=this.project(z,x);if(!p || p.y>p.clip+4)return;
          c.save();c.beginPath();c.rect(0,0,this.w,p.clip);c.clip();c.fillStyle='#10252c70';c.beginPath();c.ellipse(p.x,p.y,p.scale*2.3,p.scale*.4,0,0,Math.PI*2);c.fill();
          c.drawImage(carSprite(side>0?(i?'#679d9d':'#d97453'):(i?'#ddd5b9':'#aabcca'),true,i===1),p.x-p.scale*2.1,p.y-p.scale*3.4,p.scale*4.2,p.scale*3.4);c.restore();
        }});
      }
      for(let i=0;i<9;i++){
        const z=length-5+i*5,x=side*(half+1.35+(i%3)*.7),index=i+(side>0?3:0);
        entities.push({z,draw:()=>{
          const p=this.project(z,x);if(!p || p.y>p.clip+3)return;
          const frame=this.reducedMotion?0:Math.floor(state.time*4+i*.7)%3;
          const h=p.scale*2.6,w=h*36/56;c.save();c.beginPath();c.rect(0,0,this.w,p.clip);c.clip();
          c.drawImage(finishFan(index,!!this.winnerId,frame,condition),p.x-w/2,p.y-h,w,h);c.restore();
        }});
      }
    }
    entities.push({z:length,draw:()=>{
      const p=this.project(length,0);if(!p || p.y>p.clip+4)return;
      const left=p.road-(half+.8)*p.scale,width=(half*2+1.6)*p.scale,gantryHeight=14.5,top=p.y-gantryHeight*p.scale;
      c.save();c.beginPath();c.rect(0,0,this.w,p.clip);c.clip();
      for(const x of [left,left+width-.22*p.scale]){
        c.fillStyle='#293e46';c.fillRect(x,top,.22*p.scale,gantryHeight*p.scale);c.fillStyle='#d4d7bc';c.fillRect(x,top,.07*p.scale,gantryHeight*p.scale);
      }
      c.drawImage(finishBanner(),left,top,width,p.scale*2.1);
      if(condition==='night' || condition==='rain')for(let i=0;i<10;i++){
        c.fillStyle=i%2?'#deff70':'#fff0cb';c.beginPath();c.arc(left+width*(i+.5)/10,top+2.2*p.scale,Math.max(1,.055*p.scale),0,Math.PI*2);c.fill();
      }
      c.restore();
    }});
  }
  private arrestFigure(r:Rider,x:number,z:number,officer:boolean){
    const scene=this.arrest;if(!scene)return;
    const p=this.project(z,x);if(!p || p.y>p.clip+25)return;
    const h=Math.min(p.scale*3.15,this.h*.34),w=h*88/128,c=this.ctx;
    c.save();c.beginPath();c.rect(0,0,this.w,p.clip);c.clip();c.fillStyle='#14243080';c.beginPath();c.ellipse(p.x,p.y,w*.35,h*.045,0,0,Math.PI*2);c.fill();
    c.drawImage(arrestPerson(r,officer,scene.police.phase,this.reducedMotion?0:scene.police.frame,scene.police.side),p.x-w/2,p.y-h,w,h);c.restore();
  }
  render(state: RaceState, menu = false, localId = 'player', finishElapsed: number | null = null, officer?:FinishPoliceArrival|null,arrestSource?:RaceState|null) {
    this.localId = localId;
    this.cinematic=!menu && finishElapsed!==null;
    if(arrestSource && !menu){
      if(this.arrestSource!==arrestSource)this.arrestCamera={...this.camera,horizon:this.camera.horizon/this.h,focal:this.focal};
      this.arrestSource=arrestSource;this.arrest=arrestScene(arrestSource,localId,finishElapsed ?? 0);
    }else {this.arrest=null;this.arrestSource=null;this.arrestCamera=null;}
    const finish=finishScene(state,localId,menu?null:finishElapsed,officer);
    this.finishPolice=finish.police;
    this.winnerId=menu?null:finish.winnerId;this.pullback=menu?0:this.reducedMotion&&finishElapsed!==null?1:finish.pullback;state=finish.state;
    if(this.arrest){state=this.arrest.state;this.pullback=this.arrest.pullback;this.winnerId=null;this.finishPolice=null;}
    const c = this.ctx, track = conditionTrack(getTrack(state.trackId),state.condition), player = this.player(state);
    c.save();
    if (this.shake > .1 && !this.reducedMotion) { c.translate(this.w / 2, this.h / 2); c.scale(1.016, 1.016); c.translate(-this.w / 2, -this.h / 2); c.translate(Math.sin(state.tick * 8) * this.shake, Math.cos(state.tick * 7) * this.shake * .6); this.shake *= .83; }
    this.buildRoad(state);
    this.background(track, this.camera.z, state);
    this.road(state, track); this.roadside(state);
    this.speedFlow(state, menu);
    const entities: { z: number; draw: () => void }[] = [];
    if (track.id === FAROL.id) {
      entities.push({ z: LOOKOUT.start, draw: () => {
        const point = this.project(LOOKOUT.start, 10);
        if (point && point.y <= point.clip + 4) drawLookoutSign(c, point, this.w);
      } });
      for (let z = GALLERY.start; z < GALLERY.end; z += 8) {
        if (z + 8 <= this.camera.z + 1.1 || z > this.camera.z + 1200) continue;
        entities.push({ z, draw: () => {
          const near = this.project(Math.max(z, this.camera.z + 1.1), 0), far = this.project(z + 8, 0);
          if (near && far) drawGalleryBay(c, near, far, this.w);
        } });
      }
    }
    const spacing=state.trackId==='mata'?18:28,first=Math.floor(this.camera.z/spacing);
    for(let i=first;i<first+Math.ceil(1540/spacing);i++)if(Math.abs(i*spacing+12-track.distance)>65)entities.push({z:i*spacing+12,draw:()=>this.scenery(state,track,i*spacing+12,i)});
    if(state.trackId==='mata'){
      const kinds:ForestProp[]=['fern','bromeliad','rocks','log','fern','mushrooms'];
      for(let i=Math.floor(this.camera.z/11);i<Math.floor(this.camera.z/11)+75;i++)for(const side of [-1,1]){
        const z=i*11+5,kind=kinds[((i+(side>0?2:0))%kinds.length+kinds.length)%kinds.length];
        if(FOREST_WILDLIFE.some(a=>a.side===side && Math.abs(a.z-z)<10))continue;
        entities.push({z,draw:()=>{
          const p=this.project(z,side*(forestRoad(z).half+1.8+visualHash(i*59+side)*2.4));if(!p || p.y>p.clip+12 || p.scale<.25)return;
          const h=p.scale*(kind==='log'?1.5:kind==='rocks'?2.1:kind==='fern'?2:1.3),w=h*(kind==='log'?3:1.4);
          c.save();c.beginPath();c.rect(0,0,this.w,p.clip);c.clip();c.drawImage(forestPropSprite(kind,raceCondition(state.condition),i),p.x-w/2,p.y-h,w,h);c.restore();
        }});
      }
      for(const animal of FOREST_WILDLIFE){
        if(animal.z<this.camera.z || animal.z>this.camera.z+800)continue;
        entities.push({z:animal.z,draw:()=>{
          const p=this.project(animal.z,animal.x);if(!p || p.y>p.clip+8 || p.scale<.3)return;
          const h=p.scale*(animal.kind==='toucan'?4.4:animal.kind==='deer'?3.8:3.2),w=h*224/176;
          c.save();c.beginPath();c.rect(0,0,this.w,p.clip);c.clip();c.translate(p.x,p.y);c.scale(-animal.side,1);
          c.drawImage(forestAnimalSprite(animal.kind,raceCondition(state.condition),this.reducedMotion?0:Math.floor(state.time*.8+animal.z)%2),-w/2,-h,w,h);c.restore();
        }});
      }
      for(let i=Math.floor(this.camera.z/24)+1;i<Math.floor(this.camera.z/24)+60;i++){
        const z=i*24,cover=forestCover(z);if(cover<.05)continue;
        entities.push({z,draw:()=>{
          const p=this.project(z,0);if(!p || p.y>p.clip+25)return;
          const height=p.scale*8,width=p.scale*(forestRoad(z).half*2+15);
          c.save();c.beginPath();c.rect(0,0,this.w,p.clip);c.clip();c.globalAlpha=cover;
          c.drawImage(forestCanopySprite(raceCondition(state.condition),i),p.x-width/2,p.y-p.scale*11-height,width,height);c.restore();
        }});
      }
      for(const sign of [...FOREST_NARROWS.map(s=>({z:s.start-150,kind:'merge' as const})),...FOREST_MUD.map(s=>({z:s.start-130,kind:'mud' as const})),{z:FOREST_HAIRPIN.start-150,kind:'hairpin' as const}])entities.push({z:sign.z,draw:()=>{
        const p=this.project(sign.z,forestRoad(sign.z).half+1.1);if(!p || p.y>p.clip+8)return;
        const h=p.scale*4.2,w=h*.72;c.save();c.beginPath();c.rect(0,0,this.w,p.clip);c.clip();c.drawImage(forestSignSprite(sign.kind),p.x-w/2,p.y-h,w,h);c.restore();
      }});
    }
    if(!menu&&!this.arrest)this.finishArea(state,entities);
    if(state.trackId==='porto')for(const worker of PORT_CREW)entities.push({z:worker.z,draw:()=>{
      const p=this.project(worker.z,worker.x);if(!p || p.y>p.clip+5)return;
      const h=p.scale*(worker.kind==='stop'?3.6:3.1),w=h*100/144;
      c.save();c.beginPath();c.rect(0,0,this.w,p.clip);c.clip();c.fillStyle='#26343570';c.beginPath();c.ellipse(p.x,p.y,w*.3,h*.035,0,0,Math.PI*2);c.fill();
      c.drawImage(portWorker(worker.kind,this.reducedMotion?0:Math.floor(state.time*3)%4,worker.side),p.x-w/2,p.y-h,w,h);c.restore();
    }});
    const scenic=menu?null:scenicAppearance(state);
    for (const t of state.traffic) if (t.z > this.camera.z && t.z < player.z + 1900) entities.push({ z: t.z, draw: () => {
      const p = this.project(t.z, t.x); if (!p || p.y > p.clip + 35) return;
      c.save(); c.beginPath(); c.rect(0, 0, this.w, p.clip); c.clip();
      const shape=trafficShape(state.trackId,t.kind),width=p.scale*shape.width,height=p.scale*shape.height;
      c.fillStyle = '#233a4055'; c.beginPath(); c.ellipse(p.x, p.y, width * .5, height * .1, 0, 0, Math.PI * 2); c.fill();
      c.drawImage(t.kind==='tractor'?tractorSprite(t.color,trafficDirection(t)<0,Math.floor(t.z*.8)%2):t.kind==='truck'?truckSprite(t.color,trafficDirection(t)<0,scenic?.kind==='truckPassenger'&&scenic.trafficId===t.id,Math.floor(state.time*4)%2):carSprite(t.color, trafficDirection(t)<0, t.kind === 'van'), p.x - width / 2, p.y - height, width, height); c.restore();
    } });
    for (const o of state.obstacles) if (o.z > this.camera.z && o.z < player.z + 1700) entities.push({ z: o.z, draw: () => {
      const p = this.project(o.z, o.x); if (!p || p.y > p.clip + 4) return;
      c.save();c.beginPath();c.rect(0,0,this.w,p.clip);c.clip();
      if(drawTrackHazard(c,o,p.x,p.y,p.scale,state.time,this.reducedMotion)){}
      else if(o.kind==='gravel' || o.kind==='mud'){
        const s=p.scale;c.fillStyle=o.kind==='mud'?'#463d2ed0':'#cbba87';c.beginPath();c.ellipse(p.x,p.y,s*1.1,s*.36,-.12,0,Math.PI*2);c.fill();
        for(let i=0;i<12;i++){c.fillStyle=o.kind==='mud'?'#b3b19b66':i%2?'#8c805e':'#e7ce97';c.fillRect(p.x+(visualHash(i*7)-.5)*s*1.9,p.y+(visualHash(i*13)-.5)*s*.4,s*.12,s*.055);}
      } else if (o.kind === 'oil') {
        c.fillStyle = '#293642'; c.beginPath(); c.ellipse(p.x, p.y, p.scale * 1.1, p.scale * .3, -.1, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#71768b'; c.fillRect(p.x - p.scale * .5, p.y - 1, p.scale * .7, 2);
      } else if(o.kind==='cone'){
        const s=p.scale;this.polygon([p.x-s*.65,p.y,p.x+s*.65,p.y,p.x+s*.5,p.y-s*.2,p.x-s*.5,p.y-s*.2],'#34464b');
        this.polygon([p.x-s*.45,p.y-s*.15,p.x+s*.45,p.y-s*.15,p.x+s*.12,p.y-s*1.35,p.x-s*.12,p.y-s*1.35],'#fa9a50');
        this.polygon([p.x-s*.3,p.y-s*.65,p.x+s*.3,p.y-s*.65,p.x+s*.22,p.y-s*.96,p.x-s*.22,p.y-s*.96],'#f4e8c3');
      } else if(o.kind==='concrete'){
        const s=p.scale,half=obstacleShape(o).width/2;this.polygon([p.x-s*half,p.y,p.x+s*half,p.y,p.x+s*(half-.25),p.y-s*1.6,p.x-s*(half-.25),p.y-s*1.6],'#9ba7a0');
        c.fillStyle='#d9b566';c.fillRect(p.x-s*(half-.3),p.y-s*1.35,s*(half*2-.6),s*.5);
        for(let n=-half+.4;n<half-.5;n+=.45)this.polygon([p.x+s*n,p.y-s*.85,p.x+s*(n+.2),p.y-s*.85,p.x+s*(n+.42),p.y-s*1.35,p.x+s*(n+.22),p.y-s*1.35],'#384951');
      } else {
        c.fillStyle = '#e1bf8c'; c.fillRect(p.x - p.scale, p.y - p.scale * 1.2, p.scale * 2, p.scale * .8);
        c.fillStyle = '#d77956'; for (let n = -1; n < 1; n += .5) c.fillRect(p.x + p.scale * n, p.y - p.scale * 1.2, p.scale * .23, p.scale * .8);
        c.fillStyle = '#443f41'; c.fillRect(p.x - p.scale * .8, p.y - p.scale * .4, p.scale * .13, p.scale * .4); c.fillRect(p.x + p.scale * .7, p.y - p.scale * .4, p.scale * .13, p.scale * .4);
      }
      c.restore();
    } });
    if(scenic?.kind==='monkey')entities.push({z:scenic.z,draw:()=>{
      const p=this.project(scenic.z,11.5);if(!p || p.y>p.clip+8)return;
      const height=p.scale*4,width=height*160/120;
      c.save();c.beginPath();c.rect(0,0,this.w,p.clip);c.clip();
      c.globalAlpha=clamp(scenic.age*2,0,1)*clamp((scenic.duration-scenic.age)*2,0,1);
      c.drawImage(monkeySprite(raceCondition(state.condition),this.reducedMotion?0:Math.floor(scenic.age*3)%3),p.x-width/2,p.y-height-p.scale*3,width,height);c.restore();
    }});
    if(scenic?.kind==='mermaid')entities.push({z:scenic.z,draw:()=>{
      const p=this.project(scenic.z,-25);if(!p || p.y>p.clip+8)return;
      const size=p.scale*6.2,condition=raceCondition(state.condition);
      c.save();c.beginPath();c.rect(0,0,this.w,p.clip);c.clip();
      c.globalAlpha=clamp(scenic.age*2,0,1)*clamp((scenic.duration-scenic.age)*2,0,1);
      const bob=this.reducedMotion?0:Math.sin(scenic.age*2.4)*size*.015;
      if(condition==='night'){const g=c.createRadialGradient(p.x,p.y-size*.4,0,p.x,p.y-size*.4,size*.8);g.addColorStop(0,'#83f3e743');g.addColorStop(1,'#83f3e700');c.fillStyle=g;c.fillRect(p.x-size,p.y-size*1.3,size*2,size*2);}
      c.drawImage(mermaidSprite(condition,this.reducedMotion?0:Math.floor(scenic.age*2)%3),p.x-size*96/88/2,p.y-size+bob,size*96/88,size);c.restore();
    }});
    if(scenic?.kind==='saci' || scenic?.kind==='boitata')entities.push({z:scenic.z,draw:()=>{
      const p=this.project(scenic.z,7.8);if(!p || p.y>p.clip+8)return;
      const height=p.scale*(scenic.kind==='saci'?3.5:3.1),width=height*144/112;
      c.save();c.beginPath();c.rect(0,0,this.w,p.clip);c.clip();c.globalAlpha=clamp(scenic.age*2,0,1)*clamp((scenic.duration-scenic.age)*2,0,1);
      if(scenic.kind==='boitata'){const glow=c.createRadialGradient(p.x,p.y-height*.35,0,p.x,p.y-height*.35,width);glow.addColorStop(0,'#faab483b');glow.addColorStop(1,'#faab4800');c.fillStyle=glow;c.fillRect(p.x-width,p.y-height-width,width*2,width*2);}
      c.drawImage(folkloreSprite(scenic.kind==='saci'?'saci':'boitata',this.reducedMotion?0:Math.floor(scenic.age*4)%3),p.x-width/2,p.y-height,width,height);c.restore();
    }});
    const target = nearestTarget(state, player, player.weapon ? 'weapon' : 'punch');
    for (const r of state.riders) if (r.z > this.camera.z && r.z < player.z + 1900) entities.push({ z: r.z, draw: () => this.rider(r, state, target?.id) });
    for(const r of state.riders)if(r.stolenPoliceBike){const b=r.stolenPoliceBike.originalBike;entities.push({z:b.bikeZ,draw:()=>this.fallenBike(r,state,b)});}
    for(const r of state.riders)if(r.recovery&&!r.recovery.bikeTaken)entities.push({z:r.recovery.bikeZ,draw:()=>this.fallenBike(r,state)});
    const arrest=this.arrest;
    if(arrest){
      const officer=state.riders.find(r=>r.id===arrest.police.id)!;
      if(arrest.police.phase!=='arriving')entities.push({z:arrest.police.z,draw:()=>this.arrestFigure(officer,arrest.police.x,arrest.police.z,true)});
      if(!arrest.wasFallen)entities.push({z:arrest.bike.z,draw:()=>{
        const p=this.project(arrest.bike.z,arrest.bike.x);if(!p || p.y>p.clip+25)return;
        const h=Math.min(p.scale*3.55,this.h*.36),w=h*88/128;
        c.drawImage(bikeSprite(player.color,'parked',1,false,0,getBike(player.bikeId).style),p.x-w/2,p.y-h,w,h);
      }});
    }
    const officerPose=this.finishPolice;
    if(officerPose && officerPose.phase!=='arriving')entities.push({z:officerPose.z,draw:()=>{
      const p=this.project(officerPose.z,officerPose.x);if(!p || p.y>p.clip+4)return;
      const h=Math.min(p.scale*3,this.h*.31),w=h*60/84;
      c.save();c.beginPath();c.rect(0,0,this.w,p.clip);c.clip();c.fillStyle='#15293680';c.beginPath();c.ellipse(p.x,p.y,w*.22,h*.055,0,0,Math.PI*2);c.fill();
      c.drawImage(finishOfficer(officerPose.phase==='striking',this.reducedMotion?0:officerPose.frame,officerPose.side),p.x-w/2,p.y-h,w,h);c.restore();
    }});
    entities.sort((a, b) => b.z - a.z).forEach(e => e.draw());
    this.atmosphere(state);
    // Subtle raster texture, with a soft lower edge for the instruments.
    c.fillStyle = '#17243305'; for (let y = 0; y < this.h; y += 5) c.fillRect(0, y, this.w, 1);
    const vignette = c.createLinearGradient(0, this.h * .72, 0, this.h);
    vignette.addColorStop(0, '#101f2500'); vignette.addColorStop(1, menu ? '#111d2460' : '#111d24b0'); c.fillStyle = vignette; c.fillRect(0, this.h * .72, this.w, this.h * .28);
    c.restore();
  }
}
