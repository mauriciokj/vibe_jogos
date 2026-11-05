import { BASES } from './model.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function cameraMovement(keys, forward) {
  const f=+!!keys.up - +!!keys.down, r=+!!keys.right - +!!keys.left;
  return { ...keys, moveX: forward.x*f - forward.z*r, moveZ: forward.z*f + forward.x*r };
}
export class CameraDirector {
  constructor(){this.mode='overview';this.playerId=null;this.lastTime=null;this.yaw=0;this.pitch=-.12;this.resetHeading=true;this.state=null;}
  setMode(mode){if(!['overview','first-person'].includes(mode))return;this.mode=mode;this.resetHeading=true;}
  update(match,width,height){
    const portrait=width/height<.85,effective=match.mode==='menu'?'overview':this.mode,p=match.controlled,b=match.ball;
    if(effective==='overview'){
      this.state={mode:this.mode,effective,playerId:p.id,position:{x:portrait?9:19,y:portrait?43:30,z:portrait?37:33},target:{x:match.mode==='menu'&&!portrait?-5:0,y:0,z:match.mode==='menu'&&!portrait?-1:0},fov:portrait?58:43,near:.1,forward:{x:0,z:1}};
      this.lastTime=match.time;this.playerId=p.id;return this.state;
    }
    const eye={x:p.x,y:1.82,z:p.z};let tx,ty=.6,tz=0;
    if(p.team===match.battingTeam&&match.run){
      const run=match.run,from=run.from[match.batters.findIndex(q=>q.id===p.id)],dir=(from===0?1:-1)*(run.returning?-1:1);
      tx=p.x+dir*8;tz=.9;ty=1.2;
    }else if(b.holder===p.id){
      const open=[0,1].filter(i=>!match.safe(i));
      const target=open.length?open.reduce((a,i)=>Math.abs(BASES[i]-p.x)<Math.abs(BASES[a]-p.x)?i:a):(p.x<0?1:0);
      tx=BASES[target]+(target?.75:-.75);tz=0;ty=.55;
    }else{
      tx=b.x;tz=b.z;ty=b.y;
    }
    const dx=tx-eye.x,dz=tz-eye.z,d=Math.hypot(dx,dz);
    const snap=this.resetHeading||this.playerId!==p.id||this.lastTime===null||match.time<this.lastTime;
    const dt=clamp(match.time-(this.lastTime??match.time),0,1);
    let desiredYaw=d>1.9?Math.atan2(dx,dz):this.yaw;
    let desiredPitch=d>1.9?clamp(Math.atan2(ty-eye.y,Math.max(2.6,d)),-.62,.46):this.pitch;
    if(snap&&d<=1.9){desiredYaw=p.home?-.5*Math.PI:.5*Math.PI;desiredPitch=-.18;}
    if(snap){this.yaw=desiredYaw;this.pitch=desiredPitch;}
    else{this.yaw=wrap(this.yaw+clamp(wrap(desiredYaw-this.yaw),-3.2*dt,3.2*dt));this.pitch+=clamp(desiredPitch-this.pitch,-1.9*dt,1.9*dt);}
    const forward={x:Math.sin(this.yaw),z:Math.cos(this.yaw)};
    this.state={mode:this.mode,effective,playerId:p.id,position:eye,target:{x:eye.x+forward.x*8,y:eye.y+Math.tan(this.pitch)*8,z:eye.z+forward.z*8},fov:portrait?84:74,near:.07,forward};
    this.playerId=p.id;this.lastTime=match.time;this.resetHeading=false;return this.state;
  }
  snapshot(){return this.state?structuredClone(this.state):null;}
}
