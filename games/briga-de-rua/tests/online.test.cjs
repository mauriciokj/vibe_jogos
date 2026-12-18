const {test}=require('node:test')
const assert=require('node:assert/strict')
const {once}=require('node:events')
const {createRequire}=require('node:module')
const WebSocket=createRequire(require.resolve('../server/start.cjs'))('ws')
const {openStore,create}=require('../server/start.cjs')
const {Lobby}=require('../server/online.cjs')
const {Fight,STEP,roster,fromDesign}=require('../combat.js')
const {Round,Prediction,protocol,ms}=require('../netcode.js')
const config={ids:[0,1],seed:13}

function fixture(find=()=>null){
  let now=0
  const lobby=new Lobby(find,()=>now)
  function enter(fighter,action='search',code,arena){
    const client={messages:[],send(m){this.messages.push(m)},end(reason){this.reason=reason}}
    lobby.message(client,{type:'enter',fighter,action,protocol,code,arena})
    return client
  }
  const ready=(...people)=>people.forEach(c=>lobby.message(c,{type:'ready'}))
  const step=n=>{
    for(let i=0;i<n;i++){now+=ms;lobby.tick()}
  }
  return {enter,lobby,ready,step}
}

test('Duas sequências independentes, direções espelhadas e nenhum bot mesmo sem comandos',()=>{
  const f=new Fight(0,1,'online')
  f.bot=()=>assert.fail('a CPU assumiu o rival')
  for(let i=0;i<600;i++)f.step(STEP)
  assert.deepEqual(f.players.map(p=>p.x),[-1.94,1.94])
  for(const [i,key] of [[0,'D'],[1,'D'],[0,'R'],[1,'L'],[1,'Q'],[0,'Q']])f.command(key,false,0,i)
  assert.deepEqual(f.players.map(p=>p.action.m.kind),['bola','orb'])
})

test('Agarrão do segundo jogador e defesa baixa usam o controle do próprio lado',()=>{
  const f=new Fight(3,0,'online')
  f.state='fight'
  f.players[0].x=-.59
  f.players[1].x=.59
  f.step(STEP,{guard:true,down:true},{})
  assert.equal(f.players[0].guard,true)
  assert.equal(f.players[1].guard,false)
  f.command('A',false,1,1)
  assert.equal(f.players[1].action.m.kind,'backThrow')
  for(let j=0;j<160;j++)f.step(STEP)
  assert.ok(f.players[0].x>f.players[1].x)
})

test('Sala privada exige código, impede terceiro jogador e aguarda as duas arenas',()=>{
  const {enter,lobby,ready,step}=fixture()
  const a=enter(3,'create',null,'cais'),r=a.room
  const other=enter(5)
  assert.notEqual(other.room,r)
  assert.match(enter(2,'join','INVALID').reason,/indisponível/)
  const b=enter(3,'join',r.code)
  assert.match(enter(2,'join',r.code).reason,/cheia/)
  assert.equal(b.side,1)
  assert.equal(r.venue,'cais')
  ready(a);step(60)
  assert.equal(r.phase,'loading')
  ready(b);step(160)
  assert.equal(r.phase,'playing')
  assert.equal(r.sim.fight.state,'fight')
  lobby.leave(a)
  assert.match(b.reason,/saiu/)
  assert.equal(lobby.rooms.has(r.code),false)
})

test('Escolha limitada ao catálogo do servidor, com fichas autorais e arenas públicas',()=>{
  const registered={...require('../guests.js')[0],id:6}
  const {enter,ready,step}=fixture(id=>id===6?registered:null)
  assert.match(enter(900).reason,/cadastrado/)
  const a=enter(6),b=enter(1)
  ready(a,b)
  step(180)
  assert.equal(a.room.venue,'casa-6')
  assert.equal(a.room.sim.fight.profiles[0].name,'Farol')
  assert.equal(roster.length,6)
  assert.equal(a.messages.some(m=>JSON.stringify(m).includes('design')),false)
})

