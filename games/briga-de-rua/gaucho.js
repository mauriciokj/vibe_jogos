// Stage props for the Gaúcho. The simulation drives travel and contact times.
function campo(scene,shadowTex){
  const {T,PI,TAU,vec,mesh,group,rod,ball,box,torus,tube}=Art
  const {part,paint,lock}=Fighters
  const root=group(scene),toon=paint()
  const piece=(parent,fn)=>part(parent,fn,toon)
  const ivory=0xffefbd,gold=0xffbb38,ink=0x281926,red=0xf33325
  const rope=0xd8842f
  function loop(parent,r,tilt=0){
    const ring=torus(parent,rope,0,0,0,r,.037)
    ring.rotation.set(PI/2,tilt,0)
    torus(parent,ivory,0,.015,.003,r,.026).rotation.copy(ring.rotation)
  }
  const coils=piece(root,o=>{
    for(let j=-1;j<=1;j++){
      const wrap=group(o,0,.49+j*.107,0)
      wrap.scale.z=.79
      loop(wrap,.502,.14*j)
    }
    ball(o,gold,.4,.47,.23,.092,.084,.066)
    lock(o,ivory,[[.4,.49,.24],[.43,.34,.33],[.375,.13,.294]],.029,.021)
  })
  const lace=piece(root,o=>{
    loop(o,.573)
    ball(o,gold,-.57,0,0,.076)
  })
  const spinner=piece(root,o=>{
    for(let j=0;j<3;j++){
      const v=group(o)
      v.rotation.z=TAU*j/3
      tube(v,ivory,[[0,0,0],[.135,.041,0],[.297,0,0]],.02)
      ball(v,ink,.301,0,0,.091)
      ball(v,gold,.31,.008,.008,.078)
      ball(v,ivory,.336,.044,.062,.024)
    }
    ball(o,red,0,0,0,.071)
  })
  const cord=Array.from({length:16},()=>rod(root,new T.MeshBasicMaterial({color:0xffd378}),[0,0,0],[0,1,0],.017,.017,6))
  const axis=vec(0,1,0)
  function connect(a,b){
    let start=a
    const sag=Math.min(.48,a.distanceTo(b)*.15)
    for(let j=0;j<cord.length;j++){
      const seg=cord[j],u=(j+1)/cord.length
      const end=a.clone().lerp(b,u)
      end.y-=sag*Math.sin(PI*u)
      seg.visible=true
      seg.position.lerpVectors(start,end,.5)
      seg.scale.y=start.distanceTo(end)+.005
      seg.quaternion.setFromUnitVectors(axis,end.clone().sub(start).normalize())
      start=end
    }
  }

  // A separate rig for the charge. Each leg has its own phase, knee and hoof.
  function makeBull(){
    const animal=group(root),body=group(animal),neck=group(body,.69,.08,0)
    const coat=0x733126,brown=0x492024,light=0xac4f2c
    piece(body,o=>{
      ball(o,coat,-.06,0,0,.91,.467,.402)
      ball(o,coat,-.61,.028,0,.486,.493,.398)
      ball(o,brown,.47,.073,0,.568,.598,.494)
      ball(o,coat,.38,.257,0,.49,.446,.438)
      ball(o,brown,.629,.094,0,.404,.5,.43)
      for(const s of [-1,1]){
        ball(o,light,-.63,.195,s*.298,.248,.205,.089)
        lock(o,brown,[[.61,.32,.26*s],[.35,.23,.465*s],[.17,-.08,.448*s],[.22,-.34,.29*s]],.084)
        lock(o,ink,[[.4,.67,.02*s],[.27,.695,.04*s],[.034,.574,.1*s]],.068)
      }
      torus(o,red,.76,.047,0,.43,.055).rotation.y=PI/2
      ball(o,gold,.804,-.37,.19,.103)
    })
    piece(neck,o=>{
      ball(o,brown,.347,.023,0,.451,.424,.398)
      ball(o,coat,.441,.087,0,.373,.36,.374)
      ball(o,light,.565,-.075,0,.267,.259,.275)
      ball(o,0xce876a,.7,-.196,0,.248,.191,.297)
      ball(o,ink,.704,-.287,0,.198,.048,.243)
      for(const s of [-1,1]){
        const ear=ball(o,brown,.092,.165,s*.38,.173,.094,.221)
        ear.rotation.y=s*.56
        ball(o,ink,.866,-.16,s*.169,.058,.039,.052)
        ball(o,ink,.543,.073,s*.304,.119,.094,.042)
        ball(o,ivory,.566,.065,s*.336,.089,.059,.026)
        ball(o,ink,.61,.062,s*.352,.035,.053,.02)
        ball(o,0xffffff,.616,.084,s*.368,.012)
        lock(o,ink,[[.683,.094,s*.253],[.57,.139,s*.326],[.38,.232,s*.358]],.064,.023)
        // Curved ivory silhouette with a broad root and tapered end.
        lock(o,ivory,[[.354,.254,s*.212],[.387,.29,s*.502],[.56,.328,s*.673],[.825,.427,s*.709],[1.015,.647,s*.622]],.132,.004)
        for(let j=0;j<4;j++)lock(o,ink,[[.32,.381,s*.06],[.31-j*.061,.484,s*.072],[.115-j*.072,.406,s*.12]],.086)
      }
      torus(o,gold,.926,-.235,0,.098,.02).rotation.y=1.06
    })
    const tail=piece(body,o=>{
      tube(o,brown,[[0,0,0],[-.26,.125,0],[-.44,.39,0],[-.689,.426,0]],.032)
      lock(o,ink,[[-.64,.424,0],[-.747,.37,0],[-.908,.251,0]],.076)
    })
    tail.position.set(-.948,.17,0)
    const legs=[]
    for(const side of [-1,1])for(const dir of [-1,1]){
      const upper=piece(animal,o=>{
        rod(o,dir===1?brown:coat,[0,0,0],[0,-.51,0],.184,.112)
        ball(o,dir===1?brown:coat,0,-.134,0,.205,.302,.172)
        ball(o,brown,0,-.486,0,.123)
      })
      const shin=piece(animal,o=>{
        rod(o,brown,[0,0,0],[0,-.432,0],.105,.068)
        rod(o,ivory,[0,-.33,0],[0,-.425,0],.08,.079)
        box(o,ink,.034,-.48,0,.235,.143,.186).rotation.z=.12
      })
      legs.push({upper,shin,side,dir})
    }
    const shadow=mesh(animal,new T.PlaneGeometry(3.39,1.56),new T.MeshBasicMaterial({transparent:true,map:shadowTex,depthWrite:false}))
    shadow.rotation.x=-PI/2
    shadow.position.y=.024
    return {animal,run(s){
      const phase=s.age*TAU*2.74
      const toss=s.spent?Math.sin(PI*Math.min(1,(s.age-s.impact)/.42)):0
      animal.position.set(s.x-1.61*s.sign,0,.71)
      animal.scale.x=s.sign
      body.position.y=1.025+.066*Math.cos(phase*2)+toss*.127
      body.rotation.z=.059*Math.cos(phase)-.087+.185*toss
      neck.rotation.z=-.344+.069*Math.sin(phase)+.852*toss
      tail.rotation.z=.39*Math.sin(phase+.5)
      for(const {upper,shin,side,dir} of legs){
        const cycle=phase+(side>0?.95:0)+(dir>0?0:PI)
        const reach=-Math.sin(cycle)
        const lift=Math.max(0,-Math.cos(cycle))
        const ax=.554*dir,ay=body.position.y+.52*dir*body.rotation.z
        const foot=ax+.519*reach,fy=.072+.275*lift
        const bend=(dir===1?.19:-.17)*(.4+lift)
        const kx=(ax+foot)*.5+bend,ky=(ay+fy)*.5
        upper.position.set(ax,ay,.251*side)
        upper.rotation.z=Math.atan2(kx-ax,ay-ky)
        upper.scale.y=Math.hypot(kx-ax,ay-ky)/.49
        shin.position.set(kx,ky,.251*side)
        shin.rotation.z=Math.atan2(foot-kx,ky-fy)
        shin.scale.y=Math.hypot(foot-kx,ky-fy)/.48
      }
    }}
  }
  let bull
  root.animate=(fight,rigs,side)=>{
    coils.visible=lace.visible=spinner.visible=false
    if(bull)bull.animal.visible=false
    for(const seg of cord)seg.visible=false
    const p=fight.players[side],model=rigs[side]
    const victim=fight.players[1-side]
    if(victim.bound>0){
      const torso=rigs[1-side].body
      torso.updateWorldMatrix(true,false)
      torso.matrixWorld.decompose(coils.position,coils.quaternion,coils.scale)
      coils.visible=true
    }
    const a=p.action,kind=a?.m.kind
    const hand=model.limbs[0].glove.getWorldPosition(vec())
    if((kind==='lasso'||kind==='bola')&&!a.fired){
      const spin=a.t*TAU*3.35
      const prop=kind==='lasso'?lace:spinner
      prop.visible=true
      prop.scale.setScalar(Math.min(1,a.t*9))
      prop.position.copy(hand)
      if(kind==='lasso'){
        prop.rotation.order='XYZ'
        prop.position.add(vec(.51*Math.cos(spin),.37,.26*Math.sin(spin)))
        prop.rotation.set(.42+.16*Math.sin(spin),0,.32*Math.cos(spin))
        connect(hand,prop.position)
      }else prop.rotation.z=spin*p.face
    }
    for(const s of fight.shots){
      if(s.i!==side)continue
      if(s.m.kind==='bull'){
        if(!bull)bull=makeBull()
        bull.animal.visible=true
        bull.run(s)
      }
      if(s.m.kind==='bola'){
        spinner.visible=true
        spinner.position.set(s.x,s.y+.56*Math.max(0,1-s.age*6),.434)
        spinner.scale.setScalar(1)
        spinner.rotation.z=-s.sign*s.age*26
      }
      if(s.m.kind==='lasso'){
        lace.visible=true
        lace.position.set(s.x,s.y+.068*Math.sin(s.age*19),.345)
        lace.scale.setScalar(1)
        lace.rotation.order='ZXY'
        lace.rotation.set(.74,.11,-.38*s.sign)
        connect(hand,vec(s.x-.49*s.sign,s.y+.227,.365))
      }
    }
  }
  return root
}
