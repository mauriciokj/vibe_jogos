const TAU=Math.PI*2
const $=id=>document.getElementById(id)
const scene=new THREE.Scene(), canvas=$('game')
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=THREE.PCFSoftShadowMap
const camera=new THREE.PerspectiveCamera(31,innerWidth/innerHeight,.12,950)
scene.background=new THREE.Color(0x47c2ff)
scene.fog=new THREE.FogExp2(0xabdfff,.0043)
const sun=new THREE.DirectionalLight(0xffefcc,2.23)
sun.castShadow=true
sun.shadow.mapSize.set(innerWidth<768?1024:2048,innerWidth<768?1024:2048)
Object.assign(sun.shadow.camera,{left:-8,right:8,bottom:-8,top:8,near:1,far:58})
sun.shadow.normalBias=.016
sun.shadow.bias=-.00019
scene.add(sun,sun.target,new THREE.HemisphereLight(0xfffaff,0xffcfca,1.64))
const rim=new THREE.DirectionalLight(0xbfe8ff,1.2)
rim.position.set(-5,4,-7)
scene.add(rim)
const bay=buildBay(scene)
const menu={
  body:['Fuselagem',['Barril','Equilíbrio entre peso e velocidade.'],['Banheira','Plana bem, mas perde velocidade rápido.'],['Tubarão','Mais velocidade e curvas rápidas.']],
  wing:['Asas',['Clássicas','Boa sustentação e curvas suaves.'],['Longas','Mais sustentação, curvas abertas.'],['Delta','Menos arrasto e curvas fechadas.']],
  tail:['Cauda',['Simples','Resposta equilibrada aos comandos.'],['Dupla','Vira rápido e recupera velocidade.'],['Alta','Mais controle para subir e mergulhar.']]
}
const storage={
  read(key){try{return localStorage.getItem('sucata.'+key)}catch{return null}},
  write(key,v){try{localStorage.setItem('sucata.'+key,v)}catch{}}
}
const config={body:0,wing:0,tail:0}
for(const key in config)config[key]=[0,1,2][storage.read(key)]??0
let plane=buildPlane(scene,config), parts=Flight.stats(config)
let state=Flight.initial(), best=Number(storage.read('best'))||0, record=false
let paused=false, time=0, angle=0, drag=null, dragPitch=0, peek=0, spin=-.66
let modal='', muted=storage.read('muted')==='true', audio, wind, windGain
const keys=new Set(), panel=$('panel'), gateObjects=[], splash=[]
const seconds=n=>n.toFixed(2).replace('.',',')+' s'
const numbers=['body','wing','tail']
const closeIcon='<button class="round" id="closeDialog" aria-label="Fechar"><svg class="icon"><use href="#close"/></svg></button>'
const chevron='<svg class="icon"><use href="#chevron"/></svg>'
const svgPart=(key,i)=>{
  const red=['#ff4d30','#02c3b2','#3899f5'][config.body]
  const drawing={
    body:[
      '<path fill="#ff4832" d="M7 21 48 10Q67 7 67 26T51 43L8 32Z"/><path d="M9 26 48 24" stroke="#ffc31b" stroke-width="5"/><ellipse fill="#ffd94b" cx="54" cy="26" rx="10" ry="16"/><ellipse fill="#405573" cx="56" cy="26" rx="6" ry="10"/><path d="M30 15q1-7 8-7t6 5" fill="#66391c"/><circle cx="32" cy="25" r="7" fill="#fff"/>',
      '<path fill="#00c6b8" d="M7 20h57l-6 14q-1 6-14 6H22q-12 0-15-20Z"/><path d="M16 20V9q2-6 8-1v3m-5 30v4m32-4v4"/><rect x="5" y="16" width="61" height="6" rx="3" fill="white"/>',
      '<path fill="#3daaf4" d="M4 13 19 23 36 15l8-10 3 11q11 0 20 12-9 18-46 4L4 41Z"/><path d="m53 32 11-1m-8-7h1"/>'
    ][i],
    wing:'<path fill="#ef8411" d="M7 35 52 13l13 7v6L19 47 7 43Z"/><path fill="#ffd433" d="'+['M5 35 48 7l19 11-46 23Z','M3 38 56 4l12 8-52 31Z','M6 40 64 10 42 43Z'][i]+'"/><path d="m37 15 16 9m-9-13 15 9" stroke="#ed4029" stroke-width="4"/><path d="m15 33 17-11" stroke="#fff3a6"/>',
    tail:'<path d="M7 33 51 19l13 10-43 13Z" fill="#ffc41d"/><path fill="'+red+'" d="M20 32 30 '+(i===2?'2':'9')+'Q39 1 43 15l6 18Z"/><path d="m31 19 10-1" stroke="#fff0bb" stroke-width="5"/><path d="m20 32 29 1" stroke-width="4"/>'+(i===1?'<path fill="#ed3821" d="M7 34 10 18q5-5 9 0l5 13Z"/>':'')
  }
  return '<svg class="drawing" viewBox="0 0 72 52" aria-hidden="true"><g transform="rotate(-8 36 26)" stroke="#173553" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round">'+drawing[key]+'</g></svg>'
}

