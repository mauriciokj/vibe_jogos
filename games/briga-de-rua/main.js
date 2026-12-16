const {roster,basics,Fight,tower,HP,BAR,STEP}=Briga
const $=id=>document.getElementById(id)
const dialog=$('dialog')
const load=(key,fallback)=>{
  try{return JSON.parse(localStorage.getItem('briga.'+key))??fallback}catch{return fallback}
}
const save=(key,value)=>{
  try{localStorage.setItem('briga.'+key,JSON.stringify(value))}catch{}
}
const savedWins=load('wins',[])
const wins=roster.map(({id})=>Number.isSafeInteger(savedWins[id])&&savedWins[id]>0?savedWins[id]:0)
let player=0,rival=2,mode='quick',fight=null,ladder=[],level=0,modal='',muted=load('muted',false)
let seconds=0,spin=0,drag=null,fade=0,comboTime=0,roundNo=0
const keyMap={ArrowLeft:'L',ArrowRight:'R',ArrowUp:'U',ArrowDown:'D',KeyQ:'Q',KeyW:'W',KeyA:'A',KeyS:'S',Space:'G',KeyL:'G',ShiftLeft:'G'}
const pressed=new Map()
const active=k=>Array.from(pressed.values()).includes(k)
const portrait=id=>'<span class="portrait" style="--x:'+(id%3)*50+'%;--y:'+Math.floor(id/3)*100+'%"></span>'
const icon=name=>'<svg><use href="#'+name+'"/></svg>'
const btn=(id,label,cls='ghost')=>'<button class="'+cls+'" id="'+id+'">'+label+'</button>'
let practice=null
const types={doubleKick:'Dois chutes giratórios',spiral:'Avança em giro por 5 s',bandal:'Seis chutes alternados',arrow:'Flecha · defesa em pé',grapple:'Agarrão · defesa baixa',spirits:'5 acertos · ignora defesa',lightning:'Raio na posição marcada',bola:'Derruba · defesa baixa',lasso:'Imobiliza por 5 s',bull:'Chifrada',molotov:'Fogo no chão',rush:'Investida',wave:'Onda baixa',orb:'Energia',shot:'Disparo',barrage:'5 impactos',rocket:'Explosão',
  quake:'Área ampla · defesa baixa',spin:'Giro',cyclone:'Giro aéreo',round:'Chute giratório',sweep:'Ataque baixo'}
const keys=c=>'<span>'+c.split(' ').map(k=>'<kbd>'+k+'</kbd>').join('')+'</span>'
const moveList=()=>[...basics,...roster[player].moves].map((m,i)=>{
  const detail=m.index<0?(m.crouch?'Segure ↓':m.height==='high'?'Em pé':'Passa pela defesa alta'):(m.kind==='wave'&&player===4?'Chute vertical · onda baixa':types[m.kind])+' · '+(m.cost?m.cost+' barra'+(m.cost===2?'s':''):'livre')
  const name=(practice?.done.has(m)?'✓ ':'')+m.name
  const row='<div>'+name+'<small>'+detail+'</small></div>'+keys(m.command)
  return practice?'<button class="move" data-drill="'+i+'">'+row+'</button>':'<div class="move">'+row+'</div>'
}).join('')

