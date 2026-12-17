// A move is an ordered set of timed tracks. The server only accepts these data
// instructions. The simulation owns the clock, damage budget and collisions.
const Powers=(()=>{
  const programs=typeof module!=='undefined'?require('./programs.js'):MovePrograms
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
  const unit=x=>clamp(x,0,1)
  const smooth=x=>unit(x)**2*(3-2*unit(x))
  const end=s=>s.at+s.duration
  const rebuildTime=1.18
  const attacks=s=>s.op==='squad'||s.op==='hit'||s.op==='program'&&s.script.contact||s.op==='projectile'&&(s.weight||s.hold||s.lift||s.fall||s.push!=='none')
  const cosmetic=s=>s.op==='effect'||s.op==='draw'
  function describe(steps){
    const details=[]
    for(const s of steps){
      if(s.op==='squad')details.push(s.count+(s.shape==='robot'?' robôs · ':' objetos · ')+(s.count*s.rounds)+' ataques')
      if(s.op==='program')details.push(s.label)
      if(s.op==='projectile')details.push(s.to==='feet'?'Bomba no chão':s.fx==='smoke'?'Bomba de fumaça':
        ({shard:'Cristal',star:'Estrela',orb:'Esfera',blade:'Lâmina',bomb:'Bomba'})[s.shape])
      if(s.op==='clone')details.push(s.side==='behind'?'Clone atrás do rival':'Clone')
      if(s.op==='blink')details.push(s.side==='behind'?'Reaparece atrás':s.side==='origin'?'Volta ao início':'Teleporte')
      if(s.op==='curl')details.push('Bola '+(s.scale>=1.4?'gigante ':'')+'em rotação')
      if(s.op==='pose'){
        const move={uppercut:'Uppercut',kick:'Chute',punch:'Soco',stomp:'Impacto no chão'}[s.pose]
        if(move)details.push(move)
      }
      if(s.op==='move'&&s.through)details.push('Atravessa o rival')
      if(s.lift)details.push(s.push==='toward'?'Lança até você':'Lança para cima')
      else if(s.fall)details.push('Derruba')
      else if(s.hold)details.push('Imobiliza '+String(s.hold).replace('.',',')+' s')
    }
    return [...new Set(details)].join(' · ')||'Técnica autoral'
  }
  function compile(spec,budget){
    const gate=spec.steps.find(s=>s.op==='react'||s.op==='watch')
    const reaction=gate?.op==='watch'?{...gate,script:programs.compile(gate.code,false,'watch')}:gate
    const steps=spec.steps.filter(s=>s!==gate).map(s=>s.op==='pattern'?{...s,op:'program',pattern:true}:{...s}).sort((a,b)=>a.at-b.at)
    const custom=steps.filter(s=>s.op==='program'||s.op==='squad')
    for(const s of custom)s.script=programs.compile(s.code,s.op==='squad',s.pattern?'pattern':'')
    const contacts=steps.filter(attacks)
    const total=contacts.reduce((v,s)=>v+s.weight,0)
    let n=0
    for(const s of contacts){
      s.damage=total?Math.round(budget*(n+s.weight)/total)-Math.round(budget*n/total):0
      n+=s.weight
    }
    const duration=Math.max(reaction?.rebuild?rebuildTime:.32,...steps.map(s=>cosmetic(s)?s.at:end(s)))+.115
    const start=Math.max(.08,contacts[0]?.at??.16)
    const ranged=custom.length>0||steps.some(s=>['blink','clone','projectile','squad'].includes(s.op)||s.anchor==='enemy')
    const detail=reaction?.op==='watch'?reaction.label+' · '+reaction.duration+' s':reaction?((reaction.trigger==='damage'?'Ao sofrer dano':'Ao defender')+' em até '+reaction.duration+' s'+(reaction.rebuild?' · Remontagem':'')):describe(steps)
    return {steps,start,duration,reaction,programmed:!!custom.length||!!reaction,damage:total?budget:0,detail,ranged,
      range:ranged?10:Math.max(1.2,...steps.map(s=>s.op==='move'?Math.abs(s.distance)+1.2:s.op==='hit'?s.radius+s.x:0))}
  }
  // Keep the last 2.5 seconds of positions only in fights that can read them.
  function remember(fight){
    const [p,q]=fight.players,h=fight.history
    h.push([p.x,p.y,q.x,q.y])
    if(h.length>301)h.shift()
  }
  function init(a,p,b,history,index){
    a.origin={x:p.x,y:p.y,face:p.face}
    a.track=a.m.steps.map(s=>({s}))
    if(!a.m.programmed)return
    const {face,x}=p,frames=history.slice()
    frames.push(index?[b.x,b.y,p.x,p.y]:[p.x,p.y,b.x,b.y])
    a.past=(name,seconds)=>{
      const frame=frames[frames.length-1-Math.round(clamp(seconds,0,2.5)*120)]
        ??frames[0]
      const k=(name.startsWith('foe')?1-index:index)*2
      return name.endsWith('X')?(frame[k]-x)*face:frame[k+1]
    }
  }
  // All x values are relative to the original position and facing direction.
  // Only the attacker and its own effect can be positioned by a program.
  function inputs(track,a,p,b,dt,u,edge){
    const {face,x}=a.origin
    return {dt,t:u*track.s.duration,u,sx:(p.x-x)*face,sy:p.y,ex:(b.x-x)*face,ey:b.y,
      tx:a.past('foeAgoX',0),ty:a.past('foeAgoY',0),distance:Math.abs(p.x-b.x),
      guarding:+b.guard,low:+b.low,attacking:+!!b.action,jumping:+(b.y>.01),hits:track.played?1:0,totalHits:a.hits,
      health:p.hp,enemyHealth:b.hp,leftEdge:-edge-face*x,rightEdge:edge-face*x}
  }
  function program(track,a,p,b,dt,u,edge){
    const {s}=track,{face,x}=a.origin
    const input=inputs(track,a,p,b,dt,u,edge)
    if(s.pattern){input.argA=s.a;input.argB=s.b}
    const out=s.script.tick(input,track.memory??=Object.create(null),a.past)
    if(out.bodyX!==undefined)p.x=clamp(x+face*out.bodyX,-edge,edge)
    if(out.bodyY!==undefined){p.y=clamp(out.bodyY,0,2.8);p.vy=0}
    if(out.pass>0)a.through=true
    if(!s.script.draws||track.played)return
    const node=track.node??={trail:[]}
    if(node.visible){
      node.trail.unshift([node.x,node.y])
      node.trail.length=Math.min(14,node.trail.length)
    }else node.trail.length=0
    node.x=clamp(x+face*out.x,-edge-2,edge+2)
    node.y=clamp(out.y,.04,5)
    node.radius=clamp(out.radius??.33,.1,1.55)
    node.angle=face*(out.angle??a.t*5)
    node.hit=out.hit>0
    node.visible=node.hit||(out.visible??1)>0
  }
  // Passive programs have their own clock, memory and origin. Their only
  // gameplay output is a one-shot signal to begin the validated response.
  function arm(m,p,b,history,index){
    const armed={m,left:m.reaction.duration}
    if(m.reaction.op==='watch'){
      init(armed,p,b,history,index)
      armed.signals={dealt:0,taken:0,blocks:0,foeBlocks:0,jumps:0,foeJumps:0}
      armed.air=!!p.y
      armed.foeAir=!!b.y
      armed.memory=Object.create(null)
    }
    return armed
  }
  function watch(p,b,dt,edge){
    const a=p.armed,s=a.m.reaction
    const air=p.y>0&&!p.fall,foeAir=b.y>0&&!b.fall
    if(air&&!a.air)a.signals.jumps++
    if(foeAir&&!a.foeAir)a.signals.foeJumps++
    a.air=air;a.foeAir=foeAir
    const u=unit(1-a.left/s.duration)
    const input={...inputs({s},a,p,b,dt,u,edge),...a.signals,
      argA:s.a,argB:s.b,selfGuard:+p.guard,selfLow:+p.low,selfAir:+air,selfAttack:+!!p.action,jumping:+foeAir,
      hits:a.signals.dealt,totalHits:a.signals.dealt}
    const out=s.script.tick(input,a.memory,a.past)
    if(s.script.draws){
      const node=a.marker??={trail:[]}
      node.x=clamp(a.origin.x+a.origin.face*out.x,-edge-2,edge+2)
      node.y=clamp(out.y,.04,5)
      node.visible=(out.visible??1)>0
      node.radius=clamp(out.radius??.25,.08,1.55)
      node.angle=a.origin.face*(out.angle??input.t*4)
    }
    return out.fire>0
  }
  function point(anchor,p,b,a){
    if(anchor==='marker')return {...a.marker,face:a.origin.face}
    if(anchor==='origin')return a.origin
    if(anchor==='enemy')return {x:b.x,y:b.y,face:a.origin.face}
    if(anchor==='clone')return a.clone
    return p
  }
  function place(s,b,p,a,edge,copy){
    if(s.side==='origin')return a.origin.x
    if(s.side==='beside')return p.x-a.origin.face*s.distance
    const sign=(s.side==='behind'?1:-1)*a.origin.face
    const x=b.x+sign*s.distance
    // Leave room for a real side swap at the wall. An echo may stand outside.
    if(!copy&&Math.abs(x)>edge)b.x=sign*(edge-s.distance)
    return copy?x:clamp(x,-edge,edge)
  }
  function changePose(entity,s,u){
    const kind={throw:'toss',punch:'punch',kick:'kick',stomp:'quake',cast:'gather',spin:'twirl'}[s.pose]||s.pose
    entity.pose={m:{kind,duration:s.duration,start:s.duration*(kind==='uppercut'?.52:.58)},t:u*s.duration}
  }
  // Instances share code, never state. The script controls motion and when
  // each object can make contact. Collision and the damage budget stay here.
  function formation(track,a,p,b,dt,u,edge){
    const {s}=track,{face,x}=a.origin
    const input=inputs(track,a,p,b,dt,u,edge)
    const units=track.units??=Array.from({length:s.count},()=>({memory:Object.create(null),hits:0,trail:[]}))
    if(s.shape==='robot')a.squad=units
    for(const [idx,bot] of units.entries()){
      const out=s.script.tick({...input,idx,count:s.count,rounds:s.rounds,hits:bot.hits},bot.memory,a.past)
      bot.x=clamp(x+out.x*face,-edge-2,edge+2)
      bot.y=clamp(out.y,.04,5)
      bot.z=clamp(out.z??(.25*Math.sin(idx*4)), -.8,.8)
      bot.radius=clamp(out.radius??.36,.1,1.55)
      bot.angle=face*(out.angle??a.t*5)
      bot.face=bot.x<b.x?1:-1
      bot.hit=out.hit>0&&bot.hits<s.rounds
      if(!bot.hit)bot.spent=false
      bot.punch=clamp(out.punch??+bot.hit,0,1)
      bot.visible=bot.hit||(out.visible??1)>0
      bot.alpha=bot.visible?clamp(out.size??1,.4,1.2)*smooth(u*10)*smooth((1-u)*10):0
    }
    if(s.shape==='robot')separate(units,p,b)
  }
  // Collision pass for companions. Active strikes keep their contact point.
  // Push idle units apart using their previous separation as a warm start.
  function separate(units,caster,target){
    const visible=units.filter(bot=>bot.alpha>.32)
    for(const bot of visible){
      bot.goalX=bot.x
      bot.goalY=bot.y
      if(!bot.hit){
        bot.x+=.87*(bot.dx||0)
        bot.y+=.87*(bot.dy||0)
      }
    }
    const bodies=[{x:caster.x,y:caster.y+1.25},{x:target.x,y:target.y+1.25}]
    for(let pass=0;pass<5;pass++){
      for(const [i,u] of visible.entries()){
        if(!u.hit)for(const body of bodies){
          if(Math.abs(body.x-u.x)<.62&&Math.abs(body.y-u.y)<1.22){
            u.x=body.x+(u.x<body.x?-1:1)*.62
          }
        }
        for(let j=0;j<i;j++){
          const v=visible[j],r=.39*(u.alpha+v.alpha)
          let x=u.x-v.x,y=u.y-v.y
          if(Math.abs(x)+Math.abs(y)<.0001)y=.001
          const d=Math.hypot(x,y)
          if(d>=r)continue
          const a=u.hit===v.hit?.5:u.hit?0:1
          const k=(r-d)/d
          u.x+=x*k*a;u.y+=y*k*a
          v.x-=x*k*(1-a);v.y-=y*k*(1-a)
        }
      }
      for(const unit of visible)unit.y=clamp(unit.y,.4,4.4)
    }
    for(const bot of visible){bot.dx=bot.x-bot.goalX;bot.dy=bot.y-bot.goalY}
  }
  function groupContacts(fight,i,track,a,b){
    const {s}=track,total=s.count*s.rounds
    for(const bot of track.units||[]){
      if(!bot.hit||bot.spent||b.action?.hidden||b.rebuild||b.fall)continue
      const x=bot.x+(s.shape==='robot'?bot.face*.55*bot.punch*bot.alpha:0)
      const dx=Math.max(0,Math.abs(x-b.x)-.24)
      const dy=Math.max(0,b.y+.15-bot.y,bot.y-b.y-(b.low?1.16:2.23))
      if(dx*dx+dy*dy>bot.radius**2)continue
      bot.spent=true
      bot.hits++
      const k=track.delivered=(track.delivered??0)+1,last=k===total
      const damage=Math.round(k*s.damage/total)-Math.round((k-1)*s.damage/total)
      const away=b.x<fight.players[i].x?-1:1
      a.hits++
      fight.hit(i,a.m,last?away:bot.face,damage,last,{y:bot.y,fall:last&&s.fall,push:last&&s.fall?'away':'none',squad:true})
    }
  }
  function geometry(fight,i,dt,edge){
    const p=fight.players[i],b=fight.players[1-i],a=p.action
    a.hidden=a.through=false
    a.pose=a.clone=a.curl=a.squad=null
    for(const track of a.track){
      const {s}=track
      if(a.t<s.at||track.done){
        if(track.done)track.node=null
        continue
      }
      const u=unit((a.t-s.at)/s.duration)
      if(u>=1)track.done=true
      if(s.op==='program')program(track,a,p,b,dt,u,edge)
      else if(s.op==='squad')formation(track,a,p,b,dt,u,edge)
      else if(s.op==='clone'){
        if(!track.entity){
          const x=place(s,b,p,a,edge,true)
          track.entity={id:p.id,x,y:0,face:x<b.x?1:-1,walk:0,flash:0,stun:0}
        }
        a.clone=track.entity
        a.clone.pose=null
        a.clone.alpha=Math.min(smooth(u*6),smooth((1-u)*6))
      }else if(s.op==='blink'){
        a.hidden=u<1
        if(!a.hidden){
          p.x=place(s,b,p,a,edge,false)
          p.face=p.x<b.x?1:-1
          p.dx=0
          fight.emit('reappear',{i,x:p.x,m:a.m})
        }
      }else if(s.op==='curl'){
        const tuck=Math.min(smooth(u*5.5),smooth((1-u)*5.5))
        a.curl={tuck,scale:s.scale,turn:Math.round(s.turns)*smooth((u-.09)/.82)}
      }else if(s.op==='move'){
        track.sign??=p.face
        const prev=unit((a.t-dt-s.at)/s.duration)
        p.x+=track.sign*s.distance*(smooth(u)-smooth(prev))
        a.through=s.through
        p.y=s.height*4*u*(1-u)
        p.vy=0
      }
    }
    for(const track of a.track){
      const {s}=track
      if(a.t<s.at||a.t>=end(s))continue
      if(s.op==='pose'){
        const entity=s.actor==='self'?a:a.clone
        if(entity)changePose(entity,s,(a.t-s.at)/s.duration)
      }
    }
  }
  function strike(fight,i){
    const p=fight.players[i],b=fight.players[1-i],a=p.action
    for(const track of a.track){
      const {s}=track
      if(track.played||a.t<s.at)continue
      const ref=point(s.anchor,p,b,a)
      if(!ref)continue
      if(cosmetic(s)){
        const fixed={x:ref.x,y:ref.y,face:ref.face}
        // Smoke hangs in the room even when the fighter vanishes.
        const follow=s.fx!=='smoke'&&s.anchor!=='origin'&&s.anchor!=='marker'
        fight.visuals.push({s,age:0,ref:follow?ref:fixed,sign:ref.face})
        track.played=true
        continue
      }
      if(s.op==='squad'){
        if(a.t<end(s))groupContacts(fight,i,track,a,b)
        continue
      }
      // Only the action that launched this target can finish it in midair.
      // A new cast of the same move has its own origin object.
      const airborneFinish=b.fall?.launch===a.origin&&!b.fall.ground&&b.y>0&&b.hp>0&&(s.lift||s.fall)
      let x,y
      let radius=s.radius
      if(s.op==='program'){
        if(!track.node?.hit)continue
        x=track.node.x
        y=track.node.y
        radius=track.node.radius
      }else if(s.op==='projectile'){
        if(!track.ball){
          const start=ref.x+ref.face*(s.to==='feet'?.18:.51)
          const goal=s.to==='enemy'?b.x:s.to==='feet'?ref.x:s.to==='self'?p.x:ref.x+ref.face*9
          const ground=s.to==='feet'
          track.ball={start,goal,base:ref.y+s.y,top:ground?.06:s.to==='enemy'?1.12:s.y}
          fight.emit('fire',{i,m:a.m})
        }
        const ball=track.ball,u=unit((a.t-s.at)/s.duration)
        x=ball.x=ball.start+(ball.goal-ball.start)*u
        y=ball.y=ball.base+(ball.top-ball.base)*u+4*s.arc*u*(1-u)
        // A forward shot can touch an opponent anywhere along its flight.
        // A targeted bomb detonates only at the sampled destination.
        const touches=s.to==='forward'&&Math.abs(x-b.x)<s.radius+.24&&
          y>=b.y-s.radius&&y<=b.y+(b.low?1.16:2.23)+s.radius&&!b.action?.hidden&&(!b.fall||airborneFinish)
        if(!touches&&u<1)continue
        track.played=true
        fight.visuals.push({s:{op:'effect',duration:.51,fx:s.fx,color:a.m.color,x:0,y:0,radius:s.radius},age:0,ref:{x,y},sign:1})
        if(!attacks(s))continue
      }else if(s.op==='hit'){
        if(a.t>end(s))continue
        x=ref.x+s.x*ref.face
        y=ref.y+s.y
      }else continue
      const dx=Math.max(0,Math.abs(x-b.x)-.24)
      const dy=Math.max(0,b.y+.15-y,y-b.y-(b.low?1.16:2.23))
      if(b.rebuild||b.action?.hidden||(b.fall&&!airborneFinish)||dx*dx+dy*dy>radius*radius)continue
      if(airborneFinish)b.fall=null
      track.played=true
      const away=b.x<p.x?-1:1
      const sign={away,toward:-away,backward:-a.origin.face,forward:a.origin.face,none:away}[s.push]
      a.hits++
      fight.hit(i,a.m,sign,s.damage,true,{...s,y})
    }
  }
  function impact(fight,i,sign,s){
    const b=fight.players[1-i],p=fight.players[i]
    if(s.lift||s.fall||!b.hp){
      fight.fall(1-i,sign,!!s.lift||p.action?.m.cost===2,'sequence')
      if(s.lift){
        b.vy=s.lift
        const t=(s.lift+Math.sqrt(s.lift*s.lift+46.2*b.y))/23.1
        b.fall.land=Math.max(.42,t)
        b.fall.airborne=true
        b.fall.launch=p.action.origin
        const reach=s.push==='toward'?Math.max(.7,Math.abs(b.x-p.x)-.76):3.2
        b.dx=s.push==='none'?0:sign*reach/Math.max(.3,t)
      }else if(s.push==='none')b.dx=0
      return
    }
    if(s.push==='none')b.dx=0
    if(s.hold&&!b.immunity){
      b.stun=b.lock=s.hold
      b.immunity=s.hold+.85
      b.walk=b.airVx=b.dx=b.wait=0
      b.queued=null
    }
  }
  return {compile,init,geometry,strike,impact,remember,rebuildTime,arm,watch}
})()
if(typeof module!=='undefined')module.exports=Powers
