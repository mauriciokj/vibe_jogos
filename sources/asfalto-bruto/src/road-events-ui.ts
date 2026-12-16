import { drawGoose } from './game/goose-art';
import { START } from './game/road-events';
import { CROSSINGS, saltWater } from './game/salinas';
import { flamingos } from './game/salinas-art';
import { GOLD_SECONDS } from './game/salt-trial';
import type { RaceState } from './game/types';
import type { Renderer } from './game/renderer';
import type { GameAudio } from './game/audio';

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
export function roadHint(s:RaceState) {
  const p=s.riders[0], g=s.goose, salt=s.salt;
  if(s.mode!=='racing' || p.recovery)return '';
  if(g){
    if(g.phase==='calling' && p.z>=START)
      return g.calls ? 'ECO '+g.calls+'/3 · BUZINE DE NOVO' : 'GALERIA · BUZINE 3×  [B]';
    if(g.phase==='chase')return 'QUÁÁÁ! · FUJA POR '+Math.ceil(g.finish-p.z)+' M';
    if(g.endedAt!==undefined && s.time-g.endedAt<3)
      return g.phase==='escaped'?'DESPISTOU O GANSO!':'CAPACETE NOVO PRO GANSO!';
  }
  if(salt){
    const crossing=CROSSINGS[salt.clean.length];
    if(crossing && p.z>=crossing.start-220){
      const side=crossing.wet===1?'←':'→';
      return (saltWater(p.z,p.x)?'ÁGUA · ':'')+side+' FAIXA SECA · '+(salt.clean.length+1)+'/3';
    }
    if(salt.flockAt!==undefined && s.time-salt.flockAt<6)return 'TRÊS SECAS! OLHE O CÉU';
    if(s.time-(salt.splits.at(-1) ?? -10)<2.8)
      return (salt.clean.at(-1)?'TRAVESSIA SECA':'MOLHOU!')+' · '+salt.clean.filter(Boolean).length+'/3';
    if(s.time<5)return '3 TRAVESSIAS · OURO EM 1:05';
  }
  return '';
}

export function roadSummary(s:RaceState){
  if(s.salt && s.result?.reason==='finish')
    return (s.result.time<=GOLD_SECONDS?'Ouro nas Salinas · ':'')+s.salt.clean.filter(Boolean).length+'/3 travessias secas';
  if(s.goose?.phase==='escaped')return 'Você despistou o ganso!';
  if(s.goose?.phase==='caught')return 'O ganso devolveu o capacete.';
  return '';
}

export function drawRoadEvents(renderer:Renderer,s:RaceState){
  const g=s.goose;
  if(g && g.calls && (g.endedAt===undefined || s.time-g.endedAt<2.1))
    drawGoose(renderer,{...g,race:s,rider:s.riders[0]},s.time,false);
  if(s.salt?.flockAt!==undefined)
    flamingos(renderer.canvas.getContext('2d')!,s.time-s.salt.flockAt,reduced.matches);
}

export function soundRoadEvents(audio:GameAudio,s:RaceState) {
  const g=s.goose;
  if(g?.callTime===s.time){
    if(g.calls===3){
      audio.tone(595,.24,.17,'sawtooth',.16,235);
      audio.tone(710,.27,.14,'sawtooth',.4,267);
    }else{
      audio.tone(365,.16,.1,'triangle',.22,340);
      audio.tone(365,.16,.05,'triangle',.4,335);
    }
  }
  if(g?.endedAt===s.time)audio.tone(g.phase==='escaped'?800:270,.3,.15,'triangle');
  if(s.salt?.splits.at(-1)===s.time)audio.tone(s.salt.clean.at(-1)?780:220,.25,.15,'sine');
}
