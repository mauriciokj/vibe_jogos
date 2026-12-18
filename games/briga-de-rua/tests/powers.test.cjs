const test=require('node:test')
const assert=require('node:assert/strict')
const {check,composed}=require('../server/ai.cjs')
const {Briga,Fighters,THREE}=require('./rig.cjs')
const {Fight,STEP,roster,fromDesign,combos}=Briga
function fixture(field){
  if(field.properties)return Object.fromEntries(Object.entries(field.properties).map(([k,v])=>[k,fixture(v)]))
  if(field.type==='array')return []
  if(field.type==='boolean')return false
  return field.enum?.[0]??(field.pattern?'#eeeeee':'Neve')
}
const custom=fixture(composed)
custom.stance='luta'
custom.build='volumoso'
custom.headgear='capuz'
custom.outfit='ninja'
custom.mask=true
custom.arena.landscape='dojo'
const control={weight:0,hold:0,lift:0,push:'none',fall:false}
const bomb={op:'projectile',at:.1,duration:.28,anchor:'self',to:'enemy',shape:'bomb',y:1.45,arc:.51,radius:.82,fx:'smoke',...control}
const blink={op:'blink',at:.29,duration:.22,side:'behind',distance:1.35}
const hit={op:'hit',at:.32,duration:.16,anchor:'self',x:.8,y:1.64,radius:.76,...control,weight:1}
custom.simple1.steps=[{...bomb,hold:1.25}]
custom.simple2.steps=[{...bomb,to:'feet'},blink]
custom.bar1.steps=[
  {op:'clone',at:0,duration:1,side:'behind',distance:1.15},
  {op:'pose',at:.14,duration:.38,actor:'clone',pose:'uppercut'},
  {...hit,anchor:'clone',push:'toward',lift:9}
]
custom.bar2.steps=[
  {op:'curl',at:.1,duration:1.3,scale:1.6,turns:4},
  {op:'move',at:.1,duration:1.3,distance:6,through:true,height:0},
  {...hit,at:.32,duration:.97,push:'away',fall:true}
]
function setup(t,i,design=custom,mirror=1){
  const id=roster.length
  const fighter=fromDesign({id,name:'Teste',city:'Cidade',design:check(design)})
  roster.push(fighter)
  t.after(()=>roster.splice(id,1))
  const f=new Fight(id,0,'training')
  const [a,b]=f.players
  a.meter=[0,0,4,8][i]
  if(mirror<0)for(const p of f.players){p.face*=-1;p.x*=-1}
  const sequence=mirror<0?['DLQ','DRW','DDQ','DDW'][i]:combos[i]
  for(const k of sequence)f.command(k)
  assert.equal(a.meter,0)
  const run=(time,input)=>{for(let n=0;n<Math.round(time/STEP);n++)f.step(STEP,input)}
  return {a,b,run,f,fighter}
}

test('O gerador oferece etapas componíveis sem referências aos especiais do elenco',()=>{
  assert.equal(composed.properties.simple1.properties.kind,undefined)
  const trial=structuredClone(custom)
  trial.bar1.steps[0].duration=.19
  assert.throws(()=>check(trial))
  for(const patch of [{op:'script'},{lift:99},{damage:200},{at:-1},{duration:1e30},{hold:NaN}]){
    const d=structuredClone(custom)
    Object.assign(d.bar1.steps[2],patch)
    assert.throws(()=>check(d))
  }
})

test('Fumaça imobiliza sem dano e solta o alvo. É possível bloquear ou sair da área',t=>{
  const {a,b,f,run}=setup(t,0)
  run(.77)
  assert.ok(b.lock>.8)
  assert.equal(b.hp,Briga.HP)
  assert.equal(a.action,null)
  assert.equal(f.start(1,Briga.basics[0]),false)
  run(1.12)
  assert.equal(b.lock,0)
  const guard=setup(t,0)
  guard.f.target=1
  guard.run(.5)
  assert.equal(guard.b.lock,0)
  const dodge=setup(t,0)
  dodge.run(.21)
  dodge.b.x+=2
  dodge.run(.25)
  assert.equal(dodge.b.lock,0)
})

