// Run the same fixed-step simulation as the browser before accepting new code.
// A conditional technique can legitimately miss every sample. These checks
// cover execution and combat invariants, not the meaning of the user's text.
const {Fight,fromDesign,roster,STEP,BAR,HP,basics}=require('../combat.js')
const {slots}=require('./content.cjs')
// Check visible crowding across time, not just on the frame when bots converge
// to hit a common target. They can pass each other or combine for a strike.
function checkFormation(fighter,move){
  const game=new Fight(fighter.id,0,'training')
  const [p,b]=game.players
  p.meter=move.cost*BAR
  game.start(0,move)
  if(move.reaction?.op==='watch')return
  if(move.reaction){
    p.guard=move.reaction.trigger==='block'
    game.hit(1,basics[0],b.face)
  }
  let samples=0,occluded=0,active=0
  const step=move.steps.find(s=>s.op==='squad')
  for(let n=0;p.action&&n<(move.duration+4)/STEP;n++){
    if(!game.stop){
      const track=p.action.track.find(t=>t.s===step)
      if(track?.units&&!track.done){
        if(track.units.some(u=>u.hit))active++
        const units=track.units.filter(u=>u.alpha>.35)
        if(units.length>1){
          samples++
          if(units.some((u,i)=>units.slice(0,i).some(v=>Math.hypot(u.x-v.x,u.y-v.y)<.29*Math.min(u.alpha,v.alpha))))occluded++
        }
      }
    }
    game.step(STEP)
  }
  if(samples>24&&!active&&!/\b(guarding|low|jumping|attacking|health|enemyHealth|distance)\b/.test(step.code))
    throw Error('Grupo inativo')
  if(samples>24&&occluded/samples>.28)throw new Error('Unidades sobrepostas')
}
// Exercise new passive rules against live combat events. A rule that never
// activates cannot be promoted. Pause and hit stop use the regular game clock.
function probe(fighter,move,dir,scenario){
  const game=new Fight(fighter.id,0,'training')
  const [p,b]=game.players
  p.x*=dir;b.x*=dir;p.face=dir;b.face=-dir
  p.meter=move.cost*BAR
  if(!game.start(0,move))throw Error('Início inválido')
  const watch=move.reaction?.op==='watch'
  const wait=watch?move.reaction.duration:0
  if(!watch&&move.reaction){
    p.guard=move.reaction.trigger==='block'
    game.hit(1,basics[0],b.face)
  }
  let fired=!watch,baseHP=b.hp,action=p.action,travel=false
  let next=0
  const away=dir>0?{left:true}:{right:true}
  const toward=dir>0?{right:true}:{left:true}
  for(let frame=0;frame<(wait+move.duration+5)/STEP;frame++){
    const t=game.t
    let input={}
    if(!fired||!watch){
      const jump=()=>{if(!b.y&&!b.vy&&!b.action)b.vy=8.2}
      if(scenario==='air')jump()
      if(scenario==='self'&&!p.y&&!p.vy)game.command('U')
      if(scenario==='guard')input={guard:true}
      if(scenario==='target')game.target=1
      if(scenario==='crouch'){input={down:true};game.target=3}
      if(scenario==='walk')input=t%1.8<.7?away:toward
      if(scenario==='approach')game.bot=()=>Math.abs(b.x-p.x)>1.14?away:{}
      if(t>=next){
        next=t+.51
        if(scenario==='attack'||scenario==='guard')game.start(1,basics[0])
        if(scenario==='punch'||scenario==='target')game.start(0,basics[0])
      }
    }
    game.step(STEP,input)
    for(const actor of [p,b])if(![actor.x,actor.y,actor.hp,actor.meter].every(Number.isFinite)||
      Math.abs(actor.x)>4.851||actor.y<0||actor.meter>2*BAR)throw Error('Simulação inválida')
    if(!fired){
      if(p.armed)continue
      if(p.action?.m!==move)return false
      fired=true;action=p.action;baseHP=b.hp
    }
    if(Math.abs(p.x-action.origin.x)>.02||Math.abs(p.y-action.origin.y)>.02)travel=true
    if(baseHP-b.hp>move.damage)throw Error('Golpe fora do orçamento')
    if(!p.action){
      if(watch)return true
      return action.track.some(track=>track.s.pattern&&(track.played||track.s.script.moves&&travel))
    }
  }
  if(fired)throw Error('Golpe não terminou')
  return false
}
function prove(fighter,move){
  const scenarios=['idle','air','attack','guard','walk','self','crouch','approach','punch','target']
  for(const dir of [1,-1]){
    if(!scenarios.some(s=>probe(fighter,move,dir,s)))throw Error('Regra inativa')
  }
}
// For a two-hit launch with an aerial finisher, the generated height may
// miss the second contact window. Try slightly stronger launches in the
// simulation only. Keep the smallest that lands both hits in both directions.
function tuneLaunch(fighter,move,spec){
  if(move.reaction)return
  const contacts=move.steps.filter(s=>s.weight>0)
  if(contacts.length!==2)return
  const [start,end]=contacts
  if(start.op!=='hit'||start.lift<6||start.push!=='none'||end.op!=='program'||!end.fall||
     end.at<=start.at||!/\b(ey|jumping)\b/.test(end.code))return
  function connects(dir){
    const game=new Fight(fighter.id,0,'training')
    const [p,b]=game.players
    p.x*=dir;b.x*=dir;p.face=dir;b.face=-dir
    p.meter=move.cost*BAR
    game.start(0,move)
    for(let n=0;p.action&&n<(move.duration+2)/STEP;n++){
      game.step(STEP)
      if(p.landed===2)return b.y>0&&HP-b.hp===move.damage
    }
    return false
  }
  const original=start.lift
  while(!connects(1)||!connects(-1)){
    if(start.lift>=Math.min(10,original+2)){start.lift=original;return}
    start.lift=Math.min(10,original+2,start.lift+.5)
  }
  spec.steps.find(s=>s.op==='hit'&&s.weight>0).lift=start.lift
}
function playtest(design,{tune=false}={}){
  if(!slots.some(k=>design[k].steps?.some(s=>['program','react','squad','watch','pattern'].includes(s.op))))return
  const id=roster.length
  try{
    // Fight looks up actors by index. This scratch entry is synchronous only.
    const fighter=fromDesign({id,name:'Treino',city:'Teste',design})
    roster.push(fighter)
    for(const move of fighter.moves){
      if(!move.programmed)continue
      if(tune)tuneLaunch(fighter,move,design[slots[move.index]])
      if(move.reaction?.op==='watch')require('./library.cjs').testParameters(move.reaction,move.reaction.script)
      for(const s of move.steps)if(s.pattern)require('./library.cjs').testParameters(s,s.script)
      if(move.steps.some(s=>s.op==='squad'&&s.shape==='robot'))checkFormation(fighter,move)
      if(move.reaction?.op==='watch'){
        prove(fighter,move)
        continue
      }
      if(move.steps.some(s=>s.pattern))prove(fighter,move)
      for(const dir of [1,-1]){
        const game=new Fight(id,0,'training')
        const [p,b]=game.players
        p.x*=(dir*2)
        b.x*=dir
        for(let j=0;j<90;j++)game.step(STEP,dir>0?{left:true}:{right:true})
        p.meter=BAR*move.cost
        if(!game.start(0,move))throw Error('Início inválido')
        if(move.reaction){
          if(!p.armed||p.action)throw Error('Janela inválida')
          p.guard=move.reaction.trigger==='block'
          game.hit(1,basics[0],b.face)
          if(p.armed||p.action?.m!==move)throw Error('Reação não disparou')
        }
        for(let frame=0;frame<(move.duration+4)/STEP&&p.action;frame++){
          if(dir<0)game.target=frame<20?1:frame<70?3:0
          if(dir>0&&frame===26&&!b.fall)b.vy=8
          game.step(STEP)
          for(const actor of [p,b]){
            if(![actor.x,actor.y,actor.hp,actor.meter].every(Number.isFinite)||
              Math.abs(actor.x)>4.851||actor.y<0||actor.meter>2*BAR)throw Error('Simulação inválida')
          }
        }
        if(p.action||HP-b.hp>move.damage)throw Error('Golpe fora do orçamento')
      }
    }
  }catch(error){
    const crowded=error.message==='Unidades sobrepostas'
    const reason=error.message.startsWith('Parâmetro')?'O parâmetro de uma mecânica não altera o resultado. Use argA ou argB no programa ou declare o parâmetro como nenhum.':error.message==='Regra inativa'?'O teste não conseguiu disparar a nova regra nos dois lados. Reveja os sinais e os parâmetros.':error.message==='Grupo inativo'?'Nenhuma unidade chegou a ativar o ataque no treino. Reveja a condição de hit.':crowded?'O treino detectou robôs sobrepostos. Distribua as unidades em posições distintas e faça cada uma retornar à sua posição após atacar.':
      'Uma das novas mecânicas falhou no treino automático.'
    throw Object.assign(Error(reason),{status:422,repairable:true})
  }finally{roster.length=id}
}
module.exports=playtest
