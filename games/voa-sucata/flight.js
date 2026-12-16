// Arcadey glider model. Distances in m, time in s. Fixed steps at 120 Hz.
const Flight = (() => {
  const gates=[
    [32,15,0],[65,14,-6],[100,13,4],[136,12,-4],
    [172,10,6],[208,9,-5],[240,7,1]
  ]
  const clamp=(n,min,max)=>Math.max(min,Math.min(n,max))
  const ramp=x=>16-2*Math.pow(Math.max(0,x+22)/22,2)
  const angle=x=>-Math.atan(4*Math.max(0,x+22)/(22*22))
  function initial() {
    return {mode:'hangar',x:-30,y:16,z:0,v:0,vy:0,vz:0,air:0,power:0,age:0,
      roll:0,pitch:0,hit:0,next:0,boost:0,warn:false}
  }
  function stats({body,wing,tail}) {
    return {
      lift:[0,.12,-.19][body]+[0,.31,-.24][wing],
      drag:[.89,1.08,.79][body]+[0,.11,-.07][wing]+[0,.055,.017][tail],
      turn:[1,.88,1.09][body]*[1,.77,1.17][wing]*[1,1.18,.87][tail],
      push:[0,-.65,.62][body]+[0,-.46,.58][wing],
      pitch:[1,.91,1.2][tail],
      recovery:[1,1.28,1][tail]
    }
  }
  function push(s,parts) {
    s.mode='run'
    s.age=0
    s.power=Math.min(1,(1-Math.abs(.5-s.cursor)*2)/.84)
    s.v=2.9+s.power*2.7
    s.accel=((15.6+s.power*6.25+parts.push)**2-s.v*s.v)/60
  }
  function step(s,parts,input,dt) {
    s.age+=dt
    if(s.mode==='ready'){
      s.cursor=.5-.5*Math.cos(s.age*3.74)
    } else if(s.mode==='run'){
      s.x+=s.v*dt+.5*s.accel*dt*dt
      s.v+=s.accel*dt
      s.y=ramp(s.x)
      s.pitch=angle(s.x)+.305*clamp((s.x+3.8)/3.8,0,1)**2
      if(s.x>=0) {
        s.mode='flight'
        s.x=0
        s.y=ramp(0)
        s.vy=1.77+s.power*1.24
        s.age=0
        return 'takeoff'
      }
    } else if(s.mode==='flight'){
      s.air+=dt
      s.roll+=(input.steer*.46-s.roll)*dt*4.6*parts.turn
      s.vz+=(s.roll*21*parts.turn-s.vz)*dt*3.8
      s.z=clamp(s.z+s.vz*dt,-13.5,13.5)
      const lift=input.pull*parts.pitch
      const stall=clamp((14.7-s.v)/3.8,0,1)
      s.warn=s.v<14.25
      const cost=lift>0?lift*2.63:lift*2.96*parts.recovery
      s.v=clamp(s.v-(parts.drag+cost+Math.abs(s.roll)*.6+Math.max(0,s.v-22)*.43)*dt,8,26)
      const sink=-1.65+(Math.min(s.v,22.1)-19.4)*.46+parts.lift-Math.abs(s.roll)*1.14
      const up=lift*4.14*(lift>0?1-stall:1)
      s.vy+=(sink+up-stall*4.95-s.vy)*dt*1.64
      s.pitch+=(Math.atan2(s.vy,s.v)+.084+lift*.13-s.pitch)*dt*5
      s.x+=s.v*dt
      s.y+=s.vy*dt
      s.boost=Math.max(0,s.boost-dt)
      const gate=gates[s.next]
      if(gate && s.x>=gate[0]){
        s.next++
        if(Math.hypot(s.z-gate[2],s.y+1.22-gate[1])<=3.75){
          s.hit++
          s.boost=.76
          s.v=Math.min(25.2,s.v+1.92)
          s.vy=Math.max(2.75,s.vy+2.7)
          return 'ring'
        }
        return 'miss'
      }
      if(s.y<=0) {
        // Interpolate the instant of contact for the timer.
        const over=s.y/s.vy
        s.air-=over
        s.x-=s.v*over
        s.y=0
        s.mode='splash'
        s.age=0
        return 'splash'
      }
    } else if(s.mode==='splash'){
      s.y=-.58+.12*Math.sin(8*s.age)
      s.pitch=.055+Math.sin(s.age*7)*.16
      s.roll*=.976
      if(s.age>1.38) {s.mode='result';return 'result'}
    }
  }
  return {initial,stats,push,step,gates,ramp,angle,clamp}
})()

if(typeof module!=='undefined')module.exports=Flight