for(const sign of [-1,1]){
  test('Desaparecimento e troca de lado sem dano, inclusive no canto · '+sign,t=>{
    const {a,b,run}=setup(t,1,custom,sign)
    b.x=sign*4.85
    run(.38)
    assert.ok(a.action.hidden)
    run(.36)
    assert.ok(sign*(a.x-b.x)>1.1)
    assert.equal(a.face,-sign)
    assert.equal(b.hp,Briga.HP)
    assert.ok(Math.abs(a.x)<=4.85)
  })

  test('O clone surge atrás, atinge com o braço e lança em direção ao dono · '+sign,t=>{
    const {a,b,run}=setup(t,2,custom,sign)
    b.x=sign*2.55
    run(.24)
    assert.equal(a.action.clone.id,a.id)
    assert.equal(a.action.clone.face,-sign)
    assert.equal(a.action.clone.pose.m.kind,'uppercut')
    assert.ok((a.action.clone.x-b.x)*sign>0)
    run(.55)
    assert.ok(b.y>1.35)
    assert.ok(b.dx*sign<0)
    assert.equal(b.hp,130)
    run(.72)
    assert.equal(a.action,null)
    assert.ok(Math.abs(b.x-a.x)<1.1)
  })
}

test('O modelo articulado se enrola, rola pelo rival uma vez e volta à postura inicial',t=>{
  const {a,b,f,run}=setup(t,3)
  const model=Fighters.build(new THREE.Scene(),a.id)
  for(let i=0;i<11;i++){
    run(.2)
    Fighters.pose(model,a,f.t)
    model.root.updateMatrixWorld(true)
    model.root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
    if(i===3){
      assert.ok(model.basis.scale.x>1.4)
      assert.equal(model.fold.visible,true)
      assert.ok(Math.abs(model.basis.rotation.z)>1)
    }
  }
  assert.ok(a.x>b.x)
  assert.equal(a.landed,1)
  assert.equal(b.hp,115)
  assert.equal(model.fold.visible,false)
  assert.equal(model.basis.scale.x,1)
})

test('As mesmas etapas podem ser reorganizadas em uma técnica nova de ida e volta',t=>{
  const d=structuredClone(custom)
  d.simple1.steps=[{...blink,at:0},{...hit,at:.26},{...blink,at:.55,side:'origin'}]
  const {a,b,run}=setup(t,0,d)
  const x=a.x
  run(.34)
  assert.ok(a.x>b.x)
  assert.equal(b.hp,145)
  run(.8)
  assert.equal(a.x,x)
})

test('Dois projéteis dividem o dano total e o defensor pode evitar o segundo',t=>{
  const d=structuredClone(custom)
  d.bar2.steps=[{...bomb,weight:1},{...bomb,at:.58,weight:2}]
  const {a,b,run}=setup(t,3,d)
  run(.82)
  assert.equal(b.hp,145)
  run(.82)
  assert.equal(b.hp,115)
  assert.equal(a.landed,2)
  const escape=setup(t,3,d)
  escape.run(1)
  assert.ok(escape.a.action.track[1].ball)
  escape.b.x+=2
  escape.run(.8)
  assert.equal(escape.b.hp,145)
})

test('o segundo teleporte volta ao lado inicial com o comando espelhado',t=>{
  const {a,b,f,run,fighter}=setup(t,1)
  run(.8)
  assert.ok(a.x>b.x)
  assert.equal(Briga.commandFor(fighter.moves[1],a.face),'↓ → W')
  for(const k of 'DRW')f.command(k)
  assert.equal(a.action.m,fighter.moves[1])
  run(.8)
  assert.ok(a.x<b.x)
  assert.equal(Briga.commandFor(fighter.moves[1],a.face),'↓ ← W')
})