function refresh(){
  $('selector').innerHTML=numbers.map(key=>{
    const i=config[key]
    return '<button class="part" aria-haspopup="dialog" id="'+key+'">'+svgPart(key,i)+'<div><small>'+menu[key][0]+'</small><b>'+menu[key][i+1][0]+'</b></div>'+chevron+'</button>'
  }).join('')
  numbers.forEach(k=>$(k).onclick=()=>show(k))
  $('best').textContent=seconds(best)
  $('sound').querySelector('use').setAttribute('href',muted?'#mute':'#speaker')
  $('sound').title=(muted?'Ativar':'Desativar')+' som (M)'
  $('sound').setAttribute('aria-label',$('sound').title)
}

function unlock(){
  if(muted||audio||!window.AudioContext)return
  audio=new AudioContext()
  const buffer=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate)
  const samples=buffer.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  wind=audio.createBufferSource()
  wind.buffer=buffer
  wind.loop=true
  windGain=audio.createGain()
  windGain.gain.value=0
  const filter=audio.createBiquadFilter()
  filter.type='lowpass'
  filter.frequency.value=850
  wind.connect(filter).connect(windGain).connect(audio.destination)
  wind.start()
}
function sound(freq,end,seconds=.16,delay=0,volume=.075){
  if(muted||!audio)return
  const at=audio.currentTime+delay
  const osc=audio.createOscillator(),g=audio.createGain()
  osc.type='triangle'
  osc.frequency.setValueAtTime(freq,at)
  osc.frequency.exponentialRampToValueAtTime(end,at+seconds)
  g.gain.setValueAtTime(volume,at)
  g.gain.exponentialRampToValueAtTime(.0001,at+seconds)
  osc.connect(g).connect(audio.destination)
  osc.start(at)
  osc.stop(at+seconds)
}
function toggleMute(){
  muted=!muted
  storage.write('muted',muted)
  unlock()
  if(audio) {
    if(muted)audio.suspend()
    else audio.resume()
  }
  sound(660,880)
  refresh()
}

