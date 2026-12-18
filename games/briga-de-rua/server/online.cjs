const {WebSocketServer,WebSocket}=require('ws')
const {randomInt}=require('node:crypto')
const {Venues,Duel}=require('../duel.js')
const {roster,fromDesign}=require('../combat.js')
const {ms,Round,protocol,valid}=require('../netcode.js')

const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const code=()=>Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join('')
const send=(client,packet)=>client.send(packet)
const both=(room,packet)=>room.clients.forEach(c=>send(c,packet))

// A room and its clock belong to this process. No per-frame database work.
class Lobby{
  constructor(find,now=()=>performance.now()){
    this.find=find
    this.rooms=new Map()
    this.now=now
  }
  close(room,reason){
    this.rooms.delete(room.code)
    for(const c of room.clients){
      c.room=null
      c.end(reason)
    }
  }
  leave(c){
    if(c.room)this.close(c.room,'O outro jogador saiu da sala.')
  }
  join(c,m){
    if(c.room||m.protocol!==protocol)return c.end('Atualize a página para jogar.')
    const id=m.fighter
    if(!Number.isSafeInteger(id)||id<0)return c.end('Lutador inválido.')
    const sheet=id>=6?this.find(id):null
    const fighter=sheet?fromDesign(sheet):id<6?roster[id]:null
    if(!fighter)return c.end('Escolha um lutador cadastrado.')
    let room
    if(m.action==='join'){
      room=this.rooms.get(m.code)
      if(!room||room.phase!=='waiting'||room.public)return c.end('Sala cheia ou indisponível. Confira o código.')
    }else if(m.action==='search'){
      room=Array.from(this.rooms.values()).find(r=>r.public&&r.phase==='waiting')
    }else if(m.action!=='create')return c.end('Opção inválida.')
    if(!room){
      if(this.rooms.size>=64)return c.end('Salas ocupadas. Tente de novo em instantes.')
      let key=code()
      while(this.rooms.has(key))key=code()
      const home=typeof m.arena==='string'&&/^casa-[1-9]\d{0,8}$/.test(m.arena)&&Number(m.arena.slice(5))
      const venue=Venues.all.find(v=>v.id===m.arena)?.id||
        (home>=6&&this.find(home)?m.arena:id>=6?'casa-'+id:Venues.homes[id].id)
      room={code:key,clients:[],phase:'waiting',public:m.action==='search',
        venue,created:this.now(),serial:0}
      this.rooms.set(key,room)
    }
    c.fighter=fighter
    c.side=room.clients.length
    c.room=room
    room.clients.push(c)
    send(c,{type:'joined',side:c.side,code:room.public?null:room.code})
    if(room.clients.length===2){
      room.ids=room.clients.map(p=>p.fighter.id)
      room.catalog=Object.fromEntries(room.clients.map(p=>[p.fighter.id,p.fighter]))
      this.prepare(room)
    }
  }
  prepare(r){
    r.phase='loading'
    r.deadline=this.now()+30000
    r.duel=new Duel('online',...r.ids,r.venue)
    r.clients.forEach(p=>p.ready=false)
    both(r,{type:'prepare',ids:r.ids,arena:r.venue})
  }
  start(r){
    r.phase='playing'
    r.duel.startRound()
    r.config={type:'round',ids:r.ids,arena:r.venue,seed:randomInt(0x100000000),
      round:r.duel.round,serial:++r.serial,score:[...r.duel.score]}
    r.sim=new Round(r.config,r.catalog)
    r.queue=[]
    r.sent=0
    r.clients.forEach(c=>c.seq=0)
    r.start=this.now()
    both(r,r.config)
  }
  advance(r,now){
    if(r.phase!=='playing')return
    const sim=r.sim
    const target=Math.floor((now-r.start)/ms)
    // Cap catch-up after host sleep or a stall. Never skip simulation steps.
    const limit=Math.min(sim.frame+36,target)
    if(target>limit)r.start+=(target-limit)*ms
    let effect=false
    while(sim.frame<limit){
      if(sim.step(r.queue).length)effect=true
      r.queue.length=0
      if(sim.fight.state==='result'){
        r.duel.finish(sim.fight.winner,0)
        r.phase=r.duel.winner===null?'between':'finished'
        r.deadline=now+(r.phase==='between'?450:45000)
        both(r,{type:'result',frame:sim.frame,score:[...r.duel.score],
          winner:r.duel.winner,roundWinner:sim.fight.winner})
        r.clients.forEach(c=>c.ready=false)
        return
      }
    }
    if(effect||sim.frame-r.sent>=6){
      const check=Math.floor(sim.frame/120)!==Math.floor(r.sent/120)
      r.sent=sim.frame
      both(r,{type:'tick',frame:sim.frame,check:check?sim.signature():undefined})
    }
  }
  message(c,m){
    if(!m||typeof m!=='object')return c.end('Mensagem inválida.')
    if(m.type==='ping'&&Number.isFinite(m.at))return send(c,{type:'pong',at:m.at})
    if(m.type==='enter')return this.join(c,m)
    const r=c.room
    if(!r)return c.end('Abra uma sala para jogar.')
    if(m.type==='leave')return this.leave(c)
    if(m.type==='ready'&&r.phase==='loading'){
      c.ready=true
      if(r.clients.every(p=>p.ready))this.start(r)
      return
    }
    if(m.type==='again'&&r.phase==='finished'){
      c.ready=true
      if(r.clients.every(p=>p.ready))this.prepare(r)
      else send(r.clients[1-c.side],{type:'offered'})
      return
    }
    if(m.type!=='input'||m.serial!==r.serial||r.phase!=='playing')return
    if(!valid(m,c.seq))return c.end('Comando inválido.')
    this.advance(r,this.now())
    if(r.phase!=='playing')return
    // Never accept the sender's side or frame. Relay immediately, even if
    // multiple press/release edges arrive in the same simulation step.
    const edge={type:'input',side:c.side,seq:++c.seq,bits:m.bits,key:m.key,frame:r.sim.frame+1}
    r.queue.push(edge)
    both(r,edge)
  }
  tick(){
    const now=this.now()
    for(const r of this.rooms.values()){
      try{
        if(now-r.created>15*60000||r.phase==='waiting'&&now-r.created>180000)
          this.close(r,'O tempo da sala acabou. Abra outra partida.')
        else if(r.phase==='playing')this.advance(r,now)
        else if(now>=r.deadline){
          if(r.phase==='between')this.start(r)
          else this.close(r,'Tempo de espera esgotado.')
        }
      }catch{this.close(r,'A luta foi interrompida. Tente novamente.')}
    }
  }
}

