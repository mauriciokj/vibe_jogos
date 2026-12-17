// Pooled comic marks in world space. Effects observe the fight but never affect it.
function createEffects(scene){
  const {T,TAU,PI,group,mesh,geometry}=Art
  const {clamp,roster}=Briga
  const root=group(scene)
  const disc=new T.CircleGeometry(1,22)
  const ring=new T.RingGeometry(.91,1,48)
  const spark=geometry([-1,0,0, -.21,.93,0, 1,0,0, -.25,-1,0],[0,1,2,0,2,3])
  const diamond=geometry([0,-1,0,1,0,0,0,1,0,-1,0,0],[0,1,2,0,2,3])
  const arc=new T.RingGeometry(.89,1,32,1,-1.04,2.08)
  const cream=0xfffbd7, fire=0xff582b, yellow=0xffcb27, ice=0x78faff
  const pool=[]
  let count=0,bursts=[]
  function mark(shape,x,y,w,h,color,opacity=1,angle=0,z=.58){
    if(!pool[count]){
      const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide})
      mat.forceSinglePass=true
      pool.push(mesh(root,shape,mat))
    }
    const piece=pool[count++]
    piece.visible=true
    piece.geometry=shape
    piece.renderOrder=count
    piece.material.color.set(color)
    piece.material.opacity=opacity
    piece.position.set(x,y,z)
    piece.rotation.z=angle
    piece.scale.set(w,h,1)
  }
  function event(e,fight,t){
    if(e.type==='land'){
      bursts.push({...e,t,dust:true,duration:.37})
    }
    if(e.type==='hit'){
      bursts.push({...e,t,sign:fight.players[e.i].face,duration:e.rapid?.19:e.m.cost===2?.51:e.blocked?.23:.31})
    }
    if(e.type==='fire'){
      const p=fight.players[e.i]
      if(p.id===3)bursts.push({m:e.m,t,i:e.i,x:p.x+p.face*(e.m.kind==='rocket'?1.86:e.m.kind==='shot'?1.14:1.52),
        y:1.61,sign:p.face,flash:true,duration:.108})
    }
  }
  function firePatch(s){
    const u=s.age-.64
    const fade=s.spent?clamp((s.impact+.51-s.age)*3.9,0,1):clamp((2.85-s.age)*4,0,1)
    const radius=.88*fade
    mark(disc,s.x,.067,radius*1.2,.124,fire,.65*fade)
    mark(ring,s.x,.07,radius,.12,yellow,fade)
    for(let j=-4;j<=4;j++){
      const phase=23*u+1.81*j
      const h=(.77-.081*Math.abs(j)+.17*Math.sin(phase)+.35*Math.max(0,1-u*3))*fade
      const x=s.x+j*radius*.19,turn=PI/2+.21*Math.sin(phase*.48)
      mark(spark,x,.086+h*.43,.57*h,.246*fade,0xff4022,.89,turn)
      mark(spark,x,.086+h*.27,.42*h,.155*fade,0xff941e,1,turn+.09)
      mark(spark,x,.084+h*.18,.26*h,.1*fade,0xffef68,1,turn-.08)
      const f=(u*1.8+(j+4)*.26)%1
      mark(spark,x+.114*Math.sin(phase),.27+.86*f,.056*fade,.018,yellow,1-f,turn)
    }
  }
  function ember(x,y,angle){
    const dx=Math.cos(angle),dy=Math.sin(angle)
    mark(spark,x-.32*dx,y-.32*dy,.52,.175,fire,.94,angle+PI)
    mark(spark,x-.23*dx,y-.23*dy,.41,.105,yellow,1,angle+PI)
    mark(disc,x,y,.236,.149,0x161228,1,angle)
    mark(disc,x,y,.205,.111,0x14c8d0,1,angle)
    mark(disc,x,y,.102,.121,0xf33729,1,angle)
    mark(spark,x,y,.073,.04,cream,1,angle+1.2)
    mark(disc,x+.235*dx,y+.235*dy,.104,.063,0x161228,1,angle)
    mark(disc,x+.262*dx,y+.262*dy,.057,.053,0x25c8bc,1,angle)
  }
  function bolt(x,y,end,phase,power){
    let px=x,py=y
    const n=14
    for(let j=1;j<=n;j++){
      const spread=Math.sin(j*PI/n)
      const xx=x+spread*(.19*Math.sin(phase+j*12.31)+(j%2?.12:-.12))
      const yy=y+(end-y)*j/n
      const len=Math.hypot(xx-px,yy-py),turn=Math.atan2(yy-py,xx-px)
      const cx=(px+xx)*.5,cy=(py+yy)*.5
      mark(spark,cx,cy,len*.93,.21*power,0xffb01c,.37,turn)
      mark(spark,cx,cy,len*.87,.097*power,0xffea36,.99,turn)
      mark(spark,cx,cy,len*.83,.048*power,0xfffff1,1,turn)
      if(j%3===1){
        const dir=j%2?1:-1
        mark(spark,xx+dir*.174,yy-.18,.36,.026*power,0xffffbc,.95,-dir*.81)
      }
      px=xx;py=yy
    }
  }
  function lightning(s){
    const {origin,goal:x,age}=s
    const phase=Math.floor(age*24)*2.17
    if(age<.28){
      const u=age/.28
      bolt(origin,2.44+4*u*u,2.67+12*u,phase,1-u*.78)
    }
    if(!s.spent){
      const progress=age/.65
      mark(disc,x,.056,.68,.106,0xff8b13,.28)
      mark(ring,x,.07,.68,.13,yellow,.99)
      mark(ring,x,.086,1.15-progress*.47,.219-progress*.09,cream,.86)
      for(const sign of [-1,1]){
        mark(spark,x+.646*sign,.23+.05*Math.cos(age*29),.151,.042,cream,1,PI*.5)
      }
      if(progress>.78)bolt(x,7,.075+(1-progress)*21,phase,.46)
    }else{
      const fade=clamp((.91-age)*5,0,1)
      mark(disc,x,1.93,.64*fade,2.25,0xffde34,.21*fade)
      bolt(x,6.5,.084,phase,fade)
      mark(ring,x,.07,1.21-.54*fade,.18,cream,fade)
      for(let j=-3;j<=3;j++)mark(spark,x+j*.17,.26,.48*fade,.064,0xffef59,.97,PI*.5-j*.3)
    }
  }
  function lightArrow(x,y,sign,power){
    const forward=sign===1?0:PI
    const amber=0xff7422
    mark(spark,x-sign*.36,y,.79,.15,amber,.45*power,forward)
    mark(spark,x-sign*.31,y,.62,.063,yellow,power,forward)
    mark(spark,x-sign*.29,y,.61,.023,cream,power,forward)
    mark(spark,x+sign*.063,y,.272,.146,amber,power,forward)
    mark(spark,x+sign*.063,y,.219,.095,cream,power,forward)
    for(const s of [-1,1]){
      mark(spark,x+sign*.012,y+s*.081,.202,.041,yellow,power,forward-s*.55)
      for(let n=0;n<3;n++)mark(spark,x-sign*(.54+.083*n),y+s*.052,.129,.043,n===1?cream:ice,power,forward-s*.71)
    }
  }
  function projectile(s,col,t){
    const {x,y,sign}=s
    const k=s.m.kind
    if(k==='arrow'){
      for(let n=0;n<7;n++){
        const distance=.37+n*.152
        mark(spark,x-sign*distance,y+Math.sin(t*24+n*2)*.085,.28,.017,n%2?cream:yellow,1-n*.13)
      }
      lightArrow(x,y,sign,1)
    }else if(k==='spirits'){
      const glow=clamp(Math.min(s.age,1.36-s.age)*6,0,1)
      for(let j=0;j<18;j++){
        const a=TAU*j/18+s.age*4.8
        const z=Math.cos(a)
        const dy=.76*Math.sin(2*a+j*1.9)
        mark(spark,x+.94*Math.sin(a),y+dy,.078,.025,j%2?0x88ffbe:yellow,glow,a,.78*z)
      }
      for(let j=0;j<2;j++){
        const a=s.age*5.7+j*PI-.67
        for(let n=1;n<7;n++){
          const u=a-.13*n
          mark(disc,x+1.06*Math.sin(u),y+.66+.23*Math.sin(u+.4),.11-n*.011,.038,j?0x78ff99:ice,.68*glow*(1-n*.12),0,.84*Math.cos(u))
        }
      }
    }else if(k==='lightning')lightning(s)
    else if(k==='molotov'){
      if(s.lit)firePatch(s)
      else ember(x,y,s.sign>0?.95-5*s.age:PI-.95+5*s.age)
    }else if(k==='bull'){
      for(let j=0;j<9;j++){
        const u=(s.age*3+j*.192)%1
        const r=.05+.13*u
        mark(disc,x-sign*(1.28+u*2.66),.08+u*u*.24,r*1.8,r,j%2?0xffdb87:0xbb896a,(1-u)*.74,0,.72)
      }
      for(let j=0;j<5;j++)mark(spark,x-sign*(2.4+.26*Math.sin(30*t+j)),.39+.23*j,.71,.024,j%2?yellow:cream,.63,0,-.66)
    }else if(k==='bola'||k==='lasso'){
      if(k==='bola')mark(arc,x,y,.38,.34,yellow,.7,t*24)
    }else if(k==='barrage'||k==='shot'){
      const h=y
      mark(spark,x-sign*.28,h,.58,.082,fire)
      mark(spark,x-sign*.13,h,.47,.046,yellow)
      mark(spark,x,h,.39,.025,cream)
      mark(disc,x+.256*sign,h,.076,.042,cream)
    }else if(k==='rocket'){
      for(let j=0;j<8;j++){
        const r=.11+j*.019
        mark(disc,x-sign*(.31+j*.16),y+.127*Math.sin(2*j+t*26),r,r,0x4c3652,.87-j*.092)
      }
      mark(spark,x-.53*sign,y,.93,.23,fire)
      mark(spark,x-.43*sign,y,.63,.14,yellow)
      mark(spark,x-.38*sign,y,.49,.1,cream)
      mark(disc,x,y,.45,.194,0x17152c)
      mark(disc,x+.03*sign,y,.38,.16,fire)
      mark(spark,x-.05*sign,y+.05,.28,.051,cream)
      mark(ring,x-.23*sign,y,.058,.19,yellow)
    }else{
      const h=k==='wave'?.48:.28
      for(let j=0;j<5;j++){
        const f=j*.2+.13*Math.sin(36*t+j)
        mark(spark,x-sign*(.23+.28*f),y+h*(f-.5)*1.5,.66+f*.32,.077,col,.76,(f-.5)*.26*sign)
      }
      mark(disc,x,y,.37,h,col)
      mark(ring,x,y,.395,h*1.14,cream,.9,t*6)
      mark(disc,x+.077*sign,y,.215,h*.68,cream)
      mark(arc,x,y,.46,h*1.31,cream,.92,sign===1?0:PI)
      mark(disc,x,.039,.47,.086,col,.38)
    }
  }
  function action(p,col,targetY){
    const {x,y,face,action:a}=p
    if(p.guard){
      mark(arc,x+face*.03,y+(p.low?1:1.48),.82,p.low?.62:.89,ice,.64,face===1?0:PI)
    }
    if(!a)return
    const {m,t}=a
    if(m.kind==='refuse')return
    if(m.steps)return scripted(a)
    const k=m.kind
    if(m.trail){
      const u=clamp(t/m.duration,0,1),alpha=Math.sin(u*PI)
      const raised=['raio','fogo','gelo'].includes(m.trail)
      const r=.49+.24*m.cost
      for(let j=0;j<12;j++){
        const angle=TAU*j/12+t*5,front=Math.cos(angle)
        const x0=x+face*(.38+r*front),y0=y+1.12+r*Math.sin(angle)+u*(raised?.77:.19)
        const wide=m.trail==='agua'||m.trail==='vento'
        const shape=wide?arc:m.trail==='sombra'?disc:spark
        mark(shape,x0,y0,(wide?.38:.16)*alpha,.053,j%4===0?cream:col,alpha*.9,angle+PI/2)
        if(m.trail==='estrelas')mark(spark,x0,y0,.12*alpha,.031,cream,alpha,angle)
      }
    }
    if(k==='arrow'&&t>.045&&t<.51){
      const u=clamp(t/m.start,0,1)
      const fade=clamp((.51-t)/.16,0,1)*u
      const cx=x+face*(.54+.09*u)
      for(const [scale,tint] of [[1,col],[.94,yellow]]){
        mark(arc,cx,1.66,.43*scale,.868*scale,tint,fade,face>0?0:PI,.13)
      }
      if(!a.fired)lightArrow(x+face*(.74+.24*u),1.66,face,fade)
    }
    if(k==='grapple'){
      if(a.grip&&a.grip.turn>0&&a.grip.drop<1){
        const u=a.grip.turn
        const power=Math.sin(PI*u)
        const tilt=(face===1?0:PI)+face*(1.61-2.28*u)
        mark(arc,x+face*.83,1.15,1.25,1.08,col,power*.88,tilt,-.59)
        mark(arc,x+face*.83,1.15,1.18,1,cream,power*.82,tilt-.13*face,-.59)
      }
      return
    }
    if(k==='lightning'&&t>.1&&t<.48){
      const size=Math.sin((t-.1)*PI/.38)
      const h=1.85+.66*Math.min(t/m.start,1)
      mark(disc,x+.54*face,h,.206*size,.218*size,yellow,.9)
      for(let j=0;j<4;j++)mark(spark,x+.54*face,h,.442*size,.047,cream,.96,j*.79+t*5)
    }
    if(k==='molotov'&&!a.fired&&t>.08){
      const u=clamp(t/m.start,0,1)
      ember(x+face*(u*1.38-.46),y+2.15-.19*u,face===1?.65:PI-.65)
    }
    if(k==='bull'&&t>.15&&t<.66){
      for(let j=0;j<3;j++){
        const u=((t-.15)*3+j/3)%1
        mark(arc,x+face*.51,y+2.18,.29+.82*u,.19+.43*u,cream,1-u,face>0?.32:PI-.32)
      }
    }
    if(m.cost&&t<m.start){
      const u=1-t/m.start
      mark(ring,x,y+1.22,u+.29,u+.29,col,.77*u,0,-.54)
      mark(ring,x,.04,1+u,(1+u)*.18,col,.96*u)
    }
    if(p.id===4&&k==='wave'){
      const rise=clamp(t/m.start,0,1)
      const fade=rise*clamp((m.start+.23-t)/.23,0,1)
      const turn=(face===1?0:PI)+face*(1.38*rise-.72)
      mark(arc,x,.99,1.29,1.25,col,fade,turn,-.51)
      mark(arc,x,.99,1.21,1.18,cream,fade*.8,turn-.12*face,-.51)
      mark(spark,x+.59*face,1.44,.86*fade,.04,0xffabff,fade,PI/2)
    }
    const beat=Briga.kickBeat(m,t)
    if(beat){
      const bandal=k==='bandal'
      const u=beat.u,flip=beat.index%2?1:-1
      const h=bandal?1.29+.09*(beat.index%3):1.64+.17*(beat.index%2)
      const fade=Math.sin(PI*u)**2
      const turn=(face===1?0:PI)+face*(u-.5)*flip*2.2
      const r=(bandal?1.16:1.48)*(.69+.31*fade)
      mark(arc,x+face*.14,h,r,.47,col,.87*fade,turn)
      mark(arc,x+face*.14,h,.92*r,.415,cream,.9*fade,turn+.12*face)
      if(k==='spiral'){
        for(let j=0;j<3;j++){
          const v=(u+j/3)%1
          mark(ring,x,.13+v*1.76,.86+.62*v,.19+v*.17,j===1?cream:col,.66*Math.sin(v*PI),face*.12,-.41)
          mark(spark,x-face*(.45+v),.36+.57*j,.87,.029,col,1-v)
        }
      }
      return
    }
    if(m.shot||t<m.start*.6)return
    const u=clamp((t-m.start*.6)/(.4*m.start+.3),0,1)
    if(u===1)return
    const fade=Math.sin(u*PI)
    if(k==='quake'){
      const progress=clamp((t-m.start*.6)/(.4*m.start),0,1)
      const r=m.range*progress*progress
      mark(ring,x,.09,r,.102*r,col,fade,0,-.41)
      mark(ring,x,.089,r*.94,.075*r,cream,.77*fade)
      for(let j=-9;j<=9;j++){
        const v=j/9
        const fly=clamp((progress-Math.abs(v)*.39)*1.6,0,1)
        const h=fade*fly*(.29+.39*Math.abs(Math.sin(j*2.1)))
        mark(spark,x+v*r,.1+h*.39,h,.078,col,fade,PI*.5-.6*v)
        mark(spark,x+v*r,.1+h*.28,h*.69,.041,yellow,fade,PI*.5-.6*v)
        mark(spark,x+v*r+.06,.22+h*1.32,.076*fade,.05,0xffc178,fade,t*13+j)
      }
    }else if(['round','spin','sweep','cyclone','kick','lowKick','duckKick'].includes(k)){
      const h=a.air?clamp(targetY+1.86-y,.86,1.86):k==='sweep'||k==='duckKick'?.31:k==='lowKick'?.49:k==='kick'?1.79:k==='cyclone'?1.78:1.65
      const r=Math.min(m.range-.18,k==='cyclone'?2.6:1.85)
      const turn=(face===1?0:PI)+face*(u-.5)
      mark(arc,x,y+h,r,.66,col,.76*fade,turn)
      mark(arc,x,y+h,r*.94,.56,cream,fade,turn-.12*face)
      if(k==='cyclone'||k==='spin')mark(ring,x,y+h,r,.48,col,fade*.6,-.29*face,-.57)
    }else if(m.index>=0){
      for(let j=0;j<6;j++){
        const v=(j-2.5)*.116
        mark(spark,x-face*(.55+v),y+1.53+v,.64+v,.041,j%2?cream:col,.6*fade,.112*face)
      }
      mark(arc,x+face*.77,y+1.45,m.range-1,.4,col,.87*fade,face===1?0:PI)
    }
  }
  function programmed(node,s){
    const {x,y,angle,radius:r,trail}=node,c=s.color
    for(let n=trail.length-1;n>=0;n-=2){
      const [tx,ty]=trail[n],d=r*(1-n/16)*.62
      mark(disc,tx,ty,d,d,c,.25*(1-n/16))
    }
    mark(disc,x,y,r*1.08,r*1.08,c,.15)
    if(s.shape==='ring'){
      mark(ring,x,y,r,r,c,.95)
      mark(arc,x,y,r*.83,r*.83,cream,.94,angle)
      for(let k=0;k<4;k++){
        const a=angle+k*PI/2
        mark(diamond,x+r*Math.cos(a),y+r*Math.sin(a),.24*r,.115*r,cream,.98,a)
      }
    }else if(s.shape==='star'){
      for(let k=0;k<3;k++)mark(spark,x,y,r,.27*r,c,1,angle+k*PI/3)
      mark(disc,x,y,r*.34,r*.34,cream)
    }else if(s.shape==='orb'){
      mark(disc,x,y,.82*r,.82*r,c,.94)
      mark(disc,x,y,.52*r,.52*r,cream)
      mark(arc,x,y,r,r,cream,1,angle)
    }else{
      mark(diamond,x,y,r,r*.43,c,.97,angle)
      mark(spark,x,y,r*.78,r*.21,cream,.94,angle)
      mark(arc,x,y,r,r,c,.86,angle)
    }
  }
  function scripted(a){
    for(const {s,ball,played,node,units} of a.track){
      if(units&&s.shape!=='robot'&&a.t<s.at+s.duration){
        for(const bot of units)if(bot.visible)programmed(bot,{...s,color:a.m.color})
      }
      if(node?.visible&&!played)programmed(node,s)
      if(!ball||played)continue
      const {x,y}=ball,c=a.m.color
      if(s.shape==='bomb'){
        mark(disc,x,y,.141,.141,0x130f23)
        mark(disc,x-.017,y+.027,.103,.104,0x383449)
        mark(disc,x-.052,y+.067,.027,.018,cream)
        mark(arc,x,y,.114,.114,c,1,-.9)
        mark(spark,x+.062,y+.151,.09,.022,fire,1,a.t*17)
        mark(spark,x+.062,y+.151,.059,.021,yellow,1,a.t*17+1.57)
      }else{
        if(s.shape==='star'){
          for(let j=0;j<3;j++)mark(spark,x,y,.21,.072,c,1,a.t*9+j*PI/3)
          mark(disc,x,y,.062,.062,cream)
        }else if(s.shape==='orb'){
          mark(disc,x,y,.186,.186,c)
          mark(arc,x,y,.143,.143,cream,.88,a.t*16)
        }else{
          const angle=s.shape==='shard'?Math.atan2(ball.top-ball.base+4*s.arc*(1-2*(a.t-s.at)/s.duration),ball.goal-ball.start):a.t*19
          mark(diamond,x,y,.26,.108,c,1,angle)
          mark(spark,x,y,.21,.048,cream,.88,angle)
        }
      }
    }
  }
  function visual(v){
    const {s,ref,sign}=v,u=v.age/s.duration
    const x=ref.x+s.x*sign,y=ref.y+s.y,opacity=Math.sin(Math.PI*u)**.61
    if(s.op==='draw'){
      mark(({ring,arc,disc,spark,diamond})[s.shape],x+sign*(s.endX-s.x)*u,y+(s.endY-s.y)*u,s.width,s.height,s.color,opacity,sign*TAU*u*s.turns)
      return
    }
    const r=s.radius
    if(s.fx==='smoke'||s.fx==='dust'||s.fx==='shadow'){
      const mist=s.fx==='smoke',cloud=s.fx==='shadow'?0x271c41:mist?0x828197:0xcb9769
      for(let j=0;j<16;j++){
        const a=j*2.411+u*.64,spread=(.25+.66*u)*r
        const px=x+Math.cos(a)*spread*(1+.15*Math.sin(j*91)),py=Math.max(.11,y+(.62*Math.sin(a)+.82*u-.26)*spread)
        const d=r*(.17+.145*Math.cos(j*3)**2+.161*u),z=j%3?-.48:.71
        mark(disc,px,py,d*1.05,d,0x1b1529,opacity*.8,0,z)
        mark(disc,px,py+d*.123,d,d*.92,j%2?s.color:cloud,opacity*.81,0,z+.01)
        mark(arc,px,py,d*.92,d*.88,cream,opacity*.34,1.95,z+.03)
      }
      return
    }
    if(s.fx==='wind'||s.fx==='water'){
      for(let j=0;j<6;j++){
        const a=TAU*(j/3-u*2.4),d=(.68+.09*j)*r
        mark(arc,x,y,d,d*(s.fx==='water'?.45:1),j%2?s.color:cream,.69*opacity,a*sign,j%2?-.24:1.2)
      }
      return
    }
    const n=s.fx==='lightning'?9:14
    for(let j=0;j<n;j++){
      const a=TAU*j/n+u*.33,dist=(.32+.81*u)*r
      const px=x+Math.cos(a)*dist,py=y+Math.sin(a)*dist+(s.fx==='fire'?u*.61:0)
      mark(spark,px,py,r*(s.fx==='ice'?.23:.16),r*.037,j%2?s.color:cream,opacity,a)
      if(s.fx==='stars')mark(spark,px,py,.13*r,.03*r,cream,opacity,a+PI/2)
    }
    mark(ring,x,y,r*u,r*u,s.color,opacity*.63)
  }
  function draw(fight,t){
    root.visible=!!fight
    if(!fight)return 0
    count=0
    let shake=0
    const color=i=>roster[fight.players[i].id].color
    fight.players.forEach((p,i)=>action(p,p.action?.m.color??color(i),fight.players[1-i].y))
    for(const v of fight.visuals)visual(v)
    for(const p of fight.players){
      if(p.armed){
        if(p.armed.marker?.visible)programmed(p.armed.marker,{shape:p.armed.m.reaction.shape,color:p.armed.m.color})
        const {left,m}=p.armed,pulse=.5+.5*Math.cos(left*TAU*(left<2?3:1))
        const y=p.y+(p.low?.99:1.55),x=p.x+p.face*.14
        mark(ring,p.x,p.y+.048,.78,.136,m.color,.61+.33*pulse)
        mark(disc,x,y,.108,.108,cream,.92,0,.78)
        mark(ring,x,y,.14,.14,m.color,1,0,.79)
        mark(arc,x,y,.2+.065*pulse,.2+.065*pulse,m.color,.93,left*3,.78)
        mark(arc,x,y,.2+.065*pulse,.2+.065*pulse,cream,.85,left*3+PI,.78)
      }
      if(p.rebuild){
        const u=1-p.rebuild/Briga.rebuildTime,w=Math.sin(PI*u)**.52
        const color=p.action?.m.color??fire
        for(let i=0;i<12;i++){
          const angle=TAU*(i/12+.27*u),spread=.15+w*(.88+i%3*.21)
          mark(spark,p.x+spread*Math.cos(angle),p.y+1.3+spread*Math.sin(angle),.039+w*.105,.025,i%2?color:cream,.84,angle)
        }
        mark(ring,p.x,p.y+.075,.96*w,.17*w,color,.84)
        mark(disc,p.x,p.y+1.29,.17*w,.17*w,cream,.94)
        mark(arc,p.x,p.y+1.29,.39*w,.39*w,color,.94,u*TAU*3)
      }
      if(p.lock)for(let i=0;i<3;i++){
        mark(arc,p.x,p.y+1.92-i*.48,.64,.16,ice,.82,TAU/3*i+t*4)
      }
    }
    for(const shot of fight.shots)projectile(shot,shot.m.color??color(shot.i),t)
    bursts=bursts.filter(b=>t<b.t+b.duration)
    for(const b of bursts){
      const u=(t-b.t)/b.duration
      const {x,y,blocked,flash}=b
      if(b.dust){
        for(let j=-5;j<=5;j++){
          const r=(1-u)*(.059+.014*Math.abs(j))
          mark(disc,x+j*(.162+.131*u),.08+Math.sin(PI*u)*(.13+.089*Math.cos(j*2)),1.65*r,r,0xffcd91,.49*(1-u))
        }
        mark(ring,x,.04,.82+u*1.21,.13+.08*u,cream,.62*(1-u))
        shake=Math.max(shake,.042*(1-u)**2)
        continue
      }
      const strong=b.m.cost===2&&!b.rapid&&!flash&&!blocked
      const r=(strong?1.48:b.rapid?.49:flash?.48:blocked?.58:.81)
      const col=blocked?ice:flash||b.m.kind==='rocket'?fire:b.m.color??color(b.i)
      const a=1-u
      if(!flash){
        shake=Math.max(shake,(strong?.09:blocked?.009:.031)*a*a)
        const s=(.2+Math.sqrt(u)*.72)*r
        mark(ring,x,y,s*(blocked?.42:1),s,col,a)
        if(strong)mark(ring,x,y,s*1.28,s*1.28,cream,a*.75)
      }
      const n=strong?19:flash?6:11
      for(let j=0;j<n;j++){
        const angle=.28+j*TAU/n
        const d=r*(.3+u*.69)*(.69+.27*Math.cos(j*19.4))
        const length=r*a*(j%3?.36:.52)
        mark(spark,x+Math.cos(angle)*d,y+Math.sin(angle)*d,length,length*.16,j%2?col:blocked?cream:yellow,Math.sqrt(a),angle)
      }
      mark(spark,x,y,.64*r*a,.11*r*a,cream,a,.29)
      mark(spark,x,y,.48*r*a,.08*r*a,cream,a,2.16)
    }
    for(let i=count;i<pool.length;i++)pool[i].visible=false
    return shake
  }
  return {draw,event,reset(){bursts=[]}}
}
