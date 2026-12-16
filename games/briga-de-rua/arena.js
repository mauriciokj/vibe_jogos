const Arena=(()=>{
  const {T,PI,TAU,vec,mesh,box,ball,group,rod,texture,bake}=Art
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.05,85)
  const canvas=document.getElementById('stage')
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
  const background=new T.TextureLoader().load('./assets/laje.png')
  background.colorSpace=T.SRGBColorSpace
  scene.background=background
  const floor=group(scene)
  let seed=1121
  const rng=()=>{seed=seed*16807%2147483647;return seed/2147483647}
  const concrete=texture(2048,1024,(c,w,h)=>{
    c.fillStyle='#43334a';c.fillRect(0,0,w,h)
    for(let j=0;j<7;j++)for(let i=0;i<10;i++){
      const x=i*235-85,y=j*188-25
      c.fillStyle=['#5c4960','#524155','#564258','#503c53'][Math.floor(rng()*4)]
      c.fillRect(x,y,233,185)
      c.fillStyle='#ffb99c66';c.fillRect(x,y+1,233,2)
    }
    const glow=c.createRadialGradient(720,220,0,720,220,710)
    glow.addColorStop(0,'#ff9f51b3');glow.addColorStop(1,'#ed5c4300')
    c.fillStyle=glow;c.fillRect(0,0,w,h)
    c.lineWidth=10;c.strokeStyle='#ffb92cbf'
    c.beginPath();c.arc(w/2,h/2,316,0,TAU);c.stroke()
    c.beginPath();c.moveTo(0,279);c.lineTo(w,279);c.moveTo(0,758);c.lineTo(w,758);c.stroke()
    c.save();c.translate(1024,520);c.rotate(-.13)
    c.fillStyle='#f4c9a74f';c.font='italic 900 125px Impact, sans-serif';c.textAlign='center';c.fillText('RUA',0,44)
    c.restore()
    for(let i=0;i<43500;i++){
      c.fillStyle=i%2?'#0d0a2033':'#ffb28929'
      c.fillRect(rng()*w,rng()*h,rng()*7+.3,rng()*3+.5)
    }
    for(let i=0;i<55;i++){
      let x=rng()*w,y=rng()*h
      c.beginPath();c.moveTo(x,y)
      for(let j=0;j<7;j++){x+=rng()*26-8;y+=rng()*13-2;c.lineTo(x,y)}
      c.strokeStyle='#18152e85';c.lineWidth=rng()*2;c.stroke()
    }
  })
  const plane=mesh(floor,new T.PlaneGeometry(21,11),new T.MeshBasicMaterial({map:concrete}))
  plane.rotation.x=-PI/2
  // Continue the terrace below the action when the camera pulls back on tall screens.
  const apron=texture(512,512,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h)
    g.addColorStop(0,'#46374d')
    g.addColorStop(.21,'#30253f')
    g.addColorStop(.6,'#181122')
    g.addColorStop(1,'#100b19')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    for(let y=0;y<h;y+=22){
      c.fillStyle='#0f0a17a1';c.fillRect(0,y,w,1)
      for(let x=(y%44?31:0);x<w;x+=62)c.fillRect(x,y,1,22)
    }
    c.fillStyle='#c7883b';c.fillRect(0,3,w,2)
  })
  mesh(floor,new T.PlaneGeometry(21,45),new T.MeshBasicMaterial({map:apron}),0,0,28).rotation.x=-PI/2
  const wall=group(floor),navy=0x171024
  box(wall,0x49334b,0,.122,-3.1,20,.274,.28)
  box(wall,0xff9353,0,.259,-3.1,20,.027,.302)
  for(let i=-4;i<=4;i++){
    const x=i*2.25
    rod(wall,navy,[x,.2,-3.1],[x,1.18,-3.1],.044)
    box(wall,0x2d1f35,x,.714,-3.1,.136,.28,.133)
    if(i<4){
      for(let j=0;j<7;j++){
        const t=j/7,v=(j+1)/7
        const cable=f=>[x+2.25*f,1.122-.236*Math.sin(PI*f),-3.11]
        rod(wall,navy,cable(t),cable(v),.012)
        if(j%2)ball(wall,0xffbb54,...cable(t),.038,.073,.038)
      }
    }
  }
  for(const y of [.53,.847])rod(wall,navy,[-10,y,-3.1],[10,y,-3.1],.023)
  bake(wall,false)
  scene.add(new T.HemisphereLight(0xffdbbe,0xd86265,1.77))
  const key=new T.DirectionalLight(0xffd190,1.75);key.position.set(-4,6,-4);scene.add(key)
  const shadowTex=texture(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'#09051cf5');g.addColorStop(.56,'#130920a1');g.addColorStop(1,'#1c0b1600')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  const shadows=[0,1].map(()=>{
    const shadow=mesh(floor,new T.PlaneGeometry(2.46,1.13),new T.MeshBasicMaterial({transparent:true,map:shadowTex,depthWrite:false}))
    shadow.rotation.x=-PI/2
    return shadow
  })
  let gym,country,forest
  const models=[]
  const effects=createEffects(scene)
  const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
  function actor(id){
    if(!models[id])models[id]=Fighters.build(scene,id)
    const model=models[id]
    model.root.visible=true
    return model
  }
  function resize(){
    const {width,height}=canvas.getBoundingClientRect()
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.7,2250/width))
    renderer.setSize(width,height,false)
    camera.aspect=width/height
    camera.updateProjectionMatrix()
    const crop=camera.aspect/(1672/941)
    background.repeat.set(Math.min(1,crop),Math.min(1,1/crop))
    background.offset.set((1-background.repeat.x)*.46,(1-background.repeat.y)*.43)
  }
  resize()
  function draw(t,id,fight,spin=0){
    for(const m of models)if(m)m.root.visible=false
    const aspect=camera.aspect
    const narrow=aspect<=1
    const practice=fight?.mode==='training'
    if(country)country.visible=false
    if(practice&&!gym)gym=practiceRing(floor)
    if(gym)gym.visible=practice
    plane.visible=wall.visible=!practice
    floor.visible=!!fight
    const spirits=fight?.shots.find(s=>s.m.kind==='spirits')
    if(spirits&&!forest)forest=createForest(scene)
    forest?.animate(spirits)
    const shake=effects.draw(fight,t)
    camera.clearViewOffset()
    if(!fight){
      const hero=actor(id)
      const p={x:0,y:0,walk:0,stun:0,face:1,flash:0}
      Fighters.pose(hero,p,t,{menu:true})
      hero.root.rotation.y=spin
      const vh=narrow?5.45:2.91
      camera.position.set(0,1.64,vh/Math.tan(PI/12)/2)
      camera.lookAt(0,1.59,0)
      camera.setViewOffset(aspect*1000,1000,narrow?0:aspect*1000*.247,narrow?208:0,aspect*1000,1000)
    }else{
      const [a,b]=fight.players
      const out=['ko','result'].includes(fight.state)
      const mid=(a.x+b.x)/2
      const camX=Briga.clamp(mid,-4.45,4.45)
      const jump=(fight.grab?.48:1)*Math.max(a.y,b.y)
      const gap=Math.abs(a.x-b.x)
      const prone=Math.max(...fight.players.map(p=>p.fall?Math.min(1,p.fall.age/.42)*Math.min(1,out?1:(1.02+p.fall.land-p.fall.age)/.48):0))
      const height=Math.max(practice&&narrow?7.35+jump*1.21:4.43+gap*.096+jump*.62,(gap+Math.max(narrow?2.39:3.28,3.95*prone))/aspect)
      const distance=height/Math.tan(PI/12)/2
      const aim=practice&&narrow?height*.074:(practice?1.19:1.39)+jump*.41
      camera.position.set(camX,aim+distance*.125,distance)
      camera.lookAt(camX,aim,0)
      if(shake&&!reduceMotion.matches){
        camera.position.x+=shake*Math.sin(t*128)
        camera.position.y+=shake*Math.cos(t*133)
      }
      for(const [i,p] of fight.players.entries()){
        const model=actor(p.id)
        Fighters.pose(model,p,t,{
          final:out,
          win:out&&fight.winner===i?Math.min(1,fight.age*1.8):0
        })
        const flat=p.fall?prone:0
        shadows[i].position.set(p.x-.21*flat*p.face,.009,0)
        shadows[i].scale.set(1+.53*flat,1+.58*flat,1)
        shadows[i].material.opacity=1-p.y*.31
      }
    }
    if(fight?.players.some(p=>p.id===0)){
      if(!country)country=campo(scene,shadowTex)
      country.visible=true
      country.animate(fight,models)
    }
    renderer.render(scene,camera)
  }
  return {draw,resize,effects}
})()