function attach(server,originFor,find){
  const wss=new WebSocketServer({noServer:true,perMessageDeflate:false,maxPayload:512})
  const lobby=new Lobby(find)
  const clients=new Set()
  let loop
  server.on('upgrade',(req,socket,head)=>{
    const origin=originFor(req)
    if(!origin||req.url!=='/online'||req.headers.origin!==origin||clients.size>=144||req.headers['sec-websocket-protocol']){
      return socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n')
    }
    socket.setNoDelay(true)
    wss.handleUpgrade(req,socket,head,ws=>{
      const c={
        seen:performance.now(),tokens:150,stamp:performance.now(),
        send(packet){
          if(ws.readyState!==WebSocket.OPEN)return
          if(ws.bufferedAmount>65536)return ws.terminate()
          ws.send(JSON.stringify(packet))
        },
        end(reason){
          if(ws.readyState!==WebSocket.OPEN)return
          c.send({type:'closed',reason})
          ws.close(1000)
        }
      }
      clients.add(c)
      loop??=setInterval(()=>lobby.tick(),Math.ceil(ms/2))
      ws.on('message',(data,binary)=>{
        if(ws.readyState!==WebSocket.OPEN)return
        const now=performance.now()
        c.tokens=Math.min(150,c.tokens+(now-c.stamp)*.09)-1
        c.stamp=now
        if(binary||c.tokens<0)return c.end('Muitos comandos. Tente novamente.')
        try{lobby.message(c,JSON.parse(data))}catch{c.end('Não foi possível iniciar a partida.')}
      })
      ws.on('pong',()=>c.seen=performance.now())
      const connected=performance.now()
      c.ping=()=>performance.now()-c.seen>14500||!c.room&&performance.now()-connected>8000?ws.terminate():ws.ping()
      ws.on('error',()=>ws.terminate())
      ws.on('close',()=>{
        clients.delete(c)
        lobby.leave(c)
        if(!clients.size){clearInterval(loop);loop=null}
      })
    })
  })
  const heartbeat=setInterval(()=>{for(const c of clients)c.ping()},6000).unref()
  server.on('close',()=>{clearInterval(heartbeat);clearInterval(loop);wss.close()})
}
module.exports={attach,Lobby}
