const {roster,basics,Fight,tower,HP,BAR,STEP}=Briga
const $=id=>document.getElementById(id)
const dialog=$('dialog')
const load=(key,fallback)=>{
  try{return JSON.parse(localStorage.getItem('briga.'+key))??fallback}catch{return fallback}
}
const save=(key,value)=>{
  try{localStorage.setItem('briga.'+key,JSON.stringify(value))}catch{}
}
const wins=roster.map(()=>0),uses=roster.map(()=>0)
let player=0,rival=2,mode=Online.code||new URLSearchParams(location.search).get('online')==='1'?'online':'quick',fight=null,ladder=[],level=0,modal='',muted=load('muted',false)
let seconds=0,spin=0,drag=null,fade=0,comboTime=0,roundNo=0
const keyMap={ArrowLeft:'L',ArrowRight:'R',ArrowUp:'U',ArrowDown:'D',KeyQ:'Q',KeyW:'W',KeyA:'A',KeyS:'S',Space:'G',KeyL:'G',ShiftLeft:'G'}
const pressed=new Map()
const active=k=>Array.from(pressed.values()).includes(k)
const portrait=id=>roster[id].design?Creator.portrait(roster[id]):'<span class="portrait" style="--x:'+(id%3)*50+'%;--y:'+Math.floor(id/3)*100+'%"></span>'
const icon=name=>'<svg><use href="#'+name+'"/></svg>'
const btn=(id,label,cls='ghost')=>'<button class="'+cls+'" id="'+id+'">'+label+'</button>'
let practice=null,duel=null
const localSide=()=>mode==='online'?Online.side:0
const choices={online:load('arena.online',null),quick:load('arena.quick',null),training:load('arena.training',null)}
function previewEnemy(){
  return mode==='tower'?tower(player,wins)[0]:rival
}
function venue(){
  return duel?.venue??Venues.resolve(mode,player,previewEnemy(),choices[mode])
}
function venueImage(v){
  if(v.art){
    v.thumbnail??=Arena.preload(v.id).image.toDataURL('image/jpeg',.72)
    return 'url('+v.thumbnail+')'
  }
  return 'url(assets/'+v.id+'.webp)'
}
function selectArena(id){
  if(mode==='tower')return
  choices[mode]=id
  save('arena.'+mode,id)
  preview()
  fx.tone(360,631,.1)
}
function cycleArena(dir){
  const list=Venues.all
  selectArena(list[(list.indexOf(venue())+dir+list.length)%list.length].id)
}
function preview(){
  const v=venue(),towerMode=mode==='tower',host=roster[Venues.homes.indexOf(v)]
  $('arenaPrev').hidden=$('arenaNext').hidden=towerMode
  $('arenaImage').style.backgroundImage=venueImage(v)
  $('arenaName').textContent=v.name
  $('arenaLabel').textContent=(towerMode?'1ª arena':'Arena')+(host?' · '+host.name:'')
  $('series').textContent=mode==='training'?'Treino livre':'Melhor de 3'
  $('arenaPick').title=towerMode?'Ver os cenários da torre':'Escolher arena'
  $('stage').setAttribute('aria-label','Briga de Rua, arena '+v.name)
}
$('arenaPrev').onclick=()=>cycleArena(-1)
$('arenaNext').onclick=()=>cycleArena(1)
$('arenaPick').onclick=()=>show(mode==='tower'?'tower':'venues')
const types={doubleKick:'Dois chutes giratórios',spiral:'Avança em giro por 5 s',bandal:'Seis chutes alternados',arrow:'Flecha · defesa em pé',grapple:'Agarrão · defesa baixa',spirits:'5 acertos · ignora defesa',lightning:'Raio na posição marcada',bola:'Derruba · defesa baixa',lasso:'Imobiliza por 5 s',bull:'Chifrada',molotov:'Fogo no chão',rush:'Investida',wave:'Onda baixa',nova:'Explosão próxima',orb:'Energia',shot:'Disparo',barrage:'5 impactos',rocket:'Explosão',
  quake:'Área ampla · defesa baixa',spin:'Giro',cyclone:'Giro aéreo',round:'Chute giratório',sweep:'Ataque baixo'}