function show(which){
  keys.clear()
  drag=null
  modal=which
  let html=''
  if(numbers.includes(which)){
    const [title,...opts]=menu[which]
    html=closeIcon+'<h2>'+title+'</h2>'+opts.map(([name,hint],i)=>
      '<button class="option '+(config[which]===i?'selected':'')+'" data-index="'+i+'" aria-pressed="'+(config[which]===i)+'">'+svgPart(which,i)+'<span><b>'+name+'</b>'+hint+'</span></button>').join('')
  }else if(which==='help'){
    html=closeIcon+`<h2>Como jogar</h2>
    <p>Fique no ar o máximo que puder antes de cair na água.</p>
    <p><strong>1. Monte o avião.</strong> Escolha três peças e arraste para ver o avião por todos os lados.</p>
    <p><strong>2. Decole.</strong> Aperte Espaço ou toque em Impulsionar quando a barra chegar ao verde.</p>
    <p><strong>3. Pilote.</strong> Use ← → para virar. ↑ levanta o nariz e gasta velocidade. ↓ mergulha para ganhar embalo.</p>
    <p>Passe pelos <strong>aros dourados</strong> para ganhar velocidade e altura.</p>
    <button class="primary" id="ok">Entendi</button>`
  }else if(which==='paused'){
    paused=true
    html='<h2>Jogo pausado</h2><button class="primary" id="ok">Continuar</button><button class="secondary" id="back">Voltar à oficina</button>'
  }else if(which==='result'){
    html='<h2>'+(record?'Novo recorde!':'Caiu na água!')+'</h2><small>Tempo no ar</small><div class="result">'+seconds(state.air)+'</div><p>'+Math.round(state.x)+' m percorridos · '+state.hit+' de '+Flight.gates.length+' aros</p><p>Recorde de '+seconds(best)+'</p><button class="primary" id="retry">Voar de novo</button><button class="secondary" id="back">Trocar peças</button>'
  }
  panel.innerHTML=html
  panel.setAttribute('aria-label',panel.querySelector('h2').textContent)
  panel.showModal()
  panel.querySelectorAll('[data-index]').forEach(btn=>btn.onclick=()=>{
    config[which]=Number(btn.dataset.index)
    storage.write(which,config[which])
    Art.dispose(plane.root)
    plane=buildPlane(scene,config)
    parts=Flight.stats(config)
    peek=.24
    hide()
    refresh()
    sound(530,930)
  })
  if($('closeDialog'))$('closeDialog').onclick=hide
  if($('ok'))$('ok').onclick=hide
  if($('retry'))$('retry').onclick=prepare
  if($('back'))$('back').onclick=hangar
  sound(392,540,.12)
}
function hide(){
  modal=''
  paused=false
  panel.close()
  keys.clear()
}
panel.oncancel=e=>{e.preventDefault();modal==='result'?hangar():hide()}
panel.onclick=e=>{
  if(e.target!==panel||modal==='result')return
  const r=panel.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)hide()
}
function setMode(mode){
  state.mode=mode
  document.body.dataset.mode=mode
}
function reset(){
  hide()
  state=Flight.initial()
  drag=null
  dragPitch=angle=peek=0
  spin=-.66
  record=false
  gateObjects.forEach(o=>o.visible=false)
}
function hangar(){
  reset()
  setMode('hangar')
  refresh()
}
function prepare(){
  reset()
  unlock()
  setMode('ready')
  state.cursor=0
  sound(330,440)
  sound(554,880,.3,.12)
}
function launch(){
  if(state.mode!=='ready'||paused)return
  Flight.push(state,parts)
  setMode('run')
  sound(130,370,.57)
}
function pause(){
  if(modal==='paused')hide()
  else if(!modal && ['ready','run','flight'].includes(state.mode))show('paused')
}
async function fullscreen(){
  try {
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch { $('fullscreen').style.display='none' }
}
$('help').onclick=()=>show('help')
$('start').onclick=prepare
$('push').onclick=launch
$('sound').onclick=toggleMute
$('pause').onclick=pause
$('fullscreen').onclick=fullscreen
if(!document.fullscreenEnabled)$('fullscreen').style.display='none'
document.addEventListener('pointerdown',unlock,{once:true})
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  unlock()
  if(e.code==='Tab')return
  if(e.code==='KeyF'&&!e.repeat&&document.fullscreenEnabled)fullscreen()
  if(e.code==='KeyM'&&!e.repeat)toggleMute()
  if(e.code==='KeyP'&&!e.repeat)pause()
  if(modal){
    if(modal==='result'&&e.code==='Space'&&!e.repeat){e.preventDefault();prepare()}
    return
  }
  if(e.code==='Escape'&&!e.repeat&&!document.fullscreenElement){
    e.preventDefault()
    pause()
  }
  if(e.code==='Space' || (e.code==='Enter' && e.target.tagName!=='BUTTON')){
    e.preventDefault()
    if(e.repeat)return
    if(state.mode==='hangar')prepare()
    else if(state.mode==='ready')launch()
  }
  if(e.code.startsWith('Arrow')||/^Key[WASD]$/.test(e.code)){
    keys.add(e.code)
    e.preventDefault()
  }
})
document.addEventListener('keyup',e=>keys.delete(e.code))
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){keys.clear();if(!paused)pause()}
})
window.addEventListener('blur',()=>{keys.clear();drag=null})
document.querySelectorAll('[data-key]').forEach(b=>{
  b.onpointerdown=e=>{
    e.preventDefault()
    b.setPointerCapture(e.pointerId)
    keys.add(b.dataset.key)
  }
  b.onlostpointercapture=()=>keys.delete(b.dataset.key)
})
canvas.onpointerdown=e=>{
  if(state.mode!=='hangar'||modal)return
  canvas.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,a:angle,p:dragPitch}
}
canvas.onpointermove=e=>{
  if(!drag)return
  angle=drag.a-(e.clientX-drag.x)*TAU/Math.max(innerWidth,540)
  dragPitch=Flight.clamp(drag.p+(e.clientY-drag.y)/innerHeight,-.065,.5)
}
canvas.onlostpointercapture=()=>drag=null
canvas.ondblclick=()=>{angle=0;dragPitch=0}
function resize(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<800?1.65:1.75,2100/innerWidth))
  renderer.setSize(innerWidth,innerHeight,false)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  if(manual)draw()
}
window.addEventListener('resize',resize)
refresh()