test('O gesto vira para a câmera, balança o indicador e volta à guarda sem atacar de nenhum lado',t=>{
  const d=structuredClone(custom)
  const {refusal,slots}=require('../server/content.cjs')
  for(const key of slots)d[key]=refusal()
  const mixed=structuredClone(d)
  mixed.simple1.steps.push(hit)
  assert.throws(()=>check(mixed))
  for(const side of [1,-1])for(let index=0;index<4;index++){
    const {a,b,f,run}=setup(t,index,d,side)
    const model=Fighters.build(new THREE.Scene(),a.id)
    const {noHand,glove}=model.limbs.find(l=>l.noHand)
    assert.equal(a.action.m.kind,'refuse')
    assert.equal(f.stop,0)
    run(.47)
    Fighters.pose(model,a,f.t)
    assert.ok(Math.abs(model.body.rotation.y)<.02)
    assert.equal(noHand.visible,true)
    assert.equal(glove.visible,false)
    const first=noHand.rotation.z
    run(.18)
    Fighters.pose(model,a,f.t)
    assert.ok(noHand.rotation.z*first<0)
    run(.96)
    Fighters.pose(model,a,f.t)
    assert.equal(noHand.visible,false)
    assert.equal(glove.visible,true)
    assert.equal(a.action,null)
    assert.equal(a.meter,0)
    assert.equal(b.hp,Briga.HP)
    assert.equal(b.lock,0)
    assert.equal(b.bound,0)
    assert.equal(f.shots.length,0)
  }
})

function rule(code,extra={}){
  return {op:'program',at:0,duration:1,code,label:'Regra do teste',shape:'star',color:'#ddaf11',...control,...extra}
}
const authoredMove=(...steps)=>({...custom,simple1:{...custom.simple1,steps}})

test('O programa só calcula números e guarda memória local entre quadros',()=>{
  const {compile}=require('../programs.js')
  const prog=compile('m0=m0+dt; k=abs(-3)+2*4; x=if(m0>=1 && k==11,1,0); y=lerp(2,4,0.5); hit=low || attacking;')
  const input={dt:.5,low:0,attacking:1},mem={}
  assert.deepEqual(prog.tick(input,mem),{x:0,y:3,hit:1})
  assert.equal(prog.tick(input,mem).x,1)
  assert.equal(prog.tick(input,{}).x,0)
  assert.deepEqual(compile('x=1/0;y=sqrt(-1);radius=100*9000').tick({},{}),{x:0,y:0,radius:10000})
  for(const code of ['','x=notHere;y=3','x=window.x;y=2','x=2;y=f(4)','while(1){}','x=1;y="text"',
    'x=2;y=0;ex=4','x=2;y=0;constructor=1','x=sin(1,2);y=4','hit=1','x=1;y=2;'+'a=4;'.repeat(30),
    'x='+'('.repeat(22)+'1'+')'.repeat(22)+';y=0','x=1;y=2;'.padEnd(1000)]){
    assert.throws(()=>check(authoredMove(rule(code))),code)
  }
  assert.throws(()=>check(authoredMove(rule('bodyX=t'),rule('bodyX=u'))))
  assert.throws(()=>check(authoredMove(rule('bodyX=t'),blink)))
  assert.throws(()=>check(authoredMove(...Array(5).fill(rule('x=0;y=2')))))
})

test('Uma regra reage a uma mudança de postura, guarda o evento e só acerta uma vez',t=>{
  const d=authoredMove(rule('m0=max(low,m0);x=ex;y=ey+.6;radius=.2;hit=m0 && t>.6',{weight:2}))
  for(const face of [-1,1]){
    const idle=setup(t,0,d,face)
    idle.run(1.5)
    assert.equal(idle.b.hp,Briga.HP)
    const {a,b,f,run}=setup(t,0,d,face)
    run(.1)
    f.target=3;run(.2)
    f.target=0;run(.2)
    assert.equal(a.action.track[0].node.x,b.x)
    assert.equal(b.hp,Briga.HP)
    run(.7)
    assert.equal(b.hp,Briga.HP-15)
    assert.equal(a.meter,1)
    assert.equal(a.action,null)
    for(const key of face<0?'DLQ':'DRQ')f.command(key)
    run(1.5)
    assert.equal(b.hp,Briga.HP-15)
  }
})