$('roster').innerHTML=roster.map(f=>'<button class="card" id="fighter'+f.id+'" aria-label="'+f.name+'">'+portrait(f.id)+'<b>'+f.name+'</b></button>').join('')
for(const f of roster)$('fighter'+f.id).onclick=()=>choose(f.id)
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{mode=b.dataset.mode;choose(player)}
function choose(id,quiet=false){
  if(id===rival)rival=player
  player=id
  spin=0
  const f=roster[id]
  $('alias').textContent=f.name
  $('city').textContent=f.city
  $('style').textContent=f.style
  for(const item of roster)$('fighter'+item.id).setAttribute('aria-pressed',item.id===id)
  for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',b.dataset.mode===mode)
  $('opponent').innerHTML=mode==='tower'?icon('tower')+'<div><small>5 oponentes</small>Ver torre</div>':
    portrait(rival)+'<div><small>Adversário</small>'+roster[rival].name+' ›</div>'
  $('start').firstElementChild.textContent=mode==='training'?'Treinar':'Lutar'
  if(!quiet)fx.tone(260+id*70,530+id*70,.095)
}
function closeDialog(){
  last=performance.now()
  dialog.close()
  modal=''
  pressed.clear()
}
function show(view){
  modal=view
  drag=null
  pressed.clear()
  const close=btn('close',icon('closeIcon'),'icon')
  const resume=btn('resume',fight?'Continuar':'Entendi','primary')
  const title=text=>'<h2>'+text+'</h2>'
  let html=close
  if(view==='opponent'){
    html+=title('Escolha o rival')+roster.filter(f=>f.id!==player).map(f=>'<button class="rival '+(f.id===rival?'active':'')+'" data-rival="'+f.id+'">'+portrait(f.id)+'<div>'+f.name+'<small>'+f.style+'</small></div>'+icon('next')+'</button>').join('')
  }else if(view==='tower'){
    html+=title('Torre de desafios')+'<p>Comece na base. Vença os cinco rivais para chegar ao topo. A ordem segue as vitórias neste navegador.</p>'
    html+=tower(player,wins).reverse().map((id,i)=>'<div class="rival"><b>0'+(5-i)+'</b>'+portrait(id)+'<div>'+roster[id].name+'</div>'+wins[id]+' vit.</div>').join('')
    html+='<p>'+roster[player].name+' · '+wins[player]+' vitórias locais</p>'+btn('again','Subir a torre','primary')
  }else if(view==='result'){
    const win=fight.winner===0,draw=fight.winner===-1
    const next=mode==='tower'&&win&&level<ladder.length-1
    const champion=mode==='tower'&&win&&!next
    html=title(champion?'Topo da torre!':draw?'Empate':win?'Vitória!':'Derrota')
    html+='<p>'+roster[player].name+' × '+roster[fight.players[1].id].name+(mode==='tower'?' · Etapa '+(level+1)+' de '+ladder.length:'')+'</p>'
    const p=fight.players[0]
    html+='<div class="stats"><div><small>Acertos</small><b>'+p.landed+'</b></div><div><small>Vida</small><b>'+Math.round(p.hp/HP*100)+'%</b></div><div><small>Vitórias locais</small><b>'+wins[player]+'</b></div></div>'
    if(next)html+='<p>Próximo rival · <strong>'+roster[ladder[level+1]].name+'</strong></p>'
    if(champion)html+='<p>Você venceu os cinco rivais com '+roster[player].name+'.</p>'
    html+=btn(next?'advance':champion?'again':'retry',next?'Próxima luta':champion?'Nova torre':'Revanche','primary')+btn('exit','Escolher lutador')
  }else{
    html+=title(view==='pause'?'Pausa':view==='help'?'Como jogar':'Golpes')
    if(view!=='moves')html+='<p><strong>← →</strong> mover · <strong>↑</strong> pular · <strong>↓</strong> abaixar · <strong>Espaço</strong> defender<br><strong>Q / W</strong> soco e chute altos · <strong>A / S</strong> soco e chute baixos</p><p>Segure ↓ para atacar agachado. L e Shift esquerdo também defendem. No celular, use os botões de direção e Defesa.</p>'
    html+='<p><strong>Espaço</strong> para defesa alta · <strong>↓ + Espaço</strong> para defesa baixa. Use a defesa baixa contra Boleadeira, Rasteira, Huka-Huka e Impacto Sísmico. Chamado da Mata ignora a guarda.</p>'
    if(practice)html+='<p>Escolha um golpe para praticar. Alterne a defesa do alvo com T, recarregue as barras com B e volte ao centro com R.</p>'
    if(view==='pause')html+=resume+btn('retry',practice?'Reiniciar treino':'Reiniciar luta')+btn('exit','Escolher lutador')
    html+='<h3>'+roster[player].name+'</h3><div class="movelist">'+moveList()+'</div>'
    html+='<p><strong>4 acertos limpos = 1 barra.</strong> Guarde 8 para o golpe máximo. O medidor não sobe com golpes bloqueados ou que já gastam barra.</p>'
    if(view!=='pause'){
      html+=resume
      if(fight)html+=btn('exit','Escolher lutador')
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
function begin(){
  level=0
  ladder=mode==='tower'?tower(player,wins):[rival]
  bout()
}
function bout(){
  Arena.effects.reset()
  closeDialog()
  drag=null
  fight=new Fight(player,ladder[level],mode,level,42+roundNo++*987)
  practice=mode==='training'?new Training(fight):null
  $('practice').hidden=!practice
  $('hud').classList.toggle('training',!!practice)
  $('stage').setAttribute('aria-label',practice?'Briga de Rua, academia de treino':'Briga de Rua, arena Laje do Sol')
  $('select').hidden=$('tools').hidden=true
  $('hud').hidden=false
  $('special').textContent=$('hitText').textContent=''
  $('stage').style.cursor='default'
  for(const [i,p] of fight.players.entries()){
    $('p'+(i+1)).innerHTML=portrait(p.id)+'<div class="meters"><header>'+roster[p.id].name+' <span>'+(i?(practice?'ALVO':'CPU'):'1P')+'</span></header><div class="life"><div></div></div><div class="hits">'+
      '<i></i>'.repeat(BAR*2)+'</div><small class="count"></small><span class="bound" hidden></span></div>'
  }
  $('commands').innerHTML=roster[player].moves.map(m=>'<div>'+keys(m.command)+'<b>'+m.name+(m.cost?' · '+m.cost+' B':'')+'</b></div>').join('')
  $('status').textContent=mode==='tower'?'Torre '+(level+1)+' / '+ladder.length:''
  fx.tone(210,450,.39)
  updateHud()
}
function exit(){
  closeDialog();fight=null;practice=null;level=0;ladder=[]
  $('stage').style.cursor='grab'
  $('select').hidden=$('tools').hidden=false
  $('hud').hidden=true
  choose(player,true)
}
function pause(){
  if(!fight||fight.state==='ko'||fight.state==='result')return
  if(modal)closeDialog();else show('pause')
}
$('opponent').onclick=()=>show(mode==='tower'?'tower':'opponent')
$('start').onclick=begin
$('moves').onclick=$('sheet').onclick=()=>{if(fight?.state!=='ko')show('moves')}
$('help').onclick=()=>show('help')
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
  if(k!=='D'||!active('G'))fight.command(k,active('D'))
}
function release(){pressed.clear();drag=null}
window.addEventListener('keydown',e=>{
  if(e.code==='Space'&&fight&&!modal)e.preventDefault()
  if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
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
    const change={ArrowLeft:-1,ArrowRight:1,ArrowUp:-3,ArrowDown:3}[k]
    if(change){e.preventDefault();choose((player+6+change)%6)}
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
addEventListener('keyup',e=>pressed.delete(e.code))
for(const button of document.querySelectorAll('[data-key]')){
  button.onpointerdown=e=>{
    e.preventDefault();button.setPointerCapture(e.pointerId);press(e.pointerId,button.dataset.key)
  }
  button.onlostpointercapture=e=>pressed.delete(e.pointerId)
}
$('stage').onpointerdown=e=>{
  if(fight||modal)return
  $('stage').setPointerCapture(e.pointerId)
  drag={x:e.clientX,spin}
}
$('stage').onpointermove=e=>{if(drag)spin=drag.spin+(e.clientX-drag.x)*.011}
$('stage').onlostpointercapture=()=>drag=null
$('stage').ondblclick=()=>spin=0
addEventListener('blur',release)
document.addEventListener('visibilitychange',()=>{if(document.hidden){release();if(!modal)pause()}})
function notify(text,duration=.79){
  $('special').textContent=text
  fade=duration
}
function event(e){
  Arena.effects.event(e,fight,seconds)
  practice?.event(e)
  if(e.type==='attack'){
    if(e.m.kind==='bull'){
      notify(e.m.name,1.55)
      fx.tone(1240,2100,.27,.19,.122)
      fx.tone(1930,1610,.21,.415,.15)
      fx.tone(1660,2380,.24,.59,.11)
      return
    }
    if(e.m.index>=0){
      notify((e.i?'CPU · ':'')+e.m.name,e.m.kind==='spiral'?1.44:e.m.cost===2?1.12:.69)
      fx.tone(100,800,.44)
    }
    fx.tone(1250,290,.23,.04,.14,true)
  }
  if(e.type==='grab'){
    fade=Math.min(fade,.1)
    fx.tone(188,69,.21,0,.22)
    fx.tone(530,99,.31,.12,.18,true)
  }
  if(e.type==='thunder'){
    fx.tone(5300,314,.21,0,.3,true)
    fx.tone(225,46,.43,.065,.28)
    fx.tone(560,89,.46,.095,.25,true)
  }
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
    if(!e.blocked&&!e.m.cost&&e.i===0){
      const p=fight.players[0]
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
  if(e.type==='empty')notify('Falta'+(e.need!==1?'m ':' ')+e.need+' acerto'+(e.need!==1?'s':''),.89)
  if(e.type==='land'){fx.tone(121,32,.32,0,.27);fx.tone(440,92,.27,0,.18,true)}
  if(e.type==='jump')fx.tone(260,487,.19)
  if(e.type==='ko'){
    fade=comboTime=0
    fx.tone(168,29,.92,0,.21)
    if(mode!=='training'&&e.winner>=0){
      wins[fight.players[e.winner].id]++
      save('wins',wins)
    }
  }
  if(e.type==='result')show('result')
}
function setText(id,text){if($(id).textContent!==text)$(id).textContent=text}
function updateHud(){
  const f=fight
  for(const [i,p] of f.players.entries()){
    const h=$('p'+(i+1))
    h.querySelector('.life div').style.transform='scaleX('+p.hp/HP+')'
    h.querySelectorAll('.hits i').forEach((b,j)=>b.classList.toggle('filled',j<p.meter))
    const val=p.meter===BAR*2?'MAX · 2 BARRAS':p.meter+' / '+BAR*2+' HITS'+(p.meter>=BAR?' · 1 BARRA':'')
    if(h.querySelector('.count').textContent!==val)h.querySelector('.count').textContent=val
    const bound=h.querySelector('.bound')
    bound.hidden=!p.bound
    if(p.bound)bound.textContent='Laçada · '+Math.ceil(p.bound)+' s'
  }
  setText('time',mode==='training'?'∞':String(Math.ceil(f.clock)).padStart(2,'0'))
  const title=f.state==='intro'?(f.age<.62?'Prepare-se':'Lute!'):f.state==='ko'?(f.winner===-1?'Empate!':!f.clock?'Tempo!':'K.O.!'):''
  setText('announcement',title)
  setText('inputPreview',f.seqTime>0&&f.seq.includes('D')?[...f.seq].map(k=>({L:'←',R:'→',D:'↓'})[k]).join(' '):'')
  if(fade<=0)setText('special','')
  if(comboTime<=0)setText('hitText','')
  for(const i of [2,3])$('commands').children[i].classList.toggle('locked',f.players[0].meter<(i-1)*BAR)
}
function step(){
  if(modal)return
  seconds+=STEP
  if(!fight)return
  fade-=STEP;comboTime-=STEP
  fight.step(STEP,{left:active('L'),right:active('R'),down:active('D'),guard:active('G')})
  for(const e of fight.events)event(e)
  fight.events.length=0
}
function draw(){
  if(fight)updateHud()
  Arena.draw(seconds,player,fight,spin)
}
choose(player,true)
let remainder=0,manual=false,last=performance.now()
function advance(dt){
  remainder+=dt
  while(remainder>=STEP-1e-10){step();remainder-=STEP}
  draw()
}
window.advanceTime=ms=>{manual=true;advance(ms/1000)}
window.render_game_to_text=()=>JSON.stringify({
  mode:fight?.state||'select',modal,paused:!!modal,modeChoice:mode,
  selected:roster[player].name,enemy:roster[fight?.players[1].id??rival].name,muted,
  ladder:(fight?ladder:tower(player,wins)).map(i=>roster[i].name),stage:level+1,
  localWins:roster.map(f=>[f.name,wins[f.id]]),
  coordinates:'x direita, y altura, chão em y=0. Arena x de -4.85 a 4.85.',
  keys:'Setas, Q/W altos, A/S baixos, ↓ + Q/W agachado, Espaço defesa, ↓ + Espaço defesa baixa, G golpes, P pausa, F tela cheia, Espaço inicia',
  basics:basics.map(m=>[m.name,m.command]),training:practice?.snapshot(),
  hitsPerBar:BAR,commands:roster[player].moves.map(m=>[m.name,m.command,m.cost]),
  timer:fight?.clock,winner:fight?.winner,sequence:fight?.seq,notice:$('special').textContent,
  fighters:fight?.players.map(p=>({name:roster[p.id].name,x:p.x,y:p.y,face:p.face,hp:p.hp,maxHp:HP,
    hits:p.landed,meter:p.meter,bars:Math.floor(p.meter/BAR),guard:p.guard,crouch:p.low,stun:p.stun,boundSeconds:p.bound,
    attack:p.action?.m.name,grabbed:!!p.held,fall:p.fall?(p.fall.ground?(fight.state==='fight'&&p.fall.age>p.fall.land+.48?'rising':'ground'):'falling'):null,combo:p.chain?p.combo:0})),
  shots:fight?.shots.map(s=>({kind:s.m.kind,x:s.x,y:s.y,v:s.v,pulse:s.pulse,lit:s.lit,spent:s.spent,goal:s.goal}))
},(_,v)=>typeof v==='number'?Math.round(v*1000)/1000:v)
addEventListener('resize',()=>{Arena.resize();draw()})
function loop(now){
  if(!manual&&!modal)advance(Math.min(.08,Math.max(0,(now-last)/1000)))
  last=now
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
