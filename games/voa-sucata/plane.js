const buildPlane = (parent, {body,wing,tail}) => {
  const {T,PI,TAU,group,mesh,box,ball,rod,tube,torus,texture,geometry,bake} = Art
  const root=group(parent), frame=group(root)
  const red=[0xe63324,0x00a699,0x2381da][body], gold=0xffba15, white=0xfff3d6
  const steel=0xb9cfdb, ink=0x192844, black=0x252333, wood=0x924321, brown=0x512c2a
  const sides=[-1,1]
  const gloss={shininess:36, specular:0x343030}
  function paint(ctx,c) {ctx.fillStyle='#'+c.toString(16).padStart(6,'0')}
  function stripe(ctx,c,points) {
    paint(ctx,c)
    ctx.beginPath()
    for(const v of points) ctx.lineTo(...v)
    ctx.closePath()
    ctx.fill()
  }

  // Cross-sections of three different improvised hulls, from stern to nose.
  const profiles=[
    [[-3.05,.09,1.44],[-2.92,.19,1.44],[-2.5,.23,1.42],[-1.5,.39,1.36],[-.85,.56,1.32],[-.32,.69,1.32],[.4,.77,1.32],[1.22,.76,1.32],[1.76,.67,1.32]],
    [[-2.86,.12,1.63],[-2.67,.28,1.55],[-2.15,.48,1.41],[-1.43,.62,1.36],[.46,.7,1.33],[1.15,.75,1.39],[1.65,.64,1.44]],
    [[-3.03,.12,1.52],[-2.46,.27,1.47],[-1.33,.39,1.39],[-.29,.63,1.28],[.75,.76,1.32],[1.34,.75,1.35],[1.85,.62,1.35]]
  ]
  const profile=profiles[body]
  const nose=profile.at(-1)[0], cy=profile.at(-1)[2]
  const livery=texture(2048,512,(ctx,w,h)=>{
    for(let side=0;side<2;side++){
      ctx.save()
      if(side){ ctx.translate(w,0);ctx.scale(-1,1) }
      paint(ctx,red)
      ctx.fillRect(0,0,w/2,h)
      stripe(ctx,white,[[0,181],[555,249],[680,206],[830,256],[1024,245],[1024,310],[820,325],[680,275],[550,309],[0,236]])
      stripe(ctx,gold,[[0,194],[555,264],[680,220],[830,272],[1024,261],[1024,292],[820,311],[680,258],[550,292],[0,223]])
      if(body===2){
        stripe(ctx,ink,[[768,326],[1024,290],[1024,440],[925,436]])
        for(let i=0;i<6;i++){
          const x=775+42*i
          stripe(ctx,white,[[x,324-i*6],[x+42,318-i*6],[x+25,357+i*7]])
        }
      }
      paint(ctx,white)
      ctx.beginPath();ctx.ellipse(692,261,104,137,0,0,TAU);ctx.fill()
      paint(ctx,ink)
      ctx.save()
      ctx.translate(692,261)
      ctx.scale(.74,1)
      ctx.font='italic 1000 177px Arial,sans-serif'
      ctx.textAlign='center'
      ctx.fillText('07',0,62)
      ctx.restore()
      for(let i=0;i<4;i++)for(let j=0;j<14;j++){
        if((i+j)%2===0) {paint(ctx,white);ctx.fillRect(880+i*36,j*39,36,39)}
      }
      ctx.restore()
    }
  })
  {
    const pos=[],idx=[],uv=[]
    for(let s=0;s<2;s++){
      const offset=pos.length/3
      profile.forEach(([x,r,y],i)=>{
        for(let j=0;j<=32;j++){
          const a=(s+j/32)*PI-PI/2
          const v=Math.sin(a)
          pos.push(x,y+r*v,Math.cos(a)*r*(body===1?1.14:1))
          uv.push(.5*(s+(x+3.1)/(nose+3.11)),.5+(y+r*v-1.32)/1.6)
          const k=offset+i*33+j
          if(i&&j) idx.push(k-34,k-1,k,k-34,k,k-33)
        }
      })
    }
    mesh(frame,geometry(pos,idx,uv),new T.MeshPhongMaterial({map:livery,...gloss}))
  }
  const ringX=(x,y,r,t,c)=>{torus(frame,c,x,y,0,r,t).rotation.y=PI/2}
  if(body===1) {
    const lip=torus(frame,white,-.56,1.84,0,1,.078)
    lip.rotation.x=PI/2
    lip.scale.set(2.01,.65,1.4)
    tube(frame,steel,[[-1.86,1.71,0],[-1.86,2.11,0],[-1.67,2.2,0],[-1.6,2.03,0]],.054)
    for(const s of sides) {
      ball(frame,white,-1.27,.83,s*.41,.14,.26,.14)
      ball(frame,white,1.14,.83,s*.41,.14,.26,.14)
    }
  }
  if(body===2) for(const s of sides){
    ball(frame,white,1.17,1.59,s*.69,.21,.18,.044)
    ball(frame,ink,1.22,1.58,s*.725,.12,.124,.04)
    box(frame,ink,1.12,1.74,s*.71,.46,.058,.045).rotation.z=-.32
  }
  // Engine cowling, radial cylinders and a freewheeling propeller.
  const axle=(x,l,r,c,r2=r)=>rod(frame,c,[x,cy,0],[x+l,cy,0],r,r2,48)
  axle(nose-.05,.18,.694,steel)
  axle(nose+.1,.22,.7,red,.62)
  axle(nose+.32,.018,.57,ink)
  ringX(nose+.31,cy,.556,.057,steel)
  ringX(nose-.025,cy,.7,.027,ink)
  for(let i=0;i<12;i++){
    const a=TAU*i/12
    ball(frame,steel,nose+.308,cy+Math.cos(a)*.416,Math.sin(a)*.416,.055,.072,.072)
    ball(frame,ink,nose+.033,cy+Math.cos(a)*.697,Math.sin(a)*.697,.028,.029,.029)
  }
  axle(nose+.3,.21,.2,steel)
  const prop=group(root,nose+.51,cy,0)
  for(const s of sides) {
    const blade=group(prop)
    blade.rotation.x=s<0?PI:0
    ball(blade,ink,0,.625,0,.074,.56,.14)
    ball(blade,gold,0,1.096,0,.057,.149,.104).rotation.x=.01
    ball(blade,white,0,.978,0,.068,.056,.121)
  }
  ball(prop,red,.088,0,0,.32,.266,.266)
  ball(prop,white,.387,0,0,.038,.076,.076)
  bake(prop)

  // Ribbed canvas wings with a cambered profile, rounded tips and sewn-in stripes.
  const span=[4.14,4.86,3.45][wing]
  function airfoil(x,y,length,chord,top,small=false) {
    const pos=[],idx=[],uv=[]
    const tex=texture(512,1024,(ctx,w,h)=>{
      paint(ctx,top?gold:white)
      ctx.fillRect(0,0,w,h)
      for(let j=0;j<10;j++){
        ctx.fillStyle='#91360728';ctx.fillRect(0,j*100,w,4)
        ctx.fillStyle='#fff4b858';ctx.fillRect(0,j*100+4,w,5)
      }
      paint(ctx,red);ctx.fillRect(0,0,w,135);ctx.fillRect(0,191,w,46)
      paint(ctx,white);ctx.fillRect(0,135,w,56);ctx.fillRect(0,237,w,18)
      ctx.strokeStyle='#782c2955';ctx.lineWidth=3
      ctx.strokeRect(-5,80,98,552)
      if(!small){
        ctx.fillStyle='#fff5d599'
        ctx.fillRect(w-50,0,18,h)
        ctx.fillStyle='#9d471f44'
        for(let i=10;i<1024;i+=22)ctx.fillRect(98,i,6,6)
      }
    })
    for(let i=0;i<=56;i++){
      const f=i/28-1, u=Math.abs(f), round=Math.sqrt(Math.max(0,1-Math.pow(Math.max(0,u-.92)/.08,2)))
      const scale=(1-(wing===1?.4:.15)*u)*(.12+.88*round)
      const offset=small?-.28*u:wing===2?-1.68*u:-.16*u
      for(let j=0;j<=24;j++){
        const a=j/24*TAU, t=Math.cos(a)
        pos.push(x+offset+chord*scale*t*.5, y+u*u*(small?.055:wing===1?.61:.22)+chord*scale*(.067*Math.sin(a)*(1+.34*t)+.023*(1-t*t)), f*length)
        uv.push(.5+.5*t,u)
        const k=i*25+j
        if(i&&j)idx.push(k-26,k,k-1,k-26,k-25,k)
      }
    }
    mesh(frame,geometry(pos,idx,uv),new T.MeshPhongMaterial({map:tex,side:T.DoubleSide,shininess:14}))
  }
  airfoil(.39,.99,span,[1.49,1.34,1.81][wing],true)
  airfoil(-2.52,1.42,tail===1?1.62:1.18,.93,true,true)

  function fin(z,scale) {
    const f=group(frame,-2.47,1.42,z)
    f.scale.setScalar(scale)
    const shape = new T.Shape()
    shape.moveTo(-.69,.05)
    shape.lineTo(-.6,1.04)
    shape.bezierCurveTo(-.58,1.39,-.29,1.47,.02,1.18)
    shape.lineTo(.88,.05)
    shape.closePath()
    mesh(f,new T.ExtrudeGeometry(shape,{depth:.088,bevelSegments:3,bevelSize:.04,bevelThickness:.04}),red,0,0,-.044)
    for(const s of sides){
      box(f,white,-.199,.72,s*.085,.77,.27,.009).rotation.z=-.16
      box(f,gold,-.199,.72,s*.092,.77,.12,.009).rotation.z=-.16
    }
    if(tail===2) f.rotation.z=.25
  }
  if(tail===1) for(const s of sides)fin(s*1.23,.8)
  else fin(0,tail===2?1.25:1)
  ball(frame,red,-2.84,1.45,0,.31,.2,.195)
  for(const s of sides) {
    // Rigging, struts and landing gear.
    const rise=.99+.66**2*(wing===1?.61:.22)
    const mid=.39-.66*(wing===2?1.68:.16)
    const reach=[.422,.305,.51][wing]
    for(const side of sides){
      const end=[mid+side*reach,rise+.049,s*span*.66]
      rod(frame,wood,[side>0?1.16:-.38,side>0?1.79:1.71,s*.37],end,.038)
      ball(frame,steel,...end,.069)
    }
    rod(frame,brown,[-1.92,1.36,s*.135],[-2.59,1.434,s*1.03],.025)
    const p=[.88,.38,s*.94]
    rod(frame,ink,[-.52,.99,s*.353],p,.062)
    rod(frame,steel,[1.18,.96,s*.37],p,.071)
    rod(frame,red,[1.18,.96,s*.37],[.98,.576,s*.75],.081)
    torus(frame,black,...p,.272,.109)
    rod(frame,steel,[.88,.38,s*.85],[.88,.38,s*1.033],.214,.214,28)
    ball(frame,red,.88,.38,s*1.036,.142,.142,.047)
    ball(frame,white,.88,.38,s*1.079,.051,.051,.02)
  }
  rod(frame,brown,[-2.27,1.39,0],[-2.64,.212,0],.062)
  torus(frame,black,-2.64,.22,0,.158,.066)
  ball(frame,steel,-2.64,.22,0,.11,.11,.064)

  // Open cockpit and pilot, looking out over the water.
  const seat=torus(frame,brown,-.26,1.917,0,.507,.072)
  seat.rotation.x=PI/2
  seat.rotation.y=-.16
  ball(frame,ink,-.26,1.89,0,.53,.19,.495)
  ball(frame,0xf7801a,-.25,2.03,0,.334,.345,.38)
  for(const s of sides) ball(frame,brown,.093,2.035,s*.322,.16,.135,.119)
  const head=group(root,-.25,2.57,0)
  const skin=0xc47244
  ball(head,brown,-.039,.045,0,.488,.505,.489)
  ball(head,skin,.101,-.036,0,.43,.418,.443)
  ball(head,gold,-.01,.181,0,.51,.434,.509)
  tube(head,red,[[-.49,.31,0],[-.3,.534,0],[0,.588,0],[.31,.511,0],[.477,.3,0]],.049)
  for(const s of sides){
    ball(head,brown,-.096,-.011,s*.425,.182,.288,.095)
    ball(head,steel,-.102,-.036,s*.488,.147,.168,.044)
    ball(head,ink,-.106,-.036,s*.524,.088,.101,.028)
    const visor=group(head,.41,.094,s*.232)
    visor.rotation.y=-s*.475
    ball(visor,brown,0,0,0,.131,.228,.252)
    ball(visor,white,.044,0,0,.129,.206,.23)
    ball(visor,0x143455,.079,0,0,.115,.179,.208)
    ball(visor,0x31adcf,.1,.044,0,.094,.124,.183)
    ball(visor,0xfffbee,.191,.078,s*.032,.015,.048,.046)
    ball(head,0xe35332,.415,-.146,s*.261,.041,.053,.073)
  }
  ball(head,0xdf8450,.515,-.099,0,.089,.087,.086)
  tube(head,brown,[[.449,-.202,-.144],[.451,-.252,0],[.449,-.202,.144]],.022)
  const scarf=0x00c5be
  ball(frame,scarf,-.294,2.167,0,.422,.146,.425)
  ball(frame,scarf,-.669,2.196,.11,.166,.154,.147)
  for(let i=0;i<2;i++) {
    const cloth=tube(frame,i?0x008a98:scarf,[[-.68,2.21,.1],[-1.05,2.38,.09],[-1.44,2.4-i*.21,.08],[-1.94+i*.27,2.58-i*.4,.09]],.087)
    cloth.scale.z=.53
  }
  bake(head)
  bake(frame)
  return {root,prop,head,span}
}
