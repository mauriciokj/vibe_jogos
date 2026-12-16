/* Briga de Rua — deterministic combat, in seconds and stage units.
   The simulation never reads DOM, input devices, storage or rendering clocks. */
const Briga = (() => {
  const HP=160, BAR=4, EDGE=4.85, STEP=1/120
  const clamp=(n,a,b)=>Math.max(a,Math.min(n,b))
  const combos=['DRQ','DLW','DDQ','DDW']
  const arrows={D:'↓',L:'←',R:'→'}
  const commands=combos.map(combo=>[...combo].map(key=>arrows[key]||key).join(' '))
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
  const basics=[punch,kick,lowPunch,lowKick,duckPunch,duckKick]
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
    return {index,u:phase-index,damage:damage[index],last:index===damage.length-1}
  }
  const isLow=m=>m.height==='low'||['sweep','bola','grapple','quake'].includes(m.kind)
  const blocks=(p,m)=>p.guard&&m.kind!=='spirits'&&(!isLow(m)||p.low)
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
  const tower=(id,wins)=>roster.map(x=>x.id).filter(i=>i!==id)
    .sort((a,b)=>(wins[a]||0)-(wins[b]||0)||a-b)
  const actor=(id,x)=>({id,x,y:0,vy:0,dx:0,face:x<0?1:-1,hp:HP,meter:0,landed:0,guard:false,
    fall:null,bound:0,low:false,walk:0,stun:0,flash:0,action:null,combo:0,chain:0,cool:0,queued:null,wait:0})
  const noInput={left:false,right:false,guard:false,down:false}

  class Fight {
    constructor(player,enemy,mode='quick',stage=0,seed=1){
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
      this.grab=null
      this.seq=''
      this.seqTime=0
      this.stop=0
      this.aiTime=.46
      this.ai={}
      this.seed=seed
      this.target=0
      if(mode==='training')this.resetTraining()
    }
    resetTraining(){
      if(this.mode!=='training')return
      const [a,b]=this.players
      this.players=[actor(a.id,-.8),actor(b.id,.8)]
      this.players[0].meter=a.meter
      this.shots=[]
      this.grab=null
      this.events=[]
      this.seq=''
      this.seqTime=this.stop=0
      this.age=0
      this.state='fight'
    }
    random(){this.seed=(1664525*this.seed+1013904223)>>>0;return this.seed/4294967296}
    emit(type,data={}){this.events.push({type,...data})}
    command(key,down=this.players[0].low){
      if(this.state!=='fight')return
      const p=this.players[0]
      if(this.grab||p.fall||p.bound)return
      if(key==='G'){this.seq='';this.seqTime=0;return}
      if(key==='U'&&p.y===0&&!p.action&&!p.stun&&!p.guard){p.vy=8.2;this.emit('jump')}
      const direct=key==='A'||key==='S'
      if(!direct&&!['D','L','R','Q','W'].includes(key))return
      if(!direct){
        this.seq=(this.seqTime>0?this.seq+key:key).slice(-3)
        this.seqTime=.83
        if(key!=='Q'&&key!=='W')return
      }
      const index=direct?-1:combos.indexOf(this.seq)
      const fist=key==='Q'||key==='A'
      let m=fist?punch:kick
      if(index>=0)m=roster[p.id].moves[index]
      else if(!p.y&&down)m=fist?duckPunch:duckKick
      else if(!p.y&&direct)m=fist?lowPunch:lowKick
      this.seq=''
      if(p.meter<m.cost*BAR){
        this.emit('empty',{need:m.cost*BAR-p.meter})
        return
      }
      if(!this.start(0,m)){
        // Remember a complete input near the end of a recovery animation.
        p.queued=m
        p.wait=index>=0?.45:.14
      }
    }
    start(i,m){
      const p=this.players[i]
      if(this.grab||p.fall||p.bound||p.action||p.stun>0||p.meter<m.cost*BAR||this.state!=='fight')return false
      if(p.y>0&&(m.index>=0||isLow(m)))return false
      p.meter-=m.cost*BAR
      p.action={m,t:0,hits:0,fired:0}
      this.lastAction=p.action
      p.guard=false
      p.low=!!m.crouch
      p.queued=null
      p.walk=0
      this.emit('attack',{i,m})
      if(m.cost===2)this.stop=.16
      return true
    }
    bot(dt){
      if(this.mode==='training'){
        return {guard:this.target===1||this.target===2,down:this.target===2||this.target===3}
      }
      const [target,p]=this.players
      if(p.bound||p.fall)return noInput
      const f=roster[p.id],dist=Math.abs(p.x-target.x)
      this.aiTime-=dt
      if(this.aiTime<=0){
        const r=this.random(),rank=this.stage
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
          const long=f.moves.find(m=>m.shot&&!m.cost)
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
          if(r<.14)this.ai.guard=true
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
    hit(i,m,sign,damage=m.damage,last=true){
      const a=this.players[i],b=this.players[1-i]
      if(b.fall)return
      const blocked=blocks(b,m)
      const spirits=m.kind==='spirits'
      const rapid=!!sequences[m.kind]&&!last
      const caught=!blocked&&m.kind==='lasso'&&!b.bound
      const charged=!blocked&&!m.cost&&a.meter<2*BAR
      const harm=blocked?Math.floor(damage*(m.cost===2?.22:.11)):damage
      b.hp=Math.max(0,b.hp-harm)
      b.flash=.112
      b.dx=this.mode==='training'?0:sign*(rapid?.8:spirits?.93:blocked?1.45:m.kind==='barrage'?1.15:m.cost?8.5:m===punch?1.9:3.55)
      if(!blocked){
        b.action=null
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
        if(i===1){this.seq='';this.seqTime=0}
      }
      if(b.bound)b.dx=0
      const hitY=m.kind==='doubleKick'||m.kind==='spiral'?1.74:m.kind==='grapple'?.27:m.kind==='arrow'?1.66:m.kind==='molotov'?.37:m.kind==='bull'?1.09:m===lowPunch?1.03:m===duckPunch?.74:isLow(m)||m.kind==='wave'||m.kind==='quake'?.39:m.height==='high'?1.94:b.low?.87:1.49
      this.emit('hit',{i,m,blocked,harm,charged,caught,rapid,x:b.x-sign*.25,y:b.y+hitY,combo:a.combo})
      if(!b.hp||!blocked&&(m.kind==='sweep'||m.kind==='bola'||m.kind==='grapple'||m.cost===2&&last)){
        this.fall(1-i,sign,m.cost===2,blocked?'':m.kind)
      }
      this.stop=m.kind==='spiral'?0:rapid?.021:blocked?.028:spirits?.022:m.kind==='grapple'?.105:m.cost===2?.154:m.kind==='barrage'?.018:.063
    }
    fall(i,sign,power=false,kind=''){
      const p=this.players[i]
      if(p.fall)return
      p.face=-sign
      p.vy=kind==='bull'?7.05:power?5.1:2.35
      // Ground contact depends on jump height. The body needs time to fold even on a sweep.
      const land=Math.max(.42,(p.vy+Math.sqrt(p.vy*p.vy+46.2*p.y))/23.1)
      p.fall={age:0,land,low:p.low,ground:false,kind}
      p.action=p.queued=null
      p.guard=p.low=false
      p.walk=p.stun=p.wait=0
      p.dx=p.bound?0:sign*(kind==='bull'?6.5:power?4.2:2.4)
      if(kind==='grapple'){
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
      this.grab={i,sign,anchor,from:a.x,to:b.x,age:0,pull:0,lift:0,turn:0,drop:0}
      a.action.grip=b.held=this.grab
      b.face=-sign
      b.action=b.queued=null
      b.guard=b.low=false
      a.dx=b.dx=b.walk=b.vy=b.wait=b.stun=0
      this.seq=''
      this.seqTime=0
      this.emit('grab',{i,m:a.action.m})
    }
    project(dt){
      const g=this.grab,{i,sign,anchor,from,to}=g
      const a=this.players[i],b=this.players[1-i]
      a.action.t+=dt
      g.age+=dt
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
    fallStep(i,dt){
      const p=this.players[i],f=p.fall
      f.age+=dt
      p.vy-=23.1*dt
      p.y=Math.max(0,p.y+p.vy*dt)
      p.x=clamp(p.x+p.dx*dt,-EDGE,EDGE)
      p.dx*=Math.exp(-(f.ground?15:3.5)*dt)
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
      for(const k of ['wait','flash','chain','stun','cool'])p[k]=Math.max(0,p[k]-dt)
      if(p.bound>0){
        p.bound=Math.max(0,p.bound-dt)
        if(p.bound<1e-8)p.bound=0
      }
      if(p.fall){this.fallStep(i,dt);return}
      if(p.bound)return
      if(!p.action)p.face=b.x>p.x?1:-1
      if(p.queued&&p.wait>0)this.start(i,p.queued)
      if(!p.wait)p.queued=null
      p.vy-=23.1*dt
      p.y=Math.max(0,p.y+p.vy*dt)
      if(!p.y)p.vy=0
      const free=!p.stun&&!p.action
      p.guard=!!(free&&input.guard&&!p.y)
      p.low=!!(p.action?.m.crouch||free&&input.down&&!p.y)
      p.walk=free&&!p.guard?(+!!input.right)-(+!!input.left):0
      p.x+=dt*(p.dx+p.walk*roster[p.id].speed*(p.low?.42:1))
      p.dx*=Math.exp(-9*dt)
      if(!p.action)return
      const a=p.action, m=a.m
      a.t+=dt
      if(m.kind==='spiral')p.x+=p.face*dt*2.26
      if(m.kind==='bandal'||m.kind==='doubleKick'){
        const gap=(b.x-p.x)*p.face
        if(gap>1.22)p.x+=p.face*dt*(m.kind==='bandal'?1.32:.8)
      }
      const ratio=a.t/m.start
      if(ratio>=.2&&ratio<1.1){
        const shift={rush:m.cost?4.2:1.84,spin:1.52,cyclone:2.47,grapple:.24,round:.33,punch:.052}[m.kind]||0
        p.x+=p.face*shift*dt/(.9*m.start)
      }
      if(a.t>=m.duration-1e-9){
        if(this.mode==='training'&&!a.hits&&!this.shots.some(s=>s.action===a)&&!a.missed){
          const reason=b.fall?'Espere o alvo levantar':b.low&&m.height==='high'?'O alvo se abaixou':'Fora de alcance'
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
            sign:p.face,v:p.face*m.range,damage:m.damage/n})
          this.emit('fire',{i,m})
        }
      }else if(!b.fall&&!a.hits&&t<m.start+.145){
        const d=(b.x-p.x)*p.face
        if(m.kind==='quake'?Math.abs(d)>m.range:d>m.range||d<-.35)return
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
            this.hit(s.i,s.m,s.sign,damage)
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
        this.hit(s.i,s.m,s.sign,s.damage)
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
    step(dt,input=noInput){
      if(this.stop>0){this.stop=Math.max(0,this.stop-dt);return}
      this.age+=dt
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
            p.vy-=23.1*dt
            p.y=Math.max(0,p.y+p.vy*dt)
          }
        }
        if(this.age>1.82){this.state='result';this.emit('result',{winner:this.winner})}
        return
      }
      if(this.state!=='fight')return
      this.t+=dt
      // Resolve the short paired throw as one action. Other attacks and
      // the round clock resume once the victim touches down.
      if(this.grab){
        this.project(dt)
        if(this.grab)return
      }else this.exchange(dt,input)
      const [p,q]=this.players
      if(this.mode==='training')return
      if(!p.hp||!q.hp||this.clock<=0){
        this.winner=p.hp===q.hp?-1:p.hp>q.hp?0:1
        for(const p of this.players){
          p.action=null;p.guard=p.low=false;p.walk=p.stun=p.bound=0
        }
        this.state='ko'
        this.age=0
        this.shots=this.shots.filter(s=>s.m.kind==='bull'&&s.spent)
        this.emit('ko',{winner:this.winner})
      }
    }
    exchange(dt,input){
      if(this.mode!=='training')this.clock=Math.max(0,this.clock-dt)
      this.seqTime-=dt
      if(this.seqTime<=0)this.seq=''
      this.move(0,dt,input)
      this.move(1,dt,this.bot(dt))
      const [p,q]=this.players
      if(!p.fall&&!q.fall&&Math.abs(q.x-p.x)<1.13&&Math.abs(p.y-q.y)<1.07){
        const mid=clamp((p.x+q.x)/2,-EDGE+.565,EDGE-.565)
        const s=p.x<q.x?1:-1
        if(p.bound)q.x=p.x+1.13*s
        else if(q.bound)p.x=q.x-1.13*s
        else{p.x=mid-.565*s;q.x=mid+.565*s}
      }
      for(const a of this.players)a.x=clamp(a.x,-EDGE,EDGE)
      this.strike(0)
      if(!this.grab)this.strike(1)
      if(!this.grab)this.shots=this.shots.filter(s=>this.travel(s,dt))
    }
  }
  return {roster,basics,Fight,commands,combos,tower,HP,BAR,STEP,clamp,kickBeat}
})()
if(typeof module!=='undefined')module.exports=Briga
