// Poll once per rendered frame. Map physical controls to the same action
// names that the keyboard and touch controls use. Combat stays device-free.
const GamepadInput=(()=>{
  const layouts={
    xbox:{Q:'X',W:'Y',A:'A',S:'B',lb:'LB',rb:'RB',lt:'LT',rt:'RT',start:'Menu',view:'View',ls:'LS',rs:'RS'},
    ps:{Q:'□',W:'△',A:'×',S:'○',lb:'L1',rb:'R1',lt:'L2',rt:'R2',start:'Options',view:'Share',ls:'L3',rs:'R3'},
    switch:{Q:'Y',W:'X',A:'B',S:'A',lb:'L',rb:'R',lt:'ZL',rt:'ZR',start:'+',view:'−',ls:'LS',rs:'RS'}
  }
  function layout(id){
    if(/playstation|dualshock|dualsense|sony|054c|wireless controller/i.test(id)&&!/xbox|nintendo|switch/i.test(id))return 'ps'
    if(/nintendo|switch|057e/i.test(id))return 'switch'
    return 'xbox'
  }
  const buttons=['A','S','Q','W','lb','rb','lt','rt','view','start','ls','rs']
  function read(pad,previous){
    const down=i=>{
      const b=pad.buttons[i]
      return !!b?.pressed||(b?.value??b??0)>.52
    }
    const current=new Set()
    // Give the cross priority over stick drift. Hysteresis avoids extra
    // directional taps around the dead zone during a circular input.
    const stick=(k,value)=>value>(previous.has(k) ? .32 : .53)
    const digital=down(12)||down(13)||down(14)||down(15)
    const x=pad.axes[0]||0,y=pad.axes[1]||0
    const left=digital?down(14):stick('L',-x),right=digital?down(15):stick('R',x)
    const up=digital?down(12):stick('U',-y),below=digital?down(13):stick('D',y)
    // Down before horizontal for quarter circles, horizontal before up for
    // diagonal jumps, and all directions before the strike on the same frame.
    if(below&&!up)current.add('D')
    if(left!==right)current.add(left?'L':'R')
    if(up&&!below)current.add('U')
    buttons.forEach((key,i)=>{if(down(i))current.add(key)})
    if(pad.mapping==='standard'){
      if(stick('nextMove',pad.axes[2]))current.add('nextMove')
      if(stick('previous',-pad.axes[2]))current.add('previous')
      if(stick('resetPos',pad.axes[3]))current.add('resetPos')
    }
    return current
  }
  const guards=['lb','lt','rb','rt']
  function combatKeys(held){
    const keys=[]
    if(guards.some(k=>held.has(k)))keys.push('G')
    for(const k of ['D','L','R','U','Q','W','A','S'])if(held.has(k))keys.push(k)
    return keys
  }
  class Reader {
    previous=new Set()
    device=null
    sample(pads){
      const list=Array.from(pads??[]).filter(p=>p&&p.connected!==false&&p.buttons?.length>=4&&p.axes&&(!p.mapping||p.mapping==='standard'))
      const same=list.find(p=>p.index===this.device?.index&&p.id===this.device?.id)
      const pad=same||list[0]
      const lost=!!this.device&&!same
      const old=same?this.previous:new Set()
      const held=pad?read(pad,old):new Set()
      const pressed=[...held].filter(k=>!old.has(k))
      const released=[...this.previous].filter(k=>!held.has(k)||lost)
      this.device=pad?{index:pad.index,id:pad.id,layout:layout(pad.id)}:null
      this.previous=held
      return {held,pressed,released,lost,layout:this.device?.layout}
    }
  }
  return {Reader,layouts,guards,combatKeys}
})()
if(typeof module!=='undefined')module.exports=GamepadInput