test('Movimentos escritos pela IA leem o histórico do próprio lançamento nos dois lados e respeitam os limites',t=>{
  const d=authoredMove(rule('bodyX=agoX(u);bodyY=agoY(u);x=foeAgoX(u);y=foeAgoY(u)+1'))
  const {f,fighter}=setup(t,0,d)
  for(const index of [0,1]){
    const game=new Fight(index?0:fighter.id,index?fighter.id:0,'training')
    const p=game.players[index],opponent=game.players[1-index]
    const start=p.x
    for(let i=0;i<120;i++){
      p.x=start-p.face*2*i/120
      game.step(STEP)
    }
    assert.ok(game.start(index,fighter.moves[0]))
    for(let i=0;i<60;i++)game.step(STEP)
    assert.ok(Math.abs(p.x-start+p.face)<.04)
    assert.ok(Math.abs(p.action.track[0].node.x-opponent.x)<.01)
    for(let i=0;i<80;i++)game.step(STEP)
    assert.ok(Math.abs(p.x-start)<.04)
    game.resetTraining()
    assert.equal(game.history.length,0)
  }
  const wild=setup(t,0,authoredMove(rule('bodyX=-1000;bodyY=600;x=99;y=-4;radius=80')))
  wild.run(.3)
  assert.equal(wild.a.x,-4.85)
  assert.equal(wild.a.y,2.8)
  assert.equal(wild.a.action.track[0].node.radius,1.55)
  assert.equal(f.players[0].meter,0)
})

test('Cada objeto registra seu próprio contato e pode ler o total de impactos do especial',t=>{
  const first=rule('x=ex;y=1;hit=t>.25 && hits==0',{weight:1})
  const next=rule('x=ex;y=1;hit=t>.55 && hits==0 && totalHits==1',{weight:1,lift:8})
  const {a,b,run}=setup(t,0,authoredMove(first,next))
  run(.44)
  assert.equal(a.landed,1)
  run(.48)
  assert.equal(a.landed,2)
  assert.equal(b.hp,Briga.HP-15)
  assert.ok(b.y>0)
})

const reactive={op:'react',at:0,duration:10,trigger:'damage',rebuild:true}
const explosion={...hit,at:.04,duration:.15,x:0,y:1.25,radius:2.65,push:'away',fall:true}
const squad={op:'squad',at:.23,duration:3.18,count:6,rounds:2,weight:1,fall:true,shape:'robot',
  code:'phase=(u-.21)/.58*(count*rounds-1)-idx;d=min(abs(phase),abs(phase-count));punch=smooth(1-d);x=ex+(1-2*(idx%2))*(1.23-.68*punch);y=ey+(0.63+floor(idx/2)*.81)*if(low,.59,1);hit=d<.27;radius=.36'}
const equipped=(...steps)=>({...custom,bar2:{...custom.bar2,steps}})

for(const facing of [-1,1])test('Autodestruição permite lutar, reage ao primeiro dano e remonta sem curar · '+facing,t=>{
  const {a,b,f,run}=setup(t,3,equipped(reactive,explosion),facing)
  assert.equal(a.action,null)
  assert.equal(a.armed.left,10)
  const x=a.x
  run(.08,facing===1?{left:true}:{right:true})
  assert.ok(Math.abs(a.x-x)>.2)
  run(.08,facing===1?{right:true}:{left:true})
  f.command('Q')
  assert.equal(a.action.m,Briga.basics[0])
  f.hit(1,Briga.basics[0],b.face)
  assert.equal(a.hp,153)
  assert.equal(a.armed,null)
  assert.ok(a.rebuild)
  assert.equal(f.start(0,Briga.basics[0]),false)
  run(.42)
  assert.equal(b.hp,115)
  assert.ok(b.fall)
  f.hit(1,Briga.basics[0],b.face)
  assert.equal(a.hp,153)
  run(1.5)
  assert.equal(a.rebuild,0)
  assert.equal(a.hp,153)
  assert.equal(a.action,null)
  assert.equal(f.start(0,Briga.basics[0]),true)
  assert.equal(f.events.filter(e=>e.type==='trigger').length,1)
})

test('A janela de 10 s ignora defesa com dano residual, expira, não sobrevive a KO ou reinício',t=>{
  const d=equipped(reactive,explosion)
  const {a,b,f,run}=setup(t,3,d)
  a.guard=true
  f.hit(1,roster[0].moves[3],b.face,40)
  assert.ok(a.hp<Briga.HP&&a.armed)
  f.stop=0
  run(1199*STEP)
  assert.ok(a.armed?.left>0)
  run(STEP)
  assert.equal(a.armed,null)
  f.hit(1,Briga.basics[0],b.face)
  run(1)
  assert.equal(b.hp,Briga.HP)
  const fatal=setup(t,3,d)
  fatal.f.hit(1,Briga.basics[0],-1,160)
  assert.equal(fatal.a.hp,0)
  assert.equal(fatal.a.armed,null)
  assert.equal(fatal.a.rebuild,0)
  const other=setup(t,3,d)
  other.f.resetTraining()
  assert.equal(other.f.players[0].armed,null)
})

