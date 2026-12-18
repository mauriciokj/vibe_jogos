// The server and both screens run exactly the same 120 Hz combat simulation.
// The wire carries input edges, not positions, damage, scripts or credentials.
const BattleNet=(()=>{
  const {Fight,STEP}=typeof module!=='undefined'?require('./combat.js'):Briga
  const ms=STEP*1000,protocol=1
  const held=Array.from({length:16},(_,n)=>({
    left:!!(n&1),right:!!(n&2),down:!!(n&4),guard:!!(n&8)
  }))
  function mask(active){
    return +active('L')+2*active('R')+4*active('D')+8*active('G')
  }
  function valid({seq,key,bits},previous){
    return seq===previous+1&&Number.isInteger(bits)&&bits>=0&&bits<16&&
      typeof key==='string'&&/^[LRUDGQWAS]?$/.test(key)
  }
  // Moves and compiled scripts are immutable. Clone the mutable runtime graph,
  // including shared references between an action, its projectile and a grab.
  function fork(source,seen=new Map()){
    if(!source||typeof source!=='object')return source
    if(seen.has(source))return seen.get(source)
    const copy=Array.isArray(source)?[]:Object.create(Object.getPrototypeOf(source))
    seen.set(source,copy)
    for(const key of Object.keys(source)){
      const value=source[key]
      if(key==='profiles'||key==='m'||key==='s'||key==='queued')copy[key]=value
      else if(key==='history')copy[key]=value.slice()
      else copy[key]=fork(value,seen)
    }
    return copy
  }
  class Round{
    constructor({ids,seed},catalog){
      this.fight=new Fight(ids[0],ids[1],'online',0,seed,catalog)
      this.frame=0
      this.masks=[0,0]
    }
    step(inputs=[]){
      this.frame++
      const f=this.fight
      f.events.length=0
      for(const {side,key,bits} of inputs){
        this.masks[side]=bits
        const c=held[bits]
        if(key&&(key!=='D'||!c.guard))f.command(key,c.down,+c.right-+c.left,side)
      }
      f.step(STEP,held[this.masks[0]],held[this.masks[1]])
      return f.events
    }
    // Compare gameplay quantities, excluding rendering state and subpixel noise.
    signature(){
      return this.fight.players.map(p=>[p.hp,p.meter,Math.round(p.x*1000),
        Math.round(p.y*1000),p.action?.m.kind||'-',p.guard?1:0].join(',')).join('/')
    }
  }
  // Every server watermark confirms all input up to that frame (ordered socket).
  // Rewind ONLY the speculative tail. Never run audio, points or effects twice.
  class Prediction{
    constructor(config,side){
      this.side=side
      this.base=new Round(config)
      this.view=fork(this.base)
      this.pending=[]
      this.accepted=[]
      this.seq=this.rollbacks=0
      this.dirty=false
    }
    local(bits,key,frame){
      const next=Math.max(this.view.frame+1,this.base.frame+1,this.pending.at(-1)?.frame||0,frame)
      const edge={side:this.side,seq:++this.seq,bits,key,frame:next}
      this.pending.push(edge)
      return edge
    }
    receive(edge){
      if(edge.side===this.side){
        const sent=this.pending.shift()
        if(!sent||sent.seq!==edge.seq)throw Error('Comando fora de ordem.')
        if(sent.frame!==edge.frame&&Math.min(sent.frame,edge.frame)<=this.view.frame)this.dirty=true
      }else if(edge.frame<=this.view.frame)this.dirty=true
      this.accepted.push(edge)
    }
    confirm(frame,emit){
      while(this.base.frame<frame){
        const edges=[]
        while(this.accepted[0]?.frame===this.base.frame+1)edges.push(this.accepted.shift())
        for(const e of this.base.step(edges))emit(e)
      }
      // An unacknowledged local command cannot be in the confirmed past.
      for(const edge of this.pending)if(edge.frame<=frame){
        edge.frame=frame+1
        this.dirty=true
      }
    }
    predict(frame){
      // Even on high-refresh displays an edge should appear in the very next
      // draw. Limit extrapolation to 300 ms if the connection goes quiet.
      const latest=Math.max(frame,this.pending.at(-1)?.frame||0,this.accepted.at(-1)?.frame||0)
      const target=Math.max(this.view.frame,this.base.frame,Math.min(latest,this.base.frame+36))
      if(this.dirty||this.view.frame<this.base.frame){
        if(this.dirty)this.rollbacks++
        this.view=fork(this.base)
        this.dirty=false
      }
      while(this.view.frame<target){
        const next=this.view.frame+1
        const edges=this.accepted.filter(e=>e.frame===next)
        for(const edge of this.pending)if(edge.frame===next)edges.push(edge)
        this.view.step(edges)
      }
      return this.view.fight
    }
  }
  return {ms,protocol,mask,valid,Round,Prediction}
})()
if(typeof module!=='undefined')module.exports=BattleNet