// Painted gates and their moving highlights.
for(const [x,y,z] of Flight.gates){
  const o=Art.group(scene,x,y,z)
  o.rotation.y=Math.PI/2
  const ring=Art.torus(o,0xffae00,0,0,0,3.93,.225)
  ring.material=new THREE.MeshBasicMaterial({color:0xffac00})
  for(let i=0;i<8;i++){
    const band=Art.mesh(o,new THREE.TorusGeometry(3.93,.253,12,6,.212),i%2?0xff571c:0xfff5a2)
    band.rotation.z=i*TAU/8
  }
  const light=Art.torus(o,0xfff5ab,0,0,0,3.71,.069)
  light.material=new THREE.MeshBasicMaterial({color:0xfff699})
  o.children.forEach(b=>b.castShadow=b.receiveShadow=false)
  gateObjects.push(o)
}
for(let i=0;i<72;i++){
  const a=i*2.4
  const drop=Art.mesh(scene,new THREE.IcosahedronGeometry(1,1),new THREE.MeshBasicMaterial({color:[0x91f6ff,0xffffff,0xb6f1ff][i%3]}))
  drop.castShadow=drop.receiveShadow=false
  drop.visible=false
  splash.push({drop,dx:Math.cos(a),dz:Math.sin(a),v:1.2+i%13*.48,h:4+i%9*1.19})
}
const foam=Art.torus(scene,0xb8f5ff,0,.03,0,1,.03)
foam.rotation.x=Math.PI/2
foam.castShadow=foam.receiveShadow=false

const shadeTex=Art.texture(128,128,ctx=>{
  const gradient=ctx.createRadialGradient(64,64,0,64,64,64)
  gradient.addColorStop(0,'rgba(48,21,30,.51)')
  gradient.addColorStop(.5,'rgba(48,21,30,.23)')
  gradient.addColorStop(1,'rgba(49,25,20,0)')
  ctx.fillStyle=gradient
  ctx.fillRect(0,0,128,128)
})
const shade=Art.mesh(scene,new THREE.PlaneGeometry(7.8,4.65),new THREE.MeshBasicMaterial({map:shadeTex,transparent:true,depthWrite:false}))
shade.rotation.order='ZXY'
shade.rotation.x=-Math.PI/2
shade.castShadow=shade.receiveShadow=false

function step(dt){
  if(paused)return
  time+=dt
  peek=Math.max(0,peek-dt)
  const down=(arrow,letter)=>+(keys.has('Arrow'+arrow)||keys.has('Key'+letter))
  const control={pull:down('Up','W')-down('Down','S'),steer:down('Right','D')-down('Left','A')}
  const event=Flight.step(state,parts,control,dt)
  if(state.mode==='run'||state.mode==='flight')spin+=state.v*dt*1.56
  if(event){
    setMode(state.mode)
    if(event==='takeoff')sound(380,920,.33)
    if(event==='ring'){
      sound(660,910,.22)
      sound(990,1470,.32,.09)
    }
    if(event==='splash'){
      record=state.air>best
      if(record){best=state.air;storage.write('best',best)}
      sound(360,65,.55,0,.18)
    }
    if(event==='result'){
      show('result')
      if(record)[440,554,659,880].forEach((hz,i)=>sound(hz,hz,.38,i*.1))
    }
  }
}