test('Alvo Socar ativa a reação e o raio da explosão não alcança quem está longe',t=>{
  const d=equipped(reactive,explosion)
  const {a,b,f,run}=setup(t,3,d)
  f.target=4
  run(1.22)
  assert.equal(a.hp,153)
  assert.equal(b.hp,115)
  const distant=setup(t,3,d)
  distant.b.x=4.6
  distant.f.hit(1,roster[3].moves[0],-1)
  distant.run(2)
  assert.equal(distant.b.hp,Briga.HP)
  assert.equal(distant.a.armed,null)
  assert.equal(distant.a.action,null)
})

test('Reações podem disparar na defesa e combinar outras etapas, com a mesma cota de dano',t=>{
  const d=equipped({...reactive,rebuild:false,trigger:'block'},explosion)
  const {a,b,f,run}=setup(t,3,d)
  f.hit(1,Briga.basics[0],-1)
  assert.ok(a.armed)
  run(.38,{guard:true})
  f.hit(1,Briga.basics[0],-1)
  assert.equal(a.armed,null)
  assert.equal(a.rebuild,0)
  run(.5)
  assert.equal(b.hp,115)
})

test('Seis robôs cercam o adversário, alternam 12 golpes e somam no máximo 45 de dano',t=>{
  const d=equipped({op:'pose',actor:'self',pose:'cross',at:0,duration:3.4},squad)
  const {f,a,b,run}=setup(t,3,d)
  run(.91)
  assert.equal(a.action.pose.m.kind,'cross')
  assert.equal(a.action.squad.length,6)
  assert.equal(a.action.squad.filter(bot=>bot.x>b.x).length,3)
  assert.equal(a.action.squad.filter(bot=>bot.x<b.x).length,3)
  run(6)
  assert.equal(b.hp,115)
  assert.equal(a.landed,12)
  assert.equal(a.action,null)
  assert.equal(f.events.filter(e=>e.type==='hit').length,12)
  const defense=setup(t,3,d)
  defense.f.target=1
  defense.run(6)
  assert.equal(defense.b.hp,160)
  const interrupted=setup(t,3,d)
  interrupted.run(.6)
  interrupted.f.hit(1,Briga.basics[0],-1)
  interrupted.run(6)
  assert.equal(interrupted.b.hp,160)
})

test('O servidor valida o tempo de espera, o número de robôs e a ordem das etapas',()=>{
  for(const steps of [[reactive],[explosion,reactive],[reactive,reactive,explosion],
    [{...reactive,duration:11},explosion],[{...squad,count:7}],[{...squad,count:3.7}],
    [squad,squad],[{...squad,rounds:3}]]){
    assert.throws(()=>check(equipped(...steps)))
  }
  const playtest=require('../server/playtest.cjs')
  for(const steps of [[squad],[reactive,explosion]])assert.doesNotThrow(()=>playtest(check(equipped(...steps))))
})

