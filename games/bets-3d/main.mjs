import { BetsMatch, BASES } from './model.mjs';
import { createStreet } from './scene.mjs';
import { cameraMovement } from './camera.mjs';
const $ = id => document.getElementById(id);
const match = new BetsMatch();const keys={};let street, manualClock=false, audio=null, sound=false, lastEvent=-1, lastMode='', uiTime=0,cameraMode='overview';
try { street=createStreet($('stage')); } catch(e) { $('error').classList.remove('hidden');$('menu').classList.add('hidden');console.error(e); }
function show(id,yes){$(id).classList.toggle('hidden',!yes);}
function tone(freq,duration=.1) {
  if(!sound)return;
  try {audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.connect(g);g.connect(audio.destination);o.frequency.value=freq;o.type='triangle';g.gain.setValueAtTime(.035,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.start();o.stop(audio.currentTime+duration);}catch{}
}
function act(type){match.action(type);street?.render(match);drawUI();}
function setCamera(mode){cameraMode=mode;clearKeys();street?.setCameraMode(mode);street?.render(match);drawUI();}
function toggleCamera(){setCamera(cameraMode==='overview'?'first-person':'overview');}
function update(dt){const view=street?.getViewState();const input=view?.effective==='first-person'?cameraMovement(keys,view.forward):keys;match.update(dt,input);street?.updateCamera(match);}
function start(){match.reset(+$('target').value);match.start();manualClock=false;clearKeys();tone(440);street?.render(match);drawUI();}
function clearKeys(){for(const key in keys)keys[key]=false;}
function drawUI(){
  const playing=match.mode!=='menu';show('menu',!playing);show('hud',playing);show('play-controls',playing&&match.mode!=='over');show('toast',playing);show('pause-panel',match.mode==='paused');show('end-panel',match.mode==='over');show('scene-note',!playing);
  $('pause').disabled=!playing||match.mode==='over';$('pause').textContent=match.mode==='paused'?'▶ Retomar':'Ⅱ Pausa';
  $('score0').textContent=String(match.score[0]).padStart(2,'0');$('score1').textContent=String(match.score[1]).padStart(2,'0');$('goal').textContent=match.target;
  const bat=match.battingTeam===0,p=match.controlled,b=match.ball;
  const view=street?.getViewState(),fp=view?.effective==='first-person';
  $('camera').innerHTML=`Câmera: ${cameraMode==='overview'?'Geral':'1ª pessoa'} <kbd>C</kbd>`;$('camera').setAttribute('aria-pressed',String(cameraMode==='first-person'));$('camera-select').value=cameraMode;
  show('ball-guide',playing&&fp&&b.holder!==match.active&&b.kind!=='dead');
  if(view){$('ball-guide').querySelector('i').style.transform=`rotate(${view.ballBearing*180/Math.PI}deg)`;$('ball-guide').querySelector('span').textContent=`Bola · ${Math.round(view.ballDistance||0)} m${view.ballOnScreen?'':' · fora da visão'}`;}
  $('sol-role').textContent=bat?'TACOS':'BOLA';$('rua-role').textContent=bat?'BOLA':'TACOS';$('role-label').textContent=bat?'VOCÊ NOS TACOS':'VOCÊ NA BOLA';
  $('fouls').innerHTML=`PARA TRÁS <b>${match.fouls} / 3</b>`;
  const safeCount=+match.safe(0)+ +match.safe(1);$('protection').textContent=safeCount===2?'● DUAS LATAS PROTEGIDAS':safeCount===1?'◉ UMA LATA EXPOSTA':'⚠ DUAS LATAS EXPOSTAS';$('protection').style.color=safeCount===2?'#28756a':'#b94830';
  $('toast').textContent=match.message;$('player-name').textContent=['BIA','DAVI','LÉO','NINA'][match.active]+ ' · VOCÊ';$('player-role').textContent=bat?'TACO':'BOLA';
  $('primary').querySelector('span').textContent=bat?'Rebater':b.holder!==null?'Arremessar':'Buscar bola';
  $('run').disabled=!bat||!!match.run||match.lastHit!=='forward';$('return').disabled=!bat||!match.run||match.run.scored;$('lift').disabled=!bat||!!match.run||match.phase==='turnover';$('switch').disabled=match.phase==='turnover';
  $('lift').querySelector('span').textContent=p.lifted?'Proteger lata':'Levantar taco';
  $('primary').disabled=match.phase==='turnover';$('movement').querySelector('small').textContent=fp?'WASD · EM RELAÇÃO À VISÃO':'WASD / SETAS';show('movement',playing&&!bat&&match.mode==='playing');show('timing',bat);
  const ahead=(b.x-BASES[match.receive])*(match.receive?-1:1);const pitchProgress=Math.max(0,Math.min(1,1-ahead/13));
  $('timing-ball').style.left=`${b.kind==='pitch'?pitchProgress*95:0}%`;
  $('timing-label').textContent=b.kind==='pitch'?(ahead<2.65&&ahead>.25?'AGORA! ESPAÇO':'LÁ VEM A BOLA'):match.run?'CRUZE OS TACOS':'ESPERE O ARREMESSO';
  $('context-hint').textContent=match.phase==='turnover'?'Troca de lados em instantes…':!bat?(b.holder!==null?'Bola na mão: Espaço arremessa na lata exposta.':(fp?'W/S avança ou recua; A/D vai para os lados. Olhar acompanha a bola.':'WASD / setas para buscar. Seu parceiro ajuda e você assume quem pegar.')):match.run?(match.run.scored?'Ponto marcado! Termine a corrida para proteger a lata.':'Correndo! X volta antes de cruzar; depois siga até o círculo.'):match.lastHit==='forward'?'R chama sua dupla para correr. A Rua pode derrubar a lata!':p.lifted?'Sua lata está exposta. Q coloca o taco de volta no círculo.':'Espaço na faixa amarela. A/D ou ←/→ ajustam a direção da rebatida.';
  if(match.mode==='over'){$('end-title').textContent=match.winner===0?'A rua é nossa!':'Deu Rua!';$('end-score').textContent=`Sol ${match.score[0]} × ${match.score[1]} Rua · até ${match.target} pontos. ${match.winner===0?'Os tacos se encontraram e a dupla brilhou.':'Bora buscar a revanche?'}`;}
  if(match.eventId!==lastEvent){if(lastEvent>=0)tone(match.message.includes('+1')?660:match.phase==='turnover'?170:300,.09);lastEvent=match.eventId;}
  if(match.mode!==lastMode){if(match.mode==='paused')$('resume').focus();if(match.mode==='over')$('restart').focus();lastMode=match.mode;}
}
$('start').onclick=start;$('restart').onclick=start;$('restart-paused').onclick=start;
$('pause').onclick=()=>act('pause');$('resume').onclick=()=>act('pause');
for(const [id,type] of [['primary','primary'],['run','run'],['return','return'],['lift','lift'],['switch','switch']])$(id).onclick=()=>act(type);
$('sound').onclick=()=>{sound=!sound;$('sound').textContent=sound?'Som: on':'Som: off';$('sound').setAttribute('aria-label',sound?'Desativar som':'Ativar som');tone(440);};
async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{match.say('Tela cheia indisponível neste navegador.');}drawUI();}
$('fullscreen').onclick=fullscreen;
$('camera').onclick=toggleCamera;$('camera-select').onchange=e=>setCamera(e.target.value);
const moveKeys={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right'};
addEventListener('keydown',e=>{
  if(['SELECT','INPUT'].includes(e.target.tagName))return;
  if(e.code==='Tab'&&match.mode==='playing'){e.preventDefault();if(!e.repeat)act('switch');return;}
  if(moveKeys[e.code]&&match.mode==='playing'){e.preventDefault();keys[moveKeys[e.code]]=true;return;}
  const actions={Space:'primary',KeyR:'run',KeyX:'return',KeyQ:'lift',KeyP:'pause',Escape:'pause'};
  if(e.code==='KeyC'&&!e.repeat){e.preventDefault();toggleCamera();return;}
  if(e.code==='KeyF'&&!e.repeat){e.preventDefault();fullscreen();return;}
  if(e.code==='Enter'&&match.mode==='menu'&&e.target.tagName!=='BUTTON'){start();return;}
  if(actions[e.code]&&match.mode!=='menu'){if(e.code==='Space'&&match.mode!=='playing')return;e.preventDefault();if(!e.repeat)act(actions[e.code]);}
});
addEventListener('keyup',e=>{if(moveKeys[e.code])keys[moveKeys[e.code]]=false;});
addEventListener('blur',()=>{clearKeys();if(match.mode==='playing')act('pause');});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearKeys();if(match.mode==='playing')act('pause');}});
for(const button of document.querySelectorAll('[data-move]')){
  const key=button.dataset.move;button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);keys[key]=true;};
  button.onpointerup=button.onpointercancel=()=>keys[key]=false;
}
window.render_game_to_text=()=>{const camera=street?.getViewState()??null;return JSON.stringify({...match.snapshot(),inputFrame:camera?.effective==='first-person'?'fielders: camera-relative; batters: left/right aim':'world x/z',camera});};
function step(ms){const count=Math.max(1,Math.ceil(Math.min(ms,60000)/(1000/60)));for(let i=0;i<count;i++)update(ms/1000/count);street?.render(match);drawUI();}
window.advanceTime=ms=>{manualClock=true;step(Math.max(0,Math.min(+ms||0,60000)));};
let previous=performance.now(),accumulator=0;
function frame(now){const elapsed=Math.min(.1,(now-previous)/1000);previous=now;if(!manualClock){accumulator+=elapsed;while(accumulator>=1/60){update(1/60);accumulator-=1/60;}street?.render(match);}uiTime+=elapsed;if(uiTime>.06){drawUI();uiTime=0;}requestAnimationFrame(frame);}
drawUI();requestAnimationFrame(frame);