function draw(){
  const s=state, ratio=camera.aspect
  const view=s.mode==='hangar', aiming=s.mode==='ready'
  const wet=s.mode==='splash'||s.mode==='result'
  plane.root.position.set(s.x,s.y+Math.sin(peek/.24*Math.PI)*.14,s.z)
  plane.root.rotation.order='YZX'
  plane.root.rotation.set(s.roll,-Math.atan2(s.vz,s.v)*.45,s.pitch)
  plane.prop.rotation.x=view?-.66+Math.sin(time)*.065:spin
  plane.head.rotation.y=view?-.36+.107*Math.sin(time*.93):-s.roll*.55
  plane.head.rotation.z=.045*Math.sin(time*2.45)
  const portrait=ratio<.9
  if(view){
    const dist=Math.max(11.85,(14.15+5.25*Math.abs(Math.sin(angle))+(config.wing===1?1.36:0))/ratio)
    camera.fov=31
    const a=angle+Math.asin(.607)
    const y=17.67-(portrait?.96:0)
    camera.position.set(s.x+dist*Math.sin(a),y+dist*(.177+dragPitch),dist*Math.cos(a))
    camera.lookAt(s.x,y,0)
  } else {
    const distance=Math.max(11.2,10.6/ratio)
    const targetY=aiming?-.29:1.93
    const shake=s.boost>.55?.047*Math.sin(time*68):0
    camera.fov=aiming?47:48+Math.min(5,s.v*.22)+s.boost*3.2
    camera.position.set(s.x-distance,Math.max(3.9,s.y+distance*.385)+shake,s.z-s.vz*.108)
    camera.lookAt(s.x+5,s.y+targetY,s.z+s.vz*.16)
  }
  camera.updateProjectionMatrix()
  sun.target.position.copy(plane.root.position)
  sun.position.copy(sun.target.position).add(Art.vec(6,14,7))
  shade.position.set(s.x,s.x<0?s.y+.029:.034,s.z)
  shade.rotation.z=s.x<0?Flight.angle(s.x):0
  shade.material.opacity=s.x<0?1:.74
  bay.update(time,camera,s)
  gateObjects.forEach((g,i)=>{
    g.visible=!view&&!wet&&g.position.x>s.x-.48&&g.position.x<s.x+115
    g.rotation.x=time*.21+i
  })
  foam.visible=wet
  if(wet){
    foam.position.set(s.x,.08,s.z)
    foam.scale.setScalar(1+s.age*4)
  }
  for(const {drop,dx,dz,v,h} of splash){
    const t=s.age
    const y=(h-9.6*t)*t
    drop.visible=wet&&y>0
    if(drop.visible){
      drop.position.set(s.x+(1+t*v)*dx,y,s.z+(1+t*v)*dz)
      drop.scale.setScalar((1-t*.65)*(.056+v*.023))
      drop.scale.y*=1.8
      drop.rotation.x=dz*t*1.7
      drop.rotation.z=-dx*t*1.7
    }
  }
  if(aiming)$('meter').firstElementChild.style.left=s.cursor*100+'%'
  if(!view&&!aiming){
    $('clock').textContent=seconds(s.air)
    $('meters').textContent=Math.round(Math.max(0,s.x))+' m'
    $('speed').textContent=Math.round(wet?0:s.v*3.6)+' km/h'
  }
  let note=''
  if(s.mode==='run')note=s.power===1?'Impulso perfeito!':s.power>.64?'Boa saída!':'Pouco impulso!'
  if(s.mode==='flight')note=s.boost>0?'Impulso extra!':s.warn?'Baixe o nariz ↓':s.air<1.35?'Passe pelos aros!':''
  if($('notice').textContent!==note)$('notice').textContent=note
  if(windGain&&!muted){
    const level=paused||view||aiming?0:wet?.64*Math.exp(-3*s.age):s.v*.004
    windGain.gain.setTargetAtTime(level,audio.currentTime,.06)
  }
  renderer.render(scene,camera)
}

window.render_game_to_text=()=>{
  const s=state
  return JSON.stringify({
    mode:s.mode,paused,modal,best,record,muted,
    plane:Object.fromEntries(numbers.map(k=>[k,menu[k][1+config[k]][0]])),
    input:'Espaço inicia e impulsiona no verde (42–58%). Setas ou WASD. ↑ sobe, ↓ mergulha, ← → viram. P pausa, F tela cheia, M som.',
    cursor:s.cursor,power:s.power,
    axes:'m, x=0 na borda da rampa, +x avança, +y sobe, +z direita. y=0 no mar.',
    x:s.x,y:s.y,z:s.z,speed:s.v,vy:s.vy,vz:s.vz,air:s.air,
    rings:s.hit,nextGate:Flight.gates[s.next]??null,boost:s.boost,stall:s.warn
  },(_,v)=>typeof v==='number'?Math.round(v*1000)/1000:v)
}
let last=performance.now(), remainder=0
function advance(dt){
  remainder+=dt
  while(remainder>=1/120-1e-10){step(1/120);remainder-=1/120}
}
let manual=false
resize()
window.advanceTime=ms=>{
  manual=true
  advance(ms/1000)
  draw()
}
renderer.setAnimationLoop(now=>{
  if(!manual){
    advance(Math.min(.1,Math.max(0,(now-last)/1000)))
    draw()
  }
  last=now
})