test('A IA recebe o diagnóstico da simulação uma vez quando as unidades não disparam',async()=>{
  const {generate}=require('../server/ai.cjs')
  const bad=equipped({...squad,code:'x=ex; y=1; hit=u>2'})
  const good=equipped(squad)
  let calls=0,receipt
  const retry=async(request,report,feedback)=>{
    calls++
    if(calls===2){
      assert.match(feedback.motivo,/ativar o ataque/)
      assert.equal(feedback.anterior,bad)
    }
    return {design:calls===1?bad:good,usage:{input:10,output:20,cached:3}}
  }
  const result=await generate({},info=>{receipt=info},retry)
  assert.equal(result.design,good)
  assert.equal(calls,2)
  assert.deepEqual(receipt.usage,{input:20,output:40,cached:6,calls:2})
  assert.deepEqual(result.usage,receipt.usage)
  calls=0
  await assert.rejects(generate({},()=>{},async()=>{calls++;return {design:bad}}),/ativar o ataque/)
  assert.equal(calls,2)
  calls=0
  await assert.rejects(generate({},()=>{},async()=>{calls++;throw require('../server/content.cjs').profileError()}),/Revise/)
  assert.equal(calls,1)
})
test('O programa do grupo define tipo, trajetória e tempo de acerto por unidade, sem mudar o corpo do jogador',t=>{
  const step={...squad,count:3,rounds:1,shape:'star',code:'m0=m0+dt; x=lerp(sx,ex,u);y=0.6+idx*0.4;z=idx/4;hit=m0>2.5;radius=0.8'}
  const {a,b,run}=setup(t,3,equipped(step))
  run(.58)
  const units=a.action.track[0].units
  assert.equal(units.length,3)
  assert.equal(units[1].y,1)
  assert.equal(units[2].z,.5)
  assert.notEqual(units[0].memory,units[1].memory)
  assert.equal(b.hp,160)
  run(4)
  assert.equal(b.hp,115)
  assert.throws(()=>check(equipped({...step,code:'bodyX=0;x=ex;y=1;hit=1'})))
  assert.throws(()=>check(equipped({...step,code:'x=window;y=0;hit=1'})))
})

const watch={op:'watch',at:0,duration:6,label:'Contador de saltos',paramA:'saltos',paramB:'raio',
  shape:'ring',a:2,b:.4,code:'x=ex;y=ey+1;radius=argB;fire=foeJumps>=argA'}
const frozen={...explosion,anchor:'marker',radius:1.2}
test('O motor executa condições novas, preserva mobilidade e dispara a ação na marca nos dois lados',t=>{
  for(const side of [-1,1]){
    const {f,a,b,run}=setup(t,3,equipped(watch,frozen),side)
    f.target=5
    run(1,{left:side>0,right:side<0})
    assert.equal(a.armed.signals.foeJumps,1)
    assert.equal(a.armed.marker.x,b.x)
    assert.ok(Math.abs(a.x)>2)
    assert.equal(b.hp,160)
    run(1.4)
    assert.equal(a.armed,null)
    assert.equal(b.hp,115)
    assert.equal(f.events.filter(e=>e.type==='trigger').length,1)
  }
})
test('Uma regra expira sem o evento e outra guarda o total de defesas entre ações',t=>{
  const idle=setup(t,3,equipped(watch,frozen))
  idle.run(6.4)
  assert.equal(idle.b.hp,160)
  assert.equal(idle.a.armed,null)
  const block=setup(t,3,equipped({...watch,code:'fire=blocks>=argA'},explosion))
  block.f.target=4
  block.run(1.6,{guard:true})
  assert.equal(block.a.armed.signals.blocks,1)
  block.run(1.7,{guard:true})
  assert.equal(block.b.hp,115)
})
test('Regras inválidas, inertes e que tentam interferir diretamente no corpo são recusadas',()=>{
  const testGame=require('../server/playtest.cjs')
  testGame(check(equipped(watch,frozen)))
  for(const code of ['bodyX=0;fire=1','x=0;fire=1','hit=1;fire=1','fire=eval(5)','argA=1;fire=1','fire=window','x=0;y=1']){
    assert.throws(()=>check(equipped({...watch,code},explosion)))
  }
  assert.throws(()=>testGame(check(equipped({...watch,paramA:'nenhum',paramB:'nenhum',a:0,b:0,code:'fire=foeJumps>500'},frozen))),/disparar/)
  assert.throws(()=>check(equipped(watch,watch,explosion)))
  assert.throws(()=>check(equipped(frozen)))
  assert.throws(()=>check(equipped({...watch,a:1e6},explosion)))
  assert.throws(()=>check(equipped({...watch,label:'<b>teste</b>'},explosion)))
})
test('Uma extensão de movimento usa seus próprios parâmetros e passa nos testes de combate',t=>{
  const formula={...rule('x=lerp(sx,ex,u);y=argA+sin(u*pi)*argB;radius=.4;hit=u>.64',{weight:1}),
    op:'pattern',a:1.25,b:.18,paramA:'altura',paramB:'arco'}
  const d=equipped(formula)
  require('../server/playtest.cjs')(check(d))
  const {b,run}=setup(t,3,d)
  run(2)
  assert.equal(b.hp,Briga.HP-45)
})

