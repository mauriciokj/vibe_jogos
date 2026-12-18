/* Briga de Rua — deterministic combat, in seconds and stage units.
   The simulation never reads DOM, input devices, storage or rendering clocks. */
const Briga = (() => {
  const powers=typeof module!=='undefined'?require('./powers.js'):Powers
  const HP=160, BAR=4, EDGE=4.85, STEP=1/120
  const clamp=(n,a,b)=>Math.max(a,Math.min(n,b))
  // Keep the raw input history in screen coordinates. F/B are relative to
  // the facing direction when the player presses the horizontal key.
  const patterns=['DFQ','DBW','DDQ','DDW']
  const layout=face=>patterns.map(c=>c.replace('F',face>0?'R':'L').replace('B',face>0?'L':'R'))
  const combos=layout(1),mirrored=layout(-1)
  const arrows={D:'↓',L:'←',R:'→'}
  const labels=list=>list.map(combo=>[...combo].map(key=>arrows[key]||key).join(' '))
  const commands=labels(combos),reverseCommands=labels(mirrored)
  function commandFor(m,face){
    if(m.kind==='backThrow'&&face)return (face<0?'→':'←')+' + A'
    return m.index>=0&&face<0?reverseCommands[m.index]:m.command
  }
  const costs=[0,0,1,2]
  // Name, animation, damage, distance (or projectile speed), windup, duration.
  function move(name,kind,damage,range,start,duration,index=-1){
    return {name,kind,damage,range,start,duration,index,
      cost:costs[index]||0,command:commands[index],combo:combos[index],
      shot:['arrow','spirits','lightning','molotov','bola','lasso','bull','wave','shot','barrage','rocket','orb'].includes(kind)}
  }
  function basic(name,kind,key,height,damage,range,start,duration,crouch=false){
    return {...move(name,kind,damage,range,start,duration),command:key,height,crouch}
  }
  const punch=basic('Soco alto','punch','Q','high',7,1.63,.112,.325)
  const kick=basic('Chute alto','kick','W','high',11,1.92,.185,.515)
  const lowPunch=basic('Soco baixo','lowPunch','A','low',6,1.62,.127,.36)
  const lowKick=basic('Chute baixo','lowKick','S','low',9,1.84,.17,.465)
  const duckPunch=basic('Soco agachado','duckPunch','↓ + Q','low',6,1.61,.108,.34,true)
  const duckKick=basic('Chute agachado','duckKick','↓ + W','low',9,1.79,.18,.5,true)
  const backThrow=basic('Agarrão','backThrow','Trás + A','grab',14,1.62,.16,.53)
  const basics=[punch,kick,lowPunch,lowKick,duckPunch,duckKick,backThrow]
  // Each kick uses the same beat for the contact window and animation.
  const sequences={
    doubleKick:[7,7],
    spiral:[2,3,3,3,3,2,3,3,3,3],
    bandal:[6,6,7,7,8,11]
  }
  function kickBeat(m,t){
    const damage=sequences[m.kind]
    if(!damage)return null
    const phase=t*damage.length/m.duration
    const index=Math.min(damage.length-1,Math.floor(phase))
    const split=n=>Math.round(m.damage*n/damage.length)
    return {index,u:phase-index,damage:m.trail?split(index+1)-split(index):damage[index],last:index===damage.length-1}
  }
  const isLow=m=>m.height==='low'||['sweep','bola','grapple','quake'].includes(m.kind)
  const blocks=(p,m)=>p.guard&&m!==backThrow&&m.kind!=='spirits'&&(!isLow(m)||p.low)
  const smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u)}
  function fighter(id,name,style,city,color,speed,size,moves){
    return {id,name,style,city,color,speed,size,moves:moves.map((args,i)=>move(...args,i))}
  }
  const roster=[
    fighter(0,'Gaúcho','Pugilismo campeiro','Bagé • RS','#ff4435',3.54,1.04,[
      ['Boleadeira','bola',15,6.8,.41,.88],['Laçada','lasso',8,6.1,.53,1.02],
      ['Vento sul','wave',30,7.6,.24,.78],['Assobio do Boi','bull',49,8.4,.56,1.36]]),
    fighter(1,'Faísca','Kickboxing','São Paulo • SP','#ffc420',4.19,.96,[
      ['Curto-circuito','orb',13,9.3,.22,.68],['Raio Marcado','lightning',16,0,.34,.96],
      ['Sobrecarga','rush',28,1.9,.27,.73],['Tempestade elétrica','nova',45,3.64,.39,1.01]]),
    fighter(2,'Dendê','Capoeira','Salvador • BA','#36e88d',3.94,1,[
      ['Meia-lua','round',15,2.31,.23,.66],['Rasteira','sweep',16,2.15,.26,.76],
      ['Giro de Salvador','spin',29,2.26,.3,.91],['Furacão do Pelô','cyclone',47,2.98,.39,1.2]]),
    fighter(3,'Vulto','Fora da lei','Rio de Janeiro • RJ','#26caff',3.69,1,[
      ['Disparo','shot',13,12,.22,.76],['Molotov','molotov',15,0,.34,.91],
      ['Rajada de metralhadora','barrage',30,13,.23,1.03],['Bazuca','rocket',46,7.8,.43,1.23]]),
    fighter(4,'Naja','Taekwondo','Curitiba • PR','#c482ff',4.3,.95,[
      ['Giro Duplo','doubleKick',14,1.93,.225,.9],['Névoa roxa','wave',15,6.2,.31,.8],
      ['Espiral','spiral',28,1.86,.25,5],['Sequência de Bandal','bandal',45,2.04,.14,1.68]]),
    fighter(5,'Cauã','Huka-Huka','Manaus • AM','#ff8527',3.46,1.06,[
      ['Flecha de Luz','arrow',15,9.8,.32,.8],['Huka-Huka','grapple',19,1.65,.24,1.21],
      ['Chamado da Mata','spirits',31,0,.34,1.72],['Impacto sísmico','quake',50,5.4,.46,1.16]])
  ]
  // New sheets contain timed steps. Older sheets still refer to roster moves.
  // The slot sets the damage budget and meter cost.
  function fromDesign({id,name,city,design:d}){
    const templates=roster.slice(0,6).flatMap(f=>f.moves)
    const moves=[d.simple1,d.simple2,d.bar1,d.bar2].map((spec,i)=>{
      if(spec.steps?.some(step=>step.op==='refuse')){
        return {...move('Golpe perdido','refuse',0,0,.4,1.42,i),detail:'Gesto de não · sem dano'}
      }
      if(spec.steps){
        const sequence=powers.compile(spec,[15,15,30,45][i])
        return {...move(spec.name,'sequence',sequence.damage,sequence.range,sequence.start,sequence.duration,i),
          ...sequence,color:spec.color}
      }
      const base=templates.find(m=>m.kind===spec.kind)
      if(!base)throw Error('Técnica desconhecida')
      return {...move(spec.name,spec.kind,[15,15,30,45][i],base.range,base.start,base.duration,i),
        color:spec.color,trail:spec.trail}
    })
    const size={leve:.95,medio:1,pesado:1.065,volumoso:1.06}[d.build]
    const stance={boxe:3,capoeira:2,taekwondo:4,luta:5,kickboxing:1}[d.stance]
    return {id,name,city,design:d,style:d.style,stance,moves,color:d.accent,size,speed:3.85/size}
  }
  const tower=(id,wins)=>roster.map(x=>x.id).filter(i=>i!==id)
    .sort((a,b)=>(wins[a]||0)-(wins[b]||0)||a-b)
  const actor=(id,x)=>({id,x,y:0,vy:0,airVx:0,dx:0,face:x<0?1:-1,grabStep:0,hp:HP,meter:0,landed:0,guard:false,
    armed:null,rebuild:0,fall:null,lock:0,immunity:0,bound:0,low:false,walk:0,stun:0,flash:0,action:null,combo:0,chain:0,cool:0,queued:null,wait:0})
  const noInput={left:false,right:false,guard:false,down:false}

  const airborne=p=>p.y>0||p.vy>0
  // Momentum belongs to the jump, independently of the walk/attack animation.
  function jumpStep(p,dt,dir=0,speed=0){
    if(!airborne(p))return
    if(dir)p.airVx=dir*speed
    p.x+=p.airVx*dt
    p.vy-=23.1*dt
    p.y=Math.max(0,p.y+p.vy*dt)
    if(!p.y)p.airVx=p.vy=0
  }

  class Fight {
    constructor(player,enemy,mode='quick',stage=0,seed=1,catalog=roster){
      this.profiles=[catalog[player],catalog[enemy]]
      this.players=[actor(player,-1.94),actor(enemy,1.94)]
      this.state='intro'
      this.t=0
      this.clock=60
      this.age=0
      this.mode=mode
      this.stage=stage
      this.winner=null
      this.events=[]
      this.shots=[]
      this.visuals=[]
      this.grab=null
      this.buffers=this.players.map(()=>({seq:'',seqTime:0,seqFace:1}))
      this.stop=0
      this.aiTime=.46
      this.ai={}
      if(this.profiles.some(f=>f.moves.some(m=>m.programmed)))this.history=[]
      this.seed=seed
      this.target=0
      if(mode==='training')this.resetTraining()
    }
    resetTraining(){
      if(this.mode!=='training')return
      const [a,b]=this.players
      this.players=[actor(a.id,-.8),actor(b.id,.8)]
      if(this.history)this.history.length=0
      this.players[0].meter=a.meter
      this.shots=[]
      this.visuals=[]
      this.grab=null
      this.events=[]
      this.seq=''
      this.seqTime=this.stop=0
      this.age=0
      this.state='fight'
    }
    random(){this.seed=(1664525*this.seed+1013904223)>>>0;return this.seed/4294967296}
    emit(type,data={}){this.events.push({type,...data})}
    get seq(){return this.buffers[0].seq}
    set seq(value){this.buffers[0].seq=value}
    get seqTime(){return this.buffers[0].seqTime}
    set seqTime(value){this.buffers[0].seqTime=value}
    command(key,down,direction,i=0){
      if(this.state!=='fight')return
      const p=this.players[i],buffer=this.buffers[i]
      down??=p.low
      direction??=p.walk
      if(this.grab||p.fall||p.bound||p.lock)return
      if(key==='G'){buffer.seq='';buffer.seqTime=0;return}
      if(key==='U'&&!airborne(p)&&!p.action&&!p.stun&&!p.guard){
        p.vy=8.2
        p.airVx=direction*this.profiles[i].speed
        this.emit('jump',{i})
      }
      const direct=key==='A'||key==='S'
      if(!direct&&!['D','L','R','Q','W'].includes(key))return
      if(!direct){
        if(key==='L'||key==='R')buffer.seqFace=p.face
        buffer.seq=(buffer.seqTime>0?buffer.seq+key:key).slice(-3)
        buffer.seqTime=.83
        if(key!=='Q'&&key!=='W')return
      }
      const index=direct?-1:(buffer.seqFace<0?mirrored:combos).indexOf(buffer.seq)
      const fist=key==='Q'||key==='A'
      let m=fist?punch:kick
      const gap=(this.players[1-i].x-p.x)*p.face
      const grab=key==='A'&&!down&&!airborne(p)&&direction===-p.face&&gap>=0&&
        (gap<=backThrow.range||p.grabStep>0&&gap<=backThrow.range+.36)
      if(grab)m=backThrow
      else if(index>=0)m=this.profiles[i].moves[index]
      else if(!airborne(p)&&down)m=fist?duckPunch:duckKick
      else if(!airborne(p)&&direct)m=fist?lowPunch:lowKick
      buffer.seq=''
      if(p.meter<m.cost*BAR){
        this.emit('empty',{i,need:m.cost*BAR-p.meter})
        return
      }
      if(!this.start(i,m)){
        // Remember a complete input near the end of a recovery animation.
        p.queued=m
        p.wait=index>=0?.45:.14
      }
    }
    // The waiting period is independent from the ordinary action that a
    // successful hit interrupts. Only the response uses the attack timeline.
    respond(i,blocked,harm){
      const p=this.players[i],armed=p.armed
      if(!armed)return
      if(!p.hp){p.armed=null;return}
      const {m}=armed
      if(armed.signals){
        if(blocked!==undefined)return
      }else if(m.reaction.trigger==='block'?!blocked:blocked||harm<=0)return
      p.armed=p.fall=p.queued=null
      p.dx=p.airVx=p.vy=p.stun=p.wait=p.walk=p.bound=p.lock=0
      p.low=p.guard=false
      p.face=this.players[1-i].x>p.x?1:-1
      p.action={m,t:0,hits:0,fired:0,air:false}
      if(m.reaction.rebuild)p.rebuild=powers.rebuildTime
      powers.init(p.action,p,this.players[1-i],this.history,i)
      if(armed.signals)p.action.marker=armed.marker||armed.origin
      this.lastAction=p.action
      this.emit('trigger',{i,m})
    }
    start(i,m){
      const p=this.players[i]
      if(this.grab||p.fall||p.bound||p.rebuild||p.action||p.stun>0||m.reaction&&p.armed||p.meter<m.cost*BAR||this.state!=='fight')return false
      if(airborne(p)&&(m.index>=0||isLow(m)||m===backThrow))return false
      p.meter-=m.cost*BAR
      if(m.reaction){
        p.armed=powers.arm(m,p,this.players[1-i],this.history,i)
        p.queued=null
        this.emit('attack',{i,m})
        return true
      }
      p.action={m,t:0,hits:0,fired:0,air:airborne(p)}
      if(m.steps)powers.init(p.action,p,this.players[1-i],this.history,i)
      if(m===backThrow){
        // Recover just the last fraction of a step taken while pressing back.
        const gap=(this.players[1-i].x-p.x)*p.face
        p.action.reach=clamp(gap-backThrow.range+.01,0,.37)
      }
      p.grabStep=0
      this.lastAction=p.action
      p.guard=false
      p.low=!!m.crouch
      p.queued=null
      p.walk=0
      this.emit('attack',{i,m})
      if(m.cost===2&&m.kind!=='refuse')this.stop=.16
      return true
    }
    bot(dt){
      if(this.mode==='training'){
        if(this.target===5){
          const b=this.players[1]
          this.aiTime-=dt
          if(this.aiTime<=0&&!airborne(b)&&!b.action&&!b.stun&&!b.fall&&!b.bound&&!b.lock){
            b.vy=8.2
            this.aiTime=1.12
          }
        }
        if(this.target===4){
          const [a,b]=this.players,delta=a.x-b.x
          if(Math.abs(delta)>1.54)return {left:delta<0,right:delta>0}
          this.aiTime-=dt
          if(this.aiTime<=0&&this.start(1,punch))this.aiTime=1.75
        }
        return {guard:this.target===1||this.target===2,down:this.target===2||this.target===3}
      }
      const [target,p]=this.players
      if(p.bound||p.fall)return noInput
      const f=roster[p.id],dist=Math.abs(p.x-target.x)
      this.aiTime-=dt
      if(this.aiTime<=0){
        const r=this.random(),rank=Math.min(4,this.stage)
        this.aiTime=.26+this.random()*.33-.027*rank
        this.ai={}
        const incoming=this.shots.find(s=>s.i===0&&!s.spent&&Math.abs(p.x-s.x)<3.3)
        const danger=!!incoming
        if(incoming?.m.kind==='lightning'&&r<.36+rank*.04){
          const escape=p.x>EDGE-1?-1:p.x<-EDGE+1?1:-p.face
          this.ai[escape>0?'right':'left']=true
        }else if((danger||target.action&&dist<2.2)&&r<.28+rank*.065){
          this.ai.guard=true
          this.ai.down=isLow(incoming?.m||target.action?.m||punch)&&this.random()<.6+rank*.06
        }else if(dist>1.58 && (!p.action&&!p.stun)){
          const long=f.moves.find(m=>(m.shot||m.ranged)&&!m.cost)
          if(p.id===4&&p.meter>=BAR&&r>.63)this.start(1,f.moves[2])
          else if(p.id===5&&p.meter===2*BAR&&dist<f.moves[3].range&&r<.55)this.start(1,f.moves[3])
          else if(p.id===5&&p.meter>=BAR&&r>.73)this.start(1,f.moves[2])
          else if(long&&r<.2+rank*.021&&dist>2.35)this.start(1,long)
          else if(dist<3.2&&r>.87)this.start(1,f.moves[0])
          else {
            this.ai[p.face>0?'right':'left']=true
            if(danger&&r>.7&&p.y===0)p.vy=7.8
          }
        }else if(!p.action&&!p.stun){
          if(dist<=backThrow.range&&target.guard&&!target.low&&r<.42)this.start(1,backThrow)
          else if(r<.14)this.ai.guard=true
          else if(r>.94)this.ai[p.face>0?'left':'right']=true
          else{
            const meter=p.meter===2*BAR?3:p.meter>=BAR&&r>.63?2:-1
            const normal=target.low||r<.5?(r<.38?lowPunch:lowKick):r<.67?kick:punch
            this.start(1,meter>=0?f.moves[meter]:r<.34+rank*.04?f.moves[Math.floor(this.random()*2)]:normal)
          }
        }
      }
      return this.ai
    }
    hit(i,m,sign,damage=m.damage,last=true,contact=null){
      const a=this.players[i],b=this.players[1-i]
      if(b.fall||b.action?.hidden||b.rebuild)return
      const blocked=blocks(b,m)
      const spirits=m.kind==='spirits'
      const rapid=(!!sequences[m.kind]||!!contact?.squad)&&!last
      const caught=!blocked&&m.kind==='lasso'&&!b.bound
      const charged=!blocked&&!m.cost&&a.meter<2*BAR
      const harm=blocked?Math.floor(damage*(m.cost===2?.22:.11)):damage
      b.hp=Math.max(0,b.hp-harm)
      b.flash=.112
      b.dx=this.mode==='training'?0:sign*(rapid?.8:spirits?.93:blocked?1.45:m.kind==='barrage'?1.15:m.cost?8.5:m===punch?1.9:3.55)
      if(!blocked){
        b.action=null
        b.airVx=0
        b.stun=rapid?(m.kind==='bandal'?.29:.21):spirits?.09:m.kind==='barrage'?.19:m===punch?.19:m.cost?.49:.27
        a.landed++
        if(charged)a.meter++
        a.combo=a.chain>0?a.combo+1:1
        a.chain=.93
        b.combo=b.chain=0
      }
      if(caught){
        b.bound=5
        b.action=b.queued=null
        b.guard=b.low=false
        b.walk=b.wait=b.stun=b.vy=b.y=0
        this.buffers[1-i].seq='';this.buffers[1-i].seqTime=0
      }
      if(b.bound)b.dx=0
      const hitY=m.kind==='doubleKick'||m.kind==='spiral'?1.74:m.kind==='grapple'?.27:m.kind==='arrow'?1.66:m.kind==='molotov'?.37:m.kind==='bull'?1.09:m===lowPunch?1.03:m===duckPunch?.74:isLow(m)||m.kind==='wave'||m.kind==='quake'?.39:m.height==='high'?1.94:b.low?.87:1.49
      this.emit('hit',{i,m,blocked,harm,charged,caught,rapid,x:b.x-sign*.25,y:contact?.y??(m===backThrow?.28:b.y+hitY),combo:a.combo})
      if(contact&&!blocked)powers.impact(this,i,sign,contact)
      else if(!b.hp||!contact&&!blocked&&(m===backThrow||m.kind==='sweep'||m.kind==='bola'||m.kind==='grapple'||m.cost===2&&last)){
        this.fall(1-i,sign,m.cost===2,blocked?'':m.kind)
      }
      if(blocked||harm>0){
        if(a.armed?.signals)a.armed.signals[blocked?'foeBlocks':'dealt']++
        if(b.armed?.signals)b.armed.signals[blocked?'blocks':'taken']++
      }
      this.respond(1-i,blocked,harm)
      if(a.action?.air&&(m===punch||m===kick))return
      this.stop=m.kind==='spiral'?0:rapid?.021:blocked?.028:spirits?.022:m.kind==='grapple'?.105:m.cost===2?.154:m.kind==='barrage'?.018:.063
    }
    fall(i,sign,power=false,kind=''){
      const p=this.players[i]
      if(p.fall)return
      p.lock=0
      if(kind!=='backThrow')p.face=-sign
      p.vy=kind==='bull'?7.05:power?5.1:2.35
      // Ground contact depends on jump height. The body needs time to fold even on a sweep.
      const land=Math.max(.42,(p.vy+Math.sqrt(p.vy*p.vy+46.2*p.y))/23.1)
      p.fall={age:0,land,low:p.low,ground:false,kind}
      p.action=p.queued=null
      p.guard=p.low=false
      p.airVx=p.walk=p.stun=p.wait=0
      p.dx=p.bound?0:sign*(kind==='bull'?6.5:power?4.2:2.4)
      if(kind==='grapple'||kind==='backThrow'){
        // The shared animation has already taken the opponent to the ground.
        p.y=p.vy=p.dx=0
        p.fall.age=land
        p.fall.ground=true
        this.emit('land',{i,x:p.x-p.face*.38})
      }
    }
    hold(i){
      const a=this.players[i],b=this.players[1-i]
      const sign=a.face
      const anchor=clamp(b.x-sign*.92,-EDGE+(sign<0?1.57:0),EDGE-(sign>0?1.57:0))
      const back=a.action.m===backThrow
      this.grab={i,sign,anchor,from:a.x,to:b.x,age:0,pull:0,lift:0,turn:0,drop:0,back}
      if(back){
        // Make room for both bodies even if the thrower's back is at the edge.
        this.grab.anchor=sign*clamp(a.x*sign+.16,-EDGE+2.75,EDGE-1)
        this.grab.distance=(b.x-a.x)*sign
        this.grab.waist=1.1
        this.grab.phase=this.grab.angle=b.bound=0
      }
      a.action.grip=b.held=this.grab
      b.face=-sign
      b.action=b.queued=null
      b.guard=b.low=false
      a.dx=b.dx=b.walk=b.vy=b.wait=b.stun=0
      for(const b of this.buffers){b.seq='';b.seqTime=0}
      this.emit('grab',{i,m:a.action.m})
    }
    project(dt){
      const g=this.grab,{i,sign,anchor,from,to}=g
      const a=this.players[i],b=this.players[1-i]
      a.action.t+=dt
      g.age+=dt
      if(g.back)return this.projectBack(g,a,b)
      const u=g.age/.64
      g.pull=smooth(u/.25)
      g.lift=smooth((u-.21)/.43)
      g.turn=smooth((u-.27)/.73)
      g.drop=smooth((u-.63)/.37)
      a.x=from+(anchor-from)*g.pull
      b.x=to+(anchor+.92*sign-to)*g.pull+sign*(.13*g.lift+.52*g.drop)
      b.y=1.05*(g.lift-g.drop)
      if(u<1)return
      this.grab=b.held=null
      this.hit(i,a.action.m,sign)
    }
    projectBack(g,a,b){
      const u=g.phase=Math.min(1,g.age/1.08)
      g.pull=smooth(u/.22)
      g.turn=smooth((u-.7)/.3)
      // The sole lifts the pelvis until release. After release the pelvis
      // travels at constant horizontal speed and follows a parabolic arc.
      const travel=clamp((u-.2)/.8,0,1)
      const progress=(travel<.25?2*travel*travel:travel-.125)/.875
      const start=(g.to-g.from)*g.sign
      g.distance=start+(1-start)*g.pull-3.75*progress
      const push=clamp((u-.28)/.22,0,1),flight=Math.max(0,(u-.5)*2)
      g.waist=1.1+.06*g.pull+.45*push*push+4.22*flight-5.584*flight*flight
      g.angle=-.59*g.pull-4.20*travel**1.4
      a.x=g.from+(g.anchor-g.from)*smooth(u/.8)
      b.x=a.x+g.sign*g.distance
      b.y=Math.max(0,g.waist-1.1+.854*g.turn)
      if(u<1)return
      this.grab=b.held=null
      this.hit(g.i,backThrow,-g.sign)
      a.action=null
      a.face=-g.sign
    }
    fallStep(i,dt){
      const p=this.players[i],f=p.fall
      f.age+=dt
      p.vy-=23.1*dt
      p.y=Math.max(0,p.y+p.vy*dt)
      p.x=clamp(p.x+p.dx*dt,-EDGE,EDGE)
      if(!f.airborne||f.ground)p.dx*=Math.exp(-(f.ground?15:3.5)*dt)
      if(f.age>=f.land&&!f.ground){
        f.ground=true
        p.y=p.vy=0
        this.emit('land',{i,x:p.x-p.face*.38})
      }
      if(this.state==='fight'&&f.age>f.land+1.02){
        p.fall=null
        p.dx=0
        if(this.mode==='training'&&p.hp===0)p.hp=HP
      }
    }
    move(i,dt,input){
      const p=this.players[i],b=this.players[1-i]
      for(const k of ['wait','flash','chain','stun','cool','lock','immunity'])p[k]=Math.max(0,p[k]-dt)
      if(p.bound>0){
        p.bound=Math.max(0,p.bound-dt)
        if(p.bound<1e-8)p.bound=0
      }
      if(p.fall){this.fallStep(i,dt);return}
      if(p.bound||p.lock)return
      if(!p.action)p.face=b.x>p.x?1:-1
      if(p.queued&&p.wait>0)this.start(i,p.queued)
      if(!p.wait)p.queued=null
      const dir=Number(!!input.right)-Number(!!input.left)
      const jumping=airborne(p)
      jumpStep(p,dt,p.stun?0:dir,this.profiles[i].speed)
      const free=!p.stun&&!p.action
      p.guard=!!(free&&input.guard&&!p.y)
      p.low=!!(p.action?.m.crouch||free&&input.down&&!p.y)
      // An aerial attack can finish recovering while the player walks on landing.
      p.walk=(free||p.action?.air&&!p.stun)&&!p.guard&&!jumping?dir:0
      // Allow the two fingers to arrive a few frames apart at close range.
      p.grabStep=free&&p.walk===-p.face&&!p.low?(Math.abs(b.x-p.x)<=backThrow.range?.1:Math.max(0,p.grabStep-dt)):0
      p.x+=dt*(p.dx+p.walk*this.profiles[i].speed*(p.low?.42:1))
      p.dx*=Math.exp(-9*dt)
      if(!p.action)return
      const a=p.action, m=a.m
      a.t+=dt
      if(m.steps)powers.geometry(this,i,dt,EDGE)
      if(m.kind==='spiral')p.x+=p.face*dt*2.26
      if(m.kind==='bandal'||m.kind==='doubleKick'){
        const gap=(b.x-p.x)*p.face
        if(gap>1.22)p.x+=p.face*dt*(m.kind==='bandal'?1.32:.8)
      }
      if(m===backThrow)p.x+=p.face*a.reach*(smooth(a.t/m.start)-smooth((a.t-dt)/m.start))
      const ratio=a.t/m.start
      if(!a.air&&ratio>=.2&&ratio<1.1){
        const shift={rush:m.cost?4.2:1.84,spin:1.52,cyclone:2.47,grapple:.24,round:.33,punch:.052}[m.kind]||0
        p.x+=p.face*shift*dt/(.9*m.start)
      }
      if(a.t>=m.duration-1e-9){
        if(this.mode==='training'&&m.programmed&&!m.damage&&!a.hits&&m.steps.some(s=>s.script?.moves)){
          this.emit('maneuver',{i,m})
        }
        if(this.mode==='training'&&m.kind!=='refuse'&&(!m.steps||m.damage)&&!a.hits&&!this.shots.some(s=>s.action===a)&&!a.missed){
          const reason=b.fall?'Espere o alvo levantar':b.low&&(m.height==='high'||m===backThrow)?'O alvo se abaixou':m===backThrow?'Chegue mais perto':m.programmed?'Sem contato · confira a condição':'Fora de alcance'
          this.emit('miss',{i,m,reason})
        }
        p.action=null
        p.low=!!(input.down&&!p.y)
      }
    }
    strike(i){
      const p=this.players[i],b=this.players[1-i]
      if(!p.action)return
      const a=p.action,{m,t}=a
      if(m.kind==='refuse'||m.reaction&&!a.t)return
      if(m.steps)return powers.strike(this,i)
      if(b.action?.hidden||b.rebuild)return
      const beat=kickBeat(m,t)
      if(beat){
        const gap=(b.x-p.x)*p.face
        if(beat.u<.47||beat.u>.68||a.lastKick===beat.index||b.fall||gap<0||gap>m.range||b.y>1.05)return
        a.lastKick=beat.index
        a.hits++
        this.hit(i,m,p.face,beat.damage,beat.last)
        return
      }
      if(t<m.start)return
      if(m.shot){
        const n=m.kind==='barrage'?5:1
        if(a.fired<n&&t>=m.start+a.fired*.102){
          a.fired++
          // For the bull x is the leading edge of the charge, coming from behind the caller.
          const y={arrow:1.66,wave:.52,bola:.32,lasso:1.48,bull:.95}[m.kind]??(p.id===3?1.61:1.45)
          const offset=m.kind==='bull'?-4.75:m.kind==='arrow'?.98:.68
          const origin=p.x+p.face*offset
          const arc=m.kind==='molotov'||m.kind==='lightning'?{origin,goal:b.x,lit:false}:{}
          this.shots.push({i,m,action:a,x:origin,y,age:0,spent:false,...arc,
            sign:p.face,v:p.face*m.range,damage:m.damage/n,last:a.fired===n})
          this.emit('fire',{i,m})
        }
      }else if(!b.fall&&!a.hits&&t<m.start+.145){
        const d=(b.x-p.x)*p.face
        if(m.kind==='quake'?Math.abs(d)>m.range:d>m.range||d<-.35)return
        if(m===backThrow){
          if(b.low||airborne(b)||d<0||this.clock<=0)return
          a.hits++
          this.hold(i)
          return
        }
        if(isLow(m)&&b.y>(m.kind==='quake'?.6:m.kind==='grapple'?0:m===lowPunch?.75:m===duckPunch?.5:.23))return
        if(Math.abs(p.y-b.y)>1.02&&m.kind!=='cyclone')return
        if(m.height==='high'&&b.low&&!p.y)return
        a.hits++
        if(m.kind==='grapple'&&!blocks(b,m)&&this.clock>0)this.hold(i)
        else this.hit(i,m,d<0?-p.face:p.face)
      }
    }
    travel(s,dt){
      s.x+=dt*s.v
      s.age+=dt
      const k=s.m.kind,b=this.players[1-s.i],bull=k==='bull'
      if(k==='spirits'){
        s.x=b.x
        s.y=b.y+(b.low?.86:1.35)
        const pulse=s.pulse||0
        if(pulse<5&&s.age>=.24+.22*pulse){
          s.pulse=pulse+1
          if(!b.fall){
            const damage=Math.floor(s.damage*(pulse+1)/5)-Math.floor(s.damage*pulse/5)
            s.action.hits++
            this.hit(s.i,s.m,s.sign,damage,pulse===4)
          }
        }
        return s.age<1.36
      }
      if(k==='lightning'){
        // Sampled once on release. The ground marker and collision use the same coordinate.
        s.x=s.goal
        s.y=.04
        if(!s.spent&&s.age>=.65){
          s.spent=true
          this.emit('thunder',{i:s.i,x:s.goal})
          if(!b.fall&&Math.abs(b.x-s.goal)<=.68){
            s.action.hits++
            this.hit(s.i,s.m,s.sign,s.damage)
          }else if(this.mode==='training'&&this.lastAction===s.action){
            this.emit('miss',{i:s.i,m:s.m,reason:'O alvo saiu da marca'})
          }
        }
        return s.age<.91
      }
      if(k==='molotov'){
        // One zone per cast. It can catch someone entering it after the initial splash.
        const u=Math.min(1,s.age/.64)
        s.x=s.origin+(s.goal-s.origin)*u
        s.y=1.92*(1-u)+4.58*u*(1-u)
        if(u<1)return true
        if(!s.lit){s.lit=true;this.emit('ignite',{i:s.i,m:s.m,x:s.x})}
        if(!s.spent&&!b.fall&&Math.abs(b.x-s.x)<.88&&b.y<.56){
          s.spent=true
          s.impact=s.age
          s.action.hits++
          this.hit(s.i,s.m,s.sign,s.damage)
        }
        if(s.spent)return s.age-s.impact<.51
        if(s.age<2.85)return true
        if(this.mode==='training'&&this.lastAction===s.action){
          this.emit('miss',{i:s.i,m:s.m,reason:'O alvo escapou'})
        }
        return false
      }
      if(bull&&!s.spent&&Math.floor(s.age*8)!==Math.floor((s.age-dt)*8))this.emit('hoof')
      const r=k==='rocket'?.46:k==='lasso'?.08:k==='arrow'?.1:.19
      const within=Math.abs(b.x-s.x)<.35+r
      const evaded=k==='arrow'?b.low&&!b.guard||b.y>1.2:k==='lasso'?(b.y>.72||b.low&&!b.guard):
        b.y>=s.y+r||b.y+(b.low?1.14:2.33)<=s.y-r
      if(!s.spent&&!b.fall&&within&&!evaded){
        s.action.hits++
        this.hit(s.i,s.m,s.sign,s.damage,s.last)
        if(!bull)return false
        s.spent=true
        s.impact=s.age
      }
      const inside=s.sign*s.x<EDGE+(bull?7:1)
      if(!inside&&this.mode==='training'&&!s.action.hits&&s.action===this.lastAction){
          s.action.missed=true
        this.emit('miss',{i:s.i,m:s.m,reason:'O alvo escapou'})
      }
      return inside
    }
    step(dt,input=noInput,second=noInput){
      if(this.stop>0){this.stop=Math.max(0,this.stop-dt);return}
      if(this.visuals.length)this.visuals=this.visuals.filter(v=>(v.age+=dt)<v.s.duration)
      this.age+=dt
      for(const [i,p] of this.players.entries()){
        if(p.rebuild>0)p.rebuild=Math.max(0,p.rebuild-dt)
        if(p.armed&&this.state==='fight'&&(p.armed.left-=dt)<=1e-8){
          const {m}=p.armed
          p.armed=null
          this.emit('miss',{i,m,reason:'Janela encerrada'})
        }
      }
      if(this.state==='intro'){
        if(this.age>1.18){this.state='fight';this.age=0}
        return
      }
      if(this.state==='ko'){
        this.shots=this.shots.filter(s=>this.travel(s,dt))
        for(const [i,p] of this.players.entries()){
          p.flash=Math.max(0,p.flash-dt)
          if(p.fall)this.fallStep(i,dt)
          else{
            jumpStep(p,dt)
            p.x=clamp(p.x,-EDGE,EDGE)
          }
        }
        if(this.age>1.82){this.state='result';this.emit('result',{winner:this.winner})}
        return
      }
      if(this.state!=='fight')return
      if(this.history)powers.remember(this)
      this.t+=dt
      // Resolve the short paired throw as one action. Other attacks and
      // the round clock resume once the victim touches down.
      if(this.grab){
        this.project(dt)
        if(this.grab)return
      }else this.exchange(dt,input,second)
      if(!this.grab){
        for(const [i,p] of this.players.entries()){
          if(p.armed?.signals&&p.hp&&powers.watch(p,this.players[1-i],dt,EDGE))this.respond(i)
        }
      }
      const [p,q]=this.players
      if(this.mode==='training')return
      if(!p.hp||!q.hp||this.clock<=0){
        this.winner=p.hp===q.hp?-1:p.hp>q.hp?0:1
        for(const p of this.players){
          p.action=p.armed=null;p.guard=p.low=false;p.walk=p.stun=p.bound=p.lock=0
        }
        this.state='ko'
        this.age=0
        this.shots=this.shots.filter(s=>s.m.kind==='bull'&&s.spent)
        this.emit('ko',{winner:this.winner})
      }
    }
    exchange(dt,input,second){
      if(this.mode!=='training')this.clock=Math.max(0,this.clock-dt)
      for(const b of this.buffers){
        b.seqTime-=dt
        if(b.seqTime<=0)b.seq=''
      }
      const [p,q]=this.players
      const oldGap=Math.abs(q.x-p.x)
      this.move(0,dt,input)
      this.move(1,dt,this.mode==='online'?second:this.bot(dt))
      // A forward air strike keeps its side of the opponent. Reopen the
      // spacing gradually instead of snapping both bodies apart on descent.
      const height=Math.abs(p.y-q.y)
      const flying=p.action?.air&&p.y>0||q.action?.air&&q.y>0
      let spacing=1.13
      if(p.action?.through||q.action?.through||p.action?.hidden||q.action?.hidden)spacing=0
      else if(flying)spacing-=.31*smooth(height/1.42)
      else if(height>=1.07)spacing=0
      // Continue resolving any overlap on the landing frame, too.
      spacing=Math.min(spacing,oldGap+2.8*dt)
      if(!p.fall&&!q.fall&&Math.abs(q.x-p.x)<spacing){
        const half=spacing/2
        const mid=clamp((p.x+q.x)/2,-EDGE+half,EDGE-half)
        const s=p.x<q.x?1:-1
        if(p.bound)q.x=p.x+spacing*s
        else if(q.bound)p.x=q.x-spacing*s
        else{p.x=mid-half*s;q.x=mid+half*s}
      }
      for(const a of this.players)a.x=clamp(a.x,-EDGE,EDGE)
      this.strike(0)
      if(!this.grab)this.strike(1)
      if(!this.grab)this.shots=this.shots.filter(s=>this.travel(s,dt))
    }
  }
  return {rebuildTime:powers.rebuildTime,roster,fromDesign,basics,Fight,commands,commandFor,combos,tower,HP,BAR,STEP,clamp,kickBeat}
})()
if(typeof module!=='undefined')module.exports=Briga