test('O servidor atribui lado e instante, rejeita repetição e ignora placar enviado',()=>{
  const {enter,lobby,ready,step}=fixture()
  const a=enter(0),b=enter(1)
  ready(a,b);step(160)
  const r=a.room
  const packet={type:'input',serial:r.serial,seq:1,side:0,key:'Q',bits:0,frame:900000,hp:0}
  lobby.message(b,packet)
  const edge=a.messages.at(-1)
  assert.equal(edge.side,1)
  assert.equal(edge.frame,r.sim.frame+1)
  assert.equal(edge.hp,undefined)
  assert.equal(edge,b.messages.at(-1))
  lobby.message(b,{type:'result',winner:1})
  step(2)
  assert.equal(r.sim.fight.players[1].action.m.kind,'punch')
  assert.equal(r.duel.winner,null)
  lobby.message(b,packet)
  assert.match(b.reason,/inválido/)
})

test('Melhor de três, repetição do empate e revanche com consentimento dos dois',()=>{
  const {enter,lobby,ready,step}=fixture()
  const a=enter(0),b=enter(1)
  ready(a,b)
  const r=a.room
  function round(hp){
    step(150)
    r.sim.fight.players.forEach((p,i)=>p.hp=hp[i])
    r.sim.fight.clock=.001
    step(230)
    if(r.phase==='between')step(55)
  }
  round([80,80]);assert.equal(r.duel.round,1)
  round([100,0]);assert.equal(r.duel.round,2)
  round([0,50]);assert.equal(r.duel.round,3)
  round([0,10])
  assert.deepEqual(r.duel.score,[1,2])
  assert.equal(r.phase,'finished')
  assert.equal(a.messages.at(-1).winner,1)
  lobby.message(a,{type:'again'})
  assert.equal(r.phase,'finished')
  lobby.message(b,{type:'again'})
  ready(a,b)
  assert.equal(r.serial,5)
  assert.deepEqual(r.duel.score,[0,0])
  lobby.message(a,{type:'input',serial:4,seq:1,bits:2,key:'R'})
  assert.equal(r.queue.length,0)
})

test('A previsão reage no primeiro passo e corrige defesa tardia sem repetir eventos',()=>{
  const p=new Prediction(config,0)
  const events=[]
  const emit=e=>events.push(e.type)
  const advance=t=>{p.confirm(t,emit);p.predict(t)}
  advance(150)
  p.receive({...p.local(2,'R',151)})
  p.receive({side:1,seq:1,bits:1,key:'L',frame:151})
  advance(200)
  const attack=p.local(0,'Q',201)
  assert.equal(p.predict(200).players[0].action.m.kind,'punch')
  assert.equal(p.base.fight.players[0].action,null)
  assert.ok(p.predict(222).players[1].hp<160)
  p.receive({side:1,seq:2,bits:8,key:'G',frame:201})
  p.receive({...attack,frame:202})
  const corrected=p.predict(222)
  assert.equal(corrected.players[1].hp,160)
  assert.ok(p.rollbacks)
  advance(234);advance(235)
  assert.equal(events.filter(s=>s==='attack').length,1)
  assert.equal(events.filter(s=>s==='hit').length,1)
  assert.equal(p.base.signature(),p.view.signature())
})

test('Dois clientes com atrasos diferentes convergem por 1800 passos, inclusive com poderes programados',t=>{
  const id=roster.length
  roster.push(fromDesign({...require('../guests.js')[1],id}))
  t.after(()=>roster.splice(id,1))
  const opts={ids:[0,id],seed:123}
  const real=new Round(opts)
  const peers=[0,1].map(side=>new Prediction(opts,side))
  const scheduled=new Map(),packets=[],delays=[4,13]
  const inputs=[[155,0,'R',2],[170,1,'L',1],[202,0,'',0],[208,1,'',0],
    [217,1,'D',4],[222,1,'L',1],[225,1,'Q',0],[246,0,'U',2],[270,0,'W',2],
    [312,0,'',0],[415,0,'D',4],[418,0,'R',2],[419,0,'Q',0],[425,1,'G',8],
    [452,1,'',0],[700,1,'D',4],[705,1,'R',2],[706,1,'W',0],[825,0,'A',1],
    [860,0,'',0],[1200,0,'Q',0],[1234,1,'W',0]]
  for(let frame=1;frame<=1800;frame++){
    for(const [at,side,key,bits] of inputs)if(at===frame){
      const time=frame+delays[side]+(frame%3)
      const edge=peers[side].local(bits,key,frame+delays[side])
      if(!scheduled.has(time))scheduled.set(time,[])
      scheduled.get(time).push({...edge,frame:time})
    }
    const edges=scheduled.get(frame)||[]
    real.step(edges)
    for(const edge of edges)packets.push({frame,edge})
    if(frame%6===0)packets.push({frame,check:real.signature()})
    for(const [i,p] of peers.entries()){
      for(const m of packets)if(m.frame+delays[i]===frame){
        if(m.edge)p.receive(m.edge)
        else{
          p.confirm(m.frame,()=>{})
          assert.equal(p.base.signature(),m.check)
        }
      }
      p.predict(frame+delays[i])
    }
  }
  for(const p of peers){
    p.confirm(1800,()=>{})
    assert.equal(p.pending.length,0)
    assert.equal(p.base.signature(),real.signature())
    assert.ok(p.rollbacks>0)
  }
})