test('O compilador parametriza um limite de memória em uma condição composta e rejeita parâmetros inertes',()=>{
  const lib=require('../server/library.cjs')
  const d=equipped({...watch,a:0,b:0,paramA:'nenhum',paramB:'nenhum',
    code:'edge=jumping>0 && m1==0;m0=m0+edge;m1=jumping;fire=m0>=2 && edge'},explosion)
  lib.resolve(d,[])
  const step=d.bar2.steps[0]
  assert.equal(step.a,2)
  assert.equal(step.paramA,'limite')
  assert.ok(step.code.endsWith('m0>=argA && edge'))
  require('../server/playtest.cjs')(check(d))
  step.code='unused=argA+4;fire=foeJumps>=2'
  assert.throws(()=>require('../server/playtest.cjs')(check(d)),/parâmetro/)
})

const rendeira=require('../guests.js').find(g=>g.key==='rendeira').design

test('O criador ajusta o impulso do combo aéreo na simulação sem uma segunda geração',async()=>{
  const {generate}=require('../server/ai.cjs')
  const design=structuredClone(rendeira)
  design.bar2.steps.find(s=>s.lift).lift=8.5
  let calls=0
  const result=await generate({},()=>{},async()=>{calls++;return {design}})
  assert.equal(calls,1)
  assert.deepEqual(result.design,rendeira)
  const impossible=structuredClone(rendeira)
  impossible.bar2.steps.find(s=>s.op==='program').code='x=ex;y=ey;hit=ey>9'
  const before=structuredClone(impossible)
  await generate({},()=>{},async()=>({design:impossible}))
  assert.deepEqual(impossible,before)
})
for(const sign of [1,-1])test('Rendeira acerta os dois impactos da Ressaca e reage só ao bloqueio em cinco segundos · '+sign,t=>{
  const {a,b,run,f}=setup(t,3,rendeira,sign)
  const x=b.x
  run(.67)
  assert.equal(a.landed,1)
  assert.ok(b.y>0)
  f.hit(0,Briga.basics[0],sign)
  assert.equal(a.landed,1)
  run(.32)
  assert.ok(b.y>0)
  assert.equal(a.landed,2)
  assert.equal(b.hp,Briga.HP-45)
  run(.5)
  assert.ok((b.x-x)*sign>.5)
  const guard=setup(t,2,rendeira,sign)
  guard.f.hit(1,Briga.basics[0],-sign)
  assert.ok(guard.a.armed)
  guard.run(4.9,{guard:true})
  guard.f.hit(1,Briga.basics[0],-sign)
  guard.run(.1)
  assert.ok(guard.b.lock>1.9&&!guard.a.armed)
  guard.run(2.2)
  assert.equal(guard.b.lock,0)
  const late=setup(t,2,rendeira,sign)
  late.run(5.01,{guard:true})
  late.f.hit(1,Briga.basics[0],-sign)
  late.run(.1)
  assert.equal(late.b.lock,0)
})

test('Uma nova ação não pode atingir um alvo já lançado nem um alvo que caiu no chão',t=>{
  const {a,b,run,f}=setup(t,3,rendeira)
  run(.55)
  const remaining=b.hp
  assert.ok(b.fall.launch)
  // Same move, but a different action instance.
  a.action.origin={...a.action.origin}
  run(.7)
  assert.equal(b.hp,remaining)
  const ground=setup(t,3,rendeira)
  ground.run(.55)
  ground.b.fall.ground=true
  ground.b.y=1.6
  ground.b.vy=4
  ground.run(.7)
  assert.equal(ground.b.hp,remaining)
})

const giro=require('../guests.js').find(g=>g.key==='giro').design
for(const side of [1,-1])test('Giro da foto acerta as quatro sequências no lado '+side,t=>{
  for(let i=0;i<4;i++){
    const {a,b,run,fighter}=setup(t,i,giro,side)
    const hp=b.hp
    run(3)
    assert.equal(hp-b.hp,fighter.moves[i].damage)
    assert.equal(a.landed,i===1?2:1)
  }
})