const keys=c=>'<span>'+Controller.format(c).split(' ').map(k=>'<kbd>'+k+'</kbd>').join('')+'</span>'
const displayedCommand=m=>Briga.commandFor(m,fight?.players[localSide()].face)
const moveList=()=>[...basics,...roster[player].moves].map((m,i)=>{
  const detail=m.kind==='backThrow'?'De perto · joga para trás':m.index<0?(m.crouch?'Segure ↓':m.height==='high'?'Em pé':'Passa pela defesa alta'):(m.kind==='wave'&&player===4?'Chute vertical · onda baixa':m.detail||types[m.kind])+' · '+(m.cost?m.cost+' barra'+(m.cost===2?'s':''):'livre')
  const name=(practice?.done.has(m)?'✓ ':'')+m.name
  const row='<div>'+name+'<small>'+detail+'</small></div>'+keys(displayedCommand(m))
  return practice?'<button class="move" data-drill="'+i+'">'+row+'</button>':'<div class="move">'+row+'</div>'
}).join('')

function drawRoster(){
  const mine=Creator.mine()
  $('roster').classList.toggle('withMine',!!mine)
  $('roster').innerHTML=roster.filter(f=>!f.design||mine===f.id).map(f=>'<button class="card'+(f.design?' mine':'')+'" id="fighter'+f.id+'" aria-label="'+f.name+'">'+portrait(f.id)+'<b>'+f.name+'</b></button>').join('')
  for(const f of roster)if($('fighter'+f.id))$('fighter'+f.id).onclick=()=>choose(f.id)
}
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{mode=b.dataset.mode;choose(player)}
function cycleFighter(k){
  const ids=Array.from($('roster').querySelectorAll('.card'),b=>Number(b.id.slice(7)))
  const change={L:-1,R:1,U:-3,D:3}[k]
  choose(ids[(ids.indexOf(player)+ids.length+change)%ids.length])
}
function choose(id,quiet=false){
  if(id===rival)rival=player
  player=id
  spin=0
  const f=roster[id]
  $('alias').textContent=f.name
  $('alias').style.zoom=Math.min(1,7.5/f.name.length)
  Creator.numbers(id)
  $('city').textContent=f.city
  $('style').textContent=f.style
  for(const item of roster)$('fighter'+item.id)?.setAttribute('aria-pressed',item.id===id)
  for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',b.dataset.mode===mode)
  $('opponent').innerHTML=mode==='tower'?icon('tower')+'<div><small>'+(roster.length-1)+' oponentes</small>Ver torre</div>':
    portrait(rival)+'<div><small>Adversário</small>'+roster[rival].name+' ›</div>'
  if(mode==='online'){
    $('opponent').innerHTML=icon('duelIcon')+'<div><small>'+ (Online.code?'Convite · '+Online.code:'Com amigos')+'</small>'+(Online.code?'Trocar sala':'Sala privada')+' ›</div>'
  }
  $('start').firstElementChild.textContent=mode==='online'?(Online.code?'Entrar':'Buscar rival'):mode==='training'?'Treinar':'Lutar'
  preview()
  if(!quiet)fx.tone(260+id*70,530+id*70,.095)
}
function closeDialog(keepConnection=false){
  if(modal==='network'&&keepConnection!==true)Online.stop()
  last=performance.now()
  dialog.close()
  modal=''
  pressed.clear()
}
function show(view){
  modal=view
  release()
  const close=btn('close',icon('closeIcon'),'icon')
  const resume=btn('resume',fight?'Continuar':'Entendi','primary')
  const title=text=>'<h2>'+text+'</h2>'
  let html=close
  if(view==='venues'){
    html+=title('Escolha a arena')+'<div class="venues">'+Venues.all.map((v,i)=>
      '<button data-arena="'+v.id+'" style="background-image:'+venueImage(v)+'" aria-pressed="'+(venue()===v)+'">'+
      '<b>'+v.name+'</b><small>'+(roster[Venues.homes.indexOf(v)]?.name??'Treino')+'</small></button>'
    ).join('')+btn('defaultArena',mode==='quick'?'Usar a arena do meu lutador':'Voltar à Academia')+'</div>'
  }else if(view==='opponent'){
    html+=title('Escolha o rival')+roster.filter(f=>f.id!==player).map(f=>'<button class="rival '+(f.id===rival?'active':'')+'" data-rival="'+f.id+'">'+portrait(f.id)+'<div>'+f.name+'<small>'+f.style+'</small></div>'+icon('next')+'</button>').join('')
  }else if(view==='tower'){
    html+=title('Torre de desafios')+'<p>Vença dois rounds na arena de cada rival. A ordem vai de quem venceu menos a quem venceu mais na torre.</p>'
    html+=tower(player,wins).reverse().map((id,i)=>'<div class="rival"><b>'+String(roster.length-1-i).padStart(2,'0')+'</b>'+portrait(id)+'<div>'+roster[id].name+'<small>'+Venues.homes[id].name+'</small></div>'+wins[id]+' vit.</div>').join('')
    html+='<p>'+roster[player].name+' · '+wins[player]+' vitórias na torre</p>'+btn('again','Subir a torre','primary')
  }else if(view==='controls'){
    html+=title('Controle')+Controller.guide()+resume
  }else if(view==='result'){
    const win=duel.winner===0
    const next=mode==='tower'&&win&&level<ladder.length-1
    const champion=mode==='tower'&&win&&!next
    html=title(champion?'Topo da torre!':win?'Vitória!':'Derrota')
    html+='<p>'+roster[player].name+' <strong>'+duel.score.join(' × ')+'</strong> '+roster[fight.players[1].id].name+' · '+venue().name+(mode==='tower'?' · Etapa '+(level+1)+' de '+ladder.length:'')+'</p>'
    const p=fight.players[0]
    html+='<div class="stats"><div><small>Acertos</small><b>'+duel.hits+'</b></div><div><small>Vida</small><b>'+Math.round(p.hp/HP*100)+'%</b></div><div><small>Vitórias na torre</small><b>'+wins[player]+'</b></div></div>'
    if(next)html+='<p>Próximo rival · <strong>'+roster[ladder[level+1]].name+'</strong> · '+Venues.homes[ladder[level+1]].name+'</p>'
    if(champion)html+='<p>Você venceu os '+ladder.length+' rivais com '+roster[player].name+'.</p>'
    html+=btn(next?'advance':champion?'again':'retry',next?'Próxima luta':champion?'Nova torre':'Revanche','primary')+btn('exit','Escolher lutador')
  }else{
    html+=title(view==='pause'?(mode==='online'?'Luta em andamento':'Pausa'):view==='help'?'Como jogar':'Golpes')
    const pad=Controller.labels()
    if(Controller.disconnected())html+='<p><strong>Controle desconectado.</strong> Reconecte ou continue com o teclado.</p>'
    if(pad){
      html+='<p><strong>Direcional ou analógico esquerdo</strong> · ↑ pular · ↓ abaixar<br>'+
        '<strong>'+pad.Q+' / '+pad.W+'</strong> soco e chute altos · <strong>'+pad.A+' / '+pad.S+'</strong> soco e chute baixos</p>'
    }else if(view!=='moves')html+='<p><strong>← →</strong> mover · <strong>↑</strong> pular · <strong>↓</strong> abaixar · <strong>Espaço</strong> defender<br><strong>Q / W</strong> soco e chute altos · <strong>A / S</strong> soco e chute baixos</p><p>Segure ↓ para atacar agachado. L e Shift esquerdo também defendem. No celular, use os botões de direção e Defesa.</p>'
    html+='<p>Nos especiais, <strong>frente</strong> aponta para o rival e <strong>trás</strong> aponta para longe dele. As setas mudam quando você vira.</p>'
    html+='<p><strong>Trás + '+(pad?.A||'A')+' · Agarrão</strong> De perto, segure a direção oposta ao rival e aperte soco baixo. Para escapar, abaixe ou pule antes do contato.</p>'
    const guard=pad?Controller.status().guard:'Espaço'
    html+='<p><strong>'+guard+'</strong> para defesa alta · <strong>↓ + defesa</strong> para defesa baixa. Use a defesa baixa contra Boleadeira, Rasteira, Huka-Huka e Impacto Sísmico. Chamado da Mata ignora a guarda.</p>'
    if(!practice&&view!=='moves')html+='<p><strong>Melhor de 3.</strong> Vença dois rounds. Empates repetem o round. Na torre, cada rival luta em casa.</p>'
    if(practice&&pad)html+='<p><strong>'+pad.ls+'</strong> troca o alvo · <strong>'+pad.rs+'</strong> enche as barras. Analógico direito para os lados troca o golpe e para baixo repõe a posição.</p>'
    else if(practice)html+='<p>Escolha um golpe para praticar. Alterne a defesa do alvo com T, recarregue as barras com B e volte ao centro com R.</p>'
    const leaveLabel=Creator.guestTrial()?'Voltar à comunidade':Creator.testing()?'Voltar à prévia':'Escolher lutador'
    if(fight&&mode==='online')html+='<p><strong>A partida continua enquanto o menu está aberto.</strong> Sair encerra a sala para os dois jogadores.</p>'
    if(view==='pause')html+=resume+(mode==='online'?'':btn('retry',practice?'Reiniciar treino':'Reiniciar luta'))+btn('exit',mode==='online'?'Sair da sala':leaveLabel)
    html+='<h3>'+roster[player].name+'</h3><div class="movelist">'+moveList()+'</div>'
    html+='<p><strong>4 acertos limpos = 1 barra.</strong> Guarde 8 para o golpe máximo. O medidor não sobe com golpes bloqueados ou que já gastam barra.</p>'
    if(view!=='pause'){
      html+=resume
      if(fight)html+=btn('exit',mode==='online'?'Sair da sala':leaveLabel)
      else html+=btn('openTraining','Treinar golpes')
    }
  }
  dialog.innerHTML=html
  dialog.setAttribute('aria-label',dialog.querySelector('h2').textContent)
  dialog.showModal()
  dialog.scrollTop=0
  if($('close')){
    $('close').setAttribute('aria-label','Fechar')
    $('close').onclick=closeDialog
  }
  if($('defaultArena'))$('defaultArena').onclick=()=>{closeDialog();selectArena(null)}
  for(const b of dialog.querySelectorAll('[data-arena]'))b.onclick=()=>{closeDialog();selectArena(b.dataset.arena)}
  for(const b of dialog.querySelectorAll('[data-rival]'))b.onclick=()=>{rival=Number(b.dataset.rival);closeDialog();choose(player)}
  for(const row of dialog.querySelectorAll('[data-drill]'))row.onclick=()=>{
    practice.select(Number(row.dataset.drill));closeDialog()
  }
  if($('openTraining'))$('openTraining').onclick=()=>{mode='training';begin()}
  if($('resume'))$('resume').onclick=closeDialog
  if($('exit'))$('exit').onclick=exit
  if($('again'))$('again').onclick=begin
  if($('retry'))$('retry').onclick=bout
  if($('advance'))$('advance').onclick=()=>{level++;bout()}
  fx.tone(300,449,.09)
}
dialog.oncancel=e=>{e.preventDefault();if(modal==='result')exit();else closeDialog()}
dialog.onclick=e=>{
  if(e.target!==dialog||modal==='result')return
  const b=dialog.getBoundingClientRect()
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeDialog()
}
async function begin(){
  if(mode==='online')return Online.begin()
  if(mode==='tower'&&!fight){
    await Creator.beforeTower()
    if(mode!=='tower'||fight||$('workshop').open||modal&&modal!=='tower')return
  }
  level=0
  ladder=mode==='tower'?tower(player,wins):[rival]
  if(mode==='tower')Creator.enterTower(player)
  bout()
}
function bout(){
  closeDialog()
  duel=new Duel(mode,player,ladder[level],choices[mode])
  if(level+1<ladder.length)Arena.preload(Venues.homes[ladder[level+1]].id)
  startRound()
}
function startRound(onlineFight){
  Arena.effects.reset()
  release()
  fade=comboTime=0
  duel.startRound()
  fight=onlineFight??new Fight(player,ladder[level],mode,level,42+roundNo++*987)
  practice=mode==='training'?new Training(fight):null
  if(practice&&Creator.testing()){
    practice.tool('charge')
    practice.select(basics.length)
    practice.result('Teste dos especiais',Creator.guestTrial()?(Controller.labels()?.view||'G')+' para ver os golpes':'Pausa para voltar à prévia')
  }
  $('practice').hidden=!practice
  $('hud').classList.toggle('training',!!practice)
  $('stage').setAttribute('aria-label','Briga de Rua, arena '+venue().name)
  $('select').hidden=$('tools').hidden=true
  $('hud').hidden=false
  $('pause').innerHTML=icon(onlineFight?'list':'pauseIcon')
  $('pause').setAttribute('aria-label',onlineFight?'Menu da luta (P)':'Pausar (P)')
  $('special').textContent=$('hitText').textContent=''
  $('stage').style.cursor='default'
  for(const [i,p] of fight.players.entries()){
    $('p'+(i+1)).innerHTML=portrait(p.id)+'<div class="meters"><header>'+roster[p.id].name+' <span>'+(onlineFight?(i===localSide()?'Você':'Rival'):i?(practice?'ALVO':'CPU'):'1P')+'</span>'+(practice?'':'<div class="points"><i></i><i></i></div>')+'</header><div class="life"><div></div></div><div class="hits">'+
      '<i></i>'.repeat(BAR*2)+'</div><small class="count"></small><span class="bound" hidden></span></div>'
  }
  $('commands').dataset.face=''
  updateScore()
  $('status').textContent=practice?'':(mode==='tower'?'Torre '+(level+1)+'/'+ladder.length+' · ':'')+venue().name+' · Round '+duel.round
  fx.tone(210,450,.39)
  updateHud()
}
function updateScore(){
  if(practice)return
  duel.score.forEach((n,i)=>{
    const points=$('p'+(i+1)).querySelector('.points')
    points.setAttribute('aria-label',n+' de 2 rounds')
    Array.from(points.children).forEach((dot,j)=>dot.classList.toggle('won',j<n))
  })
}
function exit(){
  if(mode==='online')Online.stop()
  Arena.effects.reset()
  closeDialog();fight=null;duel=null;practice=null;level=0;ladder=[]
  $('stage').style.cursor='grab'
  $('select').hidden=$('tools').hidden=false
  $('hud').hidden=true
  if(!Creator.leaveTrial())choose(player,true)
}
function pause(){
  if(!fight||fight.state==='ko'||fight.state==='result')return
  if(modal)closeDialog();else show('pause')
}
$('opponent').onclick=()=>mode==='online'?Online.privateRoom():show(mode==='tower'?'tower':'opponent')
$('start').onclick=begin
$('moves').onclick=$('sheet').onclick=()=>{if(fight?.state!=='ko')show('moves')}
$('help').onclick=()=>show('help')
$('controller').onclick=()=>show('controls')
$('pause').onclick=pause
$('exercise').onclick=()=>show('moves')
function trainingTool(id){
  if(!practice||modal)return
  if(id==='resetPos'){
    release()
    fade=comboTime=0
  }
  practice.tool(id)
  fx.tone(316,id==='charge'?849:473,.11)
}
for(const id of ['previous','nextMove','target','charge','resetPos'])$(id).onclick=()=>trainingTool(id)