test('WebSocket local confere origem e encaminha o comando antes do próximo resumo',{timeout:5000},async t=>{
  const db=openStore(':memory:')
  const server=create({db})
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const host='127.0.0.1:'+server.address().port
  const connect=(origin='http://'+host)=>new WebSocket('ws://'+host+'/online',{origin})
  const wrong=connect('https://invalid.example')
  const sockets=[wrong]
  t.after(async()=>{
    for(const ws of sockets)ws.terminate()
    await new Promise(resolve=>server.close(resolve))
    db.close()
  })
  const [error]=await once(wrong,'error')
  assert.match(error.message,/403/)
  const a=connect(),b=connect()
  sockets.push(a,b)
  const results=[]
  for(const ws of [a,b]){
    ws.on('open',()=>ws.send(JSON.stringify({type:'enter',fighter:2,protocol,action:'search'})))
    ws.on('message',raw=>{
      const m=JSON.parse(raw)
      if(m.type==='prepare')ws.send('{"type":"ready"}')
      if(m.type==='round'&&ws===b)ws.send(JSON.stringify({type:'input',serial:m.serial,key:'D',bits:4,seq:1}))
      if(m.type==='input'){results.push(m);ws.emit('received')}
    })
  }
  await Promise.all([once(a,'received'),once(b,'received')])
  assert.equal(results.length,2)
  assert.deepEqual(results[0],results[1])
  assert.equal(results[0].bits,4)
  assert.equal(db.prepare('SELECT count(*) n FROM run').get().n,0)
})

test('A beta exige HTTPS encaminhado e a origem do próprio jogo para abrir o canal',{timeout:5000},async t=>{
  const {host}=require('../server/beta.cjs')
  const db=openStore(':memory:')
  const server=create({db,production:true,webKey:null})
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const sockets=[]
  t.after(async()=>{
    for(const ws of sockets)ws.terminate()
    await new Promise(resolve=>server.close(resolve))
    db.close()
  })
  const connect=(proto,origin='https://'+host)=>{
    const ws=new WebSocket('ws://127.0.0.1:'+server.address().port+'/online',
      {origin,headers:{Host:host,'X-Forwarded-Proto':proto,'X-Briga-IP':'127.0.0.1'}})
    sockets.push(ws)
    return ws
  }
  for(const [proto,origin] of [['http'],['https','https://invalid.example']]){
    const [error]=await once(connect(proto,origin),'error')
    assert.match(error.message,/403/)
  }
  const ok=connect('https')
  await once(ok,'open')
  ok.send(JSON.stringify({type:'enter',protocol,action:'create',fighter:0}))
  const [raw]=await once(ok,'message')
  assert.equal(JSON.parse(raw).type,'joined')
  assert.equal(ok.extensions,'')
})

test('A sala vazia sai da busca, um cliente atrasado perde a vaga e não há previsão infinita',()=>{
  const {lobby,enter,step}=fixture()
  const a=enter(0)
  step(180*120+2)
  assert.equal(lobby.rooms.size,0)
  assert.match(a.reason,/tempo/)
  const b=enter(2),c=enter(3)
  lobby.message(c,{type:'ready'})
  step(31*120)
  assert.equal(lobby.rooms.size,0)
  assert.match(b.reason,/espera/)
  const p=new Prediction(config,1)
  p.predict(100000)
  assert.equal(p.view.frame,36)
})