const fx=(()=>{
  let ctx,noise
  function init(){
    if(muted||!window.AudioContext)return
    if(ctx){if(ctx.state==='suspended')ctx.resume();return}
    ctx=new AudioContext()
    noise=ctx.createBuffer(1,ctx.sampleRate*.5,ctx.sampleRate)
    const a=noise.getChannelData(0)
    for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  }
  function tone(start,end,duration,delay=0,gain=.075,rough=false){
    if(muted||!ctx)return
    const at=ctx.currentTime+delay
    const src=rough?ctx.createBufferSource():ctx.createOscillator(),g=ctx.createGain()
    let pitch
    if(rough){
      src.buffer=noise
      const filter=ctx.createBiquadFilter()
      filter.type='bandpass'
      pitch=filter.frequency
      src.connect(filter).connect(g)
    }else{
      src.type='triangle'
      pitch=src.frequency
      src.connect(g)
    }
    pitch.setValueAtTime(start,at)
    pitch.exponentialRampToValueAtTime(end,at+duration)
    g.gain.setValueAtTime(gain,at)
    g.gain.exponentialRampToValueAtTime(.0001,at+duration)
    g.connect(ctx.destination)
    src.start(at);src.stop(at+duration)
  }
  return {init,tone}
})()
function audioIcon(){
  $('audio').innerHTML=icon(muted?'soundOff':'soundOn')
  $('audio').title=(muted?'Ativar':'Desativar')+' som (M)'
  $('audio').setAttribute('aria-label',$('audio').title)
}
function sound(){
  muted=!muted;save('muted',muted);fx.init();audioIcon();fx.tone(400,690,.12)
}
$('audio').onclick=sound
audioIcon()
async function full(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch{$('fullscreen').hidden=true}
}
$('fullscreen').hidden=!document.fullscreenEnabled
$('fullscreen').onclick=full
document.addEventListener('pointerdown',fx.init)
function press(code,k){
  if(modal||!fight||pressed.has(code))return
  pressed.set(code,k)
  // A short diagonal tap can start and end between two simulation steps.
  if(mode==='online')return Online.input(k)
  if(k!=='D'||!active('G'))fight.command(k,active('D'),Number(active('R'))-Number(active('L')))
}
function release(){pressed.clear();drag=null;if(mode==='online')Online.input()}
function unpress(code){if(pressed.delete(code)&&mode==='online')Online.input()}
window.addEventListener('keydown',e=>{
  if($('workshop').open||modal==='network')return
  if(e.code==='Space'&&fight&&!modal)e.preventDefault()
  if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
  Controller.keyboard()
  fx.init()
  const k=e.code
  if(k==='KeyM')sound()
  if(k==='KeyF'&&document.fullscreenEnabled)full()
  if(modal){
    if(k==='KeyP'||k==='KeyG'){if(modal!=='result')closeDialog()}
    if((k==='Space'||k==='Enter')&&modal==='result'&&e.target.id!=='exit'){
      e.preventDefault();dialog.querySelector('.primary').click()
    }
    return
  }
  if(k==='KeyG'&&fight?.state!=='ko')return show('moves')
  if(!fight){
    if(mode!=='tower'&&(k==='BracketLeft'||k==='BracketRight')){
      e.preventDefault();cycleArena(k==='BracketLeft'?-1:1);return
    }
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(k)){
      e.preventDefault()
      cycleFighter(keyMap[k])
    }
    else if(k==='Space'||k==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();begin()}
    return
  }
  if(k==='KeyP'||(k==='Escape'&&!document.fullscreenElement)){e.preventDefault();pause();return}
  if(practice){
    const tool={KeyB:'charge',KeyR:'resetPos',KeyT:'target',BracketLeft:'previous',BracketRight:'nextMove'}[k]
    if(tool){e.preventDefault();trainingTool(tool);return}
  }
  if(keyMap[k]){e.preventDefault();press(k,keyMap[k])}
})
addEventListener('keyup',e=>unpress(e.code))
for(const button of document.querySelectorAll('[data-key]')){
  button.onpointerdown=e=>{
    Controller.keyboard()
    e.preventDefault();button.setPointerCapture(e.pointerId);press(e.pointerId,button.dataset.key)
  }
  button.onlostpointercapture=e=>unpress(e.pointerId)
}
$('stage').onpointerdown=e=>{
  if(fight||modal)return
  $('stage').setPointerCapture(e.pointerId)
  drag={x:e.clientX,spin}
}
$('stage').onpointermove=e=>{if(drag)spin=drag.spin+(e.clientX-drag.x)*.011}
$('stage').onlostpointercapture=()=>drag=null
$('stage').ondblclick=()=>spin=0
addEventListener('blur',()=>{release();Controller.suspend()})
addEventListener('focus',Controller.resume)
document.addEventListener('visibilitychange',()=>{if(document.hidden){release();if(!modal&&mode!=='online')pause()}})
function notify(text,duration=.79){
  $('special').textContent=text
  fade=duration
}
function event(e){
  if(mode==='online'&&e.type==='result')return
  Arena.effects.event(e,fight,seconds)
  practice?.event(e)
  if(e.type==='attack'){
    if(e.m.kind==='refuse'){notify('Golpe perdido',1.25);return}
    if(e.m.kind==='bull'){
      notify(e.m.name,1.55)
      fx.tone(1240,2100,.27,.19,.122)
      fx.tone(1930,1610,.21,.415,.15)
      fx.tone(1660,2380,.24,.59,.11)
      return
    }
    if(e.m.index>=0){
      notify((e.i!==localSide()?(mode==='online'?'Rival · ':'CPU · '):'')+e.m.name,e.m.kind==='spiral'?1.44:e.m.cost===2?1.12:.69)
      fx.tone(100,800,.44)
    }
    fx.tone(1250,290,.23,.04,.14,true)
  }
  if(e.type==='trigger'){
    notify(e.m.name,.69)
    fx.tone(174,31,.55,0,.34)
    fx.tone(2880,78,.47,0,.23,true)
    if(e.m.reaction.rebuild){
      for(let j=0;j<4;j++)fx.tone(390+130*j,780+130*j,.09,.82+.084*j,.085)
    }
  }
  if(e.type==='grab'){
    if(e.m.kind==='backThrow')notify('Agarrão',.54)
    else fade=Math.min(fade,.1)
    fx.tone(188,69,.21,0,.22)
    fx.tone(530,99,.31,.12,.18,true)
  }
  if(e.type==='thunder'){
    fx.tone(5300,314,.21,0,.3,true)
    fx.tone(225,46,.43,.065,.28)
    fx.tone(560,89,.46,.095,.25,true)
  }
  if(e.type==='reappear')fx.tone(118,1630,.31,0,.14,true)
  if(e.type==='hoof'){
    fx.tone(152,39,.126,0,.188)
    fx.tone(648,75,.113,.01,.147,true)
  }
  if(e.type==='ignite'){
    fx.tone(160,49,.385,0,.2)
    fx.tone(2010,292,.48,0,.36,true)
  }
  if(e.type==='fire'){
    if(e.m.kind==='arrow'){
      fx.tone(930,2250,.18,0,.11)
      fx.tone(5200,1350,.33,0,.19,true)
      return
    }
    if(e.m.kind==='spirits'){
      notify(e.m.name,1.34)
      for(let j=0;j<3;j++)fx.tone(1360+j*200,3120-j*280,.16,.14*j,.064)
      fx.tone(219,352,.96,.29,.082)
      return
    }
    if(e.m.kind==='lightning'){
      fx.tone(586,2960,.31,0,.096)
      fx.tone(1920,4300,.24,.04,.16,true)
      return
    }
    if(e.m.kind==='bull'){
      fx.tone(128,65,.61,.06,.14)
      fx.tone(245,132,.62,.07,.06)
      return
    }
    if(['bola','lasso','molotov'].includes(e.m.kind)){
      fx.tone(628,1972,.235,0,.155,true)
      return
    }
    fx.tone(e.m.kind==='rocket'?256:1090,53,.2,0,.13)
    fx.tone(3400,170,.19,0,.22,true)
  }
  if(e.type==='hit'){
    fx.tone(e.blocked?620:195,43,.24,0,.21)
    fx.tone(2107,190,.2,0,.23,true)
    if(!e.blocked&&!e.m.cost&&e.i===localSide()){
      const p=fight.players[localSide()]
      if(e.charged&&(p.meter===BAR||p.meter===BAR*2)){
        fx.tone(521,811,.15,.03)
        fx.tone(784,p.meter===BAR?960:1318,.22,.15)
      }
    }
    if(e.blocked||e.combo>=2){
      $('hitText').textContent=e.blocked?(fight.players[1-e.i].low?'Defesa baixa!':'Defesa!'):e.combo+' hits!'
      $('hitText').className=e.i?'cpu':''
      comboTime=.63
    }
  }
  if(e.type==='empty'&&(e.i??0)===localSide())notify('Falta'+(e.need!==1?'m ':' ')+e.need+' acerto'+(e.need!==1?'s':''),.89)
  if(e.type==='land'){fx.tone(121,32,.32,0,.27);fx.tone(440,92,.27,0,.18,true)}
  if(e.type==='jump')fx.tone(260,487,.19)
  if(e.type==='ko'){
    fade=comboTime=0
    fx.tone(168,29,.92,0,.21)
    duel.finish(e.winner,fight.players[localSide()].landed)
    updateScore()
    $('status').textContent=roster[fight.players[0].id].name+' '+duel.score.join(' × ')+' '+roster[fight.players[1].id].name
    if(mode==='tower'&&duel.winner===0)Creator.victory(fight.players[1].id)
  }
  if(e.type==='result'){
    if(duel.winner===null)startRound()
    else show('result')
  }
}
function setText(id,text){if($(id).textContent!==text)$(id).textContent=text}
function updateHud(){
  const f=fight
  const me=f.players[localSide()],buffer=f.buffers[localSide()]
  const panel=$('commands'),face=String(me.face)
  if(panel.dataset.face!==face){
    panel.dataset.face=face
    panel.innerHTML=roster[player].moves.map(m=>'<div>'+keys(displayedCommand(m))+'<b>'+m.name+(m.cost?' · '+m.cost+' B':'')+'</b></div>').join('')
    practice?.render()
  }
  for(const [i,p] of f.players.entries()){
    const h=$('p'+(i+1))
    h.querySelector('.life div').style.transform='scaleX('+p.hp/HP+')'
    h.querySelectorAll('.hits i').forEach((b,j)=>b.classList.toggle('filled',j<p.meter))
    const val=p.meter===BAR*2?'MAX · 2 BARRAS':p.meter+' / '+BAR*2+' HITS'+(p.meter>=BAR?' · 1 BARRA':'')
    if(h.querySelector('.count').textContent!==val)h.querySelector('.count').textContent=val
    const bound=h.querySelector('.bound')
    bound.hidden=!p.bound&&!p.lock&&!p.armed&&!p.rebuild
    if(p.armed)bound.textContent=p.armed.m.name+' · '+(Math.ceil(p.armed.left*10)/10).toFixed(1).replace('.',',')+' s'
    if(p.rebuild)bound.textContent='Remontando'
    if(p.lock)bound.textContent='Imóvel · '+p.lock.toFixed(1)+' s'
    if(p.bound)bound.textContent='Laçada · '+Math.ceil(p.bound)+' s'
  }
  setText('time',mode==='training'?'∞':String(Math.ceil(f.clock)).padStart(2,'0'))
  const title=f.state==='intro'?(f.age<.73?(duel.round===3?'Round final':'Round '+duel.round):'Lute!'):f.state==='ko'?(f.winner===-1?'Empate!':!f.clock?'Tempo!':'K.O.!'):''
  setText('announcement',title)
  setText('inputPreview',buffer.seqTime>0&&buffer.seq.includes('D')?[...buffer.seq].map(k=>({L:'←',R:'→',D:'↓'})[k]).join(' '):'')
  if(fade<=0)setText('special','')
  if(comboTime<=0)setText('hitText','')
  for(const i of [2,3])$('commands').children[i].classList.toggle('locked',me.meter<(i-1)*BAR)
}
function step(){
  if(modal&&mode!=='online')return
  seconds+=STEP
  if(!fight)return
  fade-=STEP;comboTime-=STEP
  if(mode==='online')return
  fight.step(STEP,{left:active('L'),right:active('R'),down:active('D'),guard:active('G')})
  const events=fight.events
  for(const e of events)event(e)
  events.length=0
}
function draw(){
  if(fight&&mode==='online')Online.draw()
  if(fight)updateHud()
  Arena.draw(seconds,player,fight,spin,venue().id)
}
drawRoster()
choose(player,true)
Creator.init()
let remainder=0,manual=false,last=performance.now()
function advance(dt){
  Controller.poll()
  remainder+=dt
  while(remainder>=STEP-1e-10){step();remainder-=STEP}
  draw()
}
window.advanceTime=ms=>{manual=true;advance(ms/1000)}
window.render_game_to_text=()=>JSON.stringify({
  mode:fight?.state||'select',modal,paused:!!modal&&mode!=='online',modeChoice:mode,online:mode==='online'?Online.status():undefined,
  selected:roster[player].name,enemy:mode==='online'&&!fight?null:roster[fight?.players[1-localSide()].id??previewEnemy()].name,muted,
  arena:venue().name,round:practice?undefined:duel?.round,score:practice?undefined:duel?.score,duelWinner:duel?.winner,
  ladder:(fight?ladder:tower(player,wins)).map(i=>roster[i].name),stage:level+1,
  rankingScope:$('towerScope').textContent,rankingOrder:$('sortRank')&&$('workshop').open?$('sortRank').querySelector('[aria-pressed=true]').dataset.sort:null,
  localWins:roster.map(f=>[f.name,wins[f.id]]),towerUses:roster.map(f=>[f.name,uses[f.id]]),
  coordinates:'x direita, y altura, chão em y=0. Arena x de -4.85 a 4.85.',
  keys:'Setas, [ e ] trocam a arena na seleção livre, Q/W altos, A/S baixos, trás + A agarrão de perto, ↓ + Q/W agachado, Espaço defesa, ↓ + Espaço defesa baixa, G golpes, P '+(mode==='online'?'menu sem pausa':'pausa')+', F tela cheia, Espaço inicia',
  basics:basics.map(m=>[m.name,Controller.format(displayedCommand(m))]),training:practice?.snapshot(),
  controller:Controller.status(),hitsPerBar:BAR,commands:roster[player].moves.map(m=>[m.name,Controller.format(displayedCommand(m)),m.cost]),
  timer:fight?.clock,winner:fight?.winner,sequence:fight?.buffers[localSide()].seq,notice:$('special').textContent,
  fighters:fight?.players.map(p=>({name:roster[p.id].name,x:p.x,y:p.y,airVx:p.airVx,vy:p.vy,face:p.face,hp:p.hp,maxHp:HP,
    hits:p.landed,meter:p.meter,bars:Math.floor(p.meter/BAR),guard:p.guard,crouch:p.low,stun:p.stun,boundSeconds:p.bound,
    program:p.action?.m.programmed?p.action.track.filter(t=>t.node?.visible&&!t.played).map(({node:n})=>({x:n.x,y:n.y,r:n.radius,hit:n.hit})):undefined,
    armed:p.armed?.m.name,signals:p.armed?.signals,window:p.armed?.left,rebuild:p.rebuild,squad:p.action?.squad?.length,
    lock:p.lock,hidden:!!p.action?.hidden,cloneX:p.action?.clone?.x,rolling:p.action?.curl?.tuck,attack:p.action?.m.name,grabbed:!!p.held,fall:p.fall?(p.fall.ground?(fight.state==='fight'&&p.fall.age>p.fall.land+.48?'rising':'ground'):'falling'):null,combo:p.chain?p.combo:0})),
  shots:fight?.shots.map(s=>({kind:s.m.kind,x:s.x,y:s.y,v:s.v,pulse:s.pulse,lit:s.lit,spent:s.spent,goal:s.goal}))
},(_,v)=>typeof v==='number'?Math.round(v*1000)/1000:v)
addEventListener('resize',()=>{Arena.resize();draw()})
function loop(now){
  if(!manual){
    if(modal&&!(mode==='online'&&fight))Controller.poll()
    else advance(Math.min(.08,Math.max(0,(now-last)/1000)))
  }
  last=now
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
