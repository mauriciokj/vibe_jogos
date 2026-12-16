const buildBay = (scene) => {
  const {T,PI,TAU,vec,group,mesh,box,ball,rod,tube,cylinder,torus,texture,geometry,bake} = Art
  let seed=135
  function rand() {seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const pick=a=>a[Math.floor(rand()*a.length)]
  const world=group(scene), skyGroup=group(scene), dock=group(scene,-30,16,0)
  const red=0xf73d26, yellow=0xffbd10, cream=0xfffae7, blue=0x057bb9, navy=0x193858
  const palette=[red,yellow,cream,0x09c7bc,blue,0xff7541]
  const ico=new T.IcosahedronGeometry(1,0)
  const blob=(o,c,x,y,z,w,h=w,d=w)=>{
    const b=mesh(o,ico,c,x,y,z)
    b.scale.set(w,h,d)
    b.rotation.y=rand()*PI
    return b
  }
  const sky=mesh(skyGroup,new T.SphereGeometry(730,40,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 v;
      void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`varying vec3 v;
      void main(){
        vec3 d=normalize(v);
        vec3 col=mix(vec3(.85,.969,1.),vec3(.28,.812,1.),smoothstep(-.07,.05,d.y));
        col=mix(col,vec3(.017,.55,.98),smoothstep(-.015,.145,d.y));
        gl_FragColor=vec4(col,1.);
      }`
  }))
  sky.castShadow=sky.receiveShadow=false
  sky.renderOrder=-5

  const waterMat=new T.ShaderMaterial({
    uniforms:{clock:{value:0}},
    vertexShader:`varying vec3 p;
      void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`varying vec3 p;
      uniform float clock;
      float hash(vec2 p){ vec3 p3=fract(vec3(p.xyx)*.1031);
        p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
          mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);}
      void main(){
        vec3 v=p-cameraPosition;
        float d=length(v.xz), t=clock*.6;
        float ripple=noise(vec2(p.x*.41+t*.09,p.z*.85-t));
        float n=noise(p.xz*.044+ripple*.17);
        vec3 teal=vec3(.026,.792,.82);
        vec3 blue=vec3(.012,.455,.825);
        vec3 color=mix(teal,blue,smoothstep(65.,203.,d+60.*(n-.5)));
        color+=.07*(ripple-.5)+vec3(.04,.1,.09)*smoothstep(.55,.73,n);
        float glint=noise(vec2(p.x*.66+t*.4,p.z*2.+ripple+t));
        color=mix(color,vec3(.84,1.,1.),.73*smoothstep(.80,.93,glint));
        color=mix(color,vec3(.64,.9,1.),smoothstep(160.,290.,d));
        gl_FragColor=vec4(color,1.);
      }`
  })
  const seaGeo=new T.PlaneGeometry(1500,1500)
  seaGeo.rotateX(-PI/2)
  const sea=mesh(scene,seaGeo,waterMat)
  sea.castShadow=sea.receiveShadow=false

  // Layered cloud banks with warm tops and cool undersides.
  const cloudGeo=new T.SphereGeometry(1,14,10)
  const cloudColor=[]
  for(let i=0;i<cloudGeo.attributes.position.count;i++){
    const f=cloudGeo.attributes.position.getY(i)
    cloudColor.push(...new T.Color(0xbce8ff).lerp(new T.Color(0xfffef5),Math.min(1,Math.max(0,f+.78))).toArray())
  }
  cloudGeo.setAttribute('color',new T.Float32BufferAttribute(cloudColor,3))
  const clouds=group(skyGroup)
  for(let i=0;i<38;i++){
    const a=i*TAU/38
    const size=8+rand()*14
    const c=group(clouds,335*Math.sin(a),rand()*21-4,335*Math.cos(a))
    c.rotation.y=a
    for(let j=-4;j<=4;j++){
      const f=(1-Math.abs(j)/5)*size
      const h=f*(.6+rand()*.7)
      mesh(c,cloudGeo,cream,j*size*.58,h*.46,rand()*12).scale.set(f*1.19,h,f)
    }
  }
  bake(clouds,false).material=new T.MeshBasicMaterial({vertexColors:true,fog:false})

  // Granite domes, a tree line and beaches made of concentric, irregular rings.
  function hill(x,z,w,h,d,green=false,far=false) {
    const o=group(world,x,0,z), n=28
    const phases=Array.from({length:n},()=>rand()-.5)
    const layers=[[-.06,1.14],[.023,1.1],[.05,1],[.16,.93],[.26,.8],[.54,.67],[.76,.55],[.91,.4],[.98,.25],[1,.08],[1,0]]
    const pos=[],idx=[],colors=[]
    layers.forEach(([y,r],j)=>{
      for(let i=0;i<n;i++){
        const a=TAU*i/n, k=pos.length/3
        let f=r*(1+.165*phases[i]+rand()*.057)
        if(green)f*=1-.59*y
        pos.push(w*(Math.sin(a)*f+.11*y),h*(y+rand()*(j>1?.031:.002)),d*(Math.cos(a)*f-.092*y))
        const forest=j<5||green||j>7
        const c=new T.Color(far?0x4d88a7:j<2?0xffda85:forest?(j<4?0x1e9654:0x60b534):0x797674)
        c.multiplyScalar(.7+.35*rand()+phases[i]*.37)
        colors.push(...c.toArray())
        if(j) {
          const l=i===0?k+n-1:k-1
          idx.push(l-n,k-n,k,l-n,k,l)
        }
      }
    })
    mesh(o,geometry(pos,idx,null,colors).toNonIndexed(),cream).geometry.computeVertexNormals()
    if(far)return
    for(let i=0;i<155;i++) {
      const a=rand()*TAU
      const j=pick([2,2,3,3,4,4,8,9])
      const [y,r]=layers[j]
      const f=r*(green?1-.59*y:1)
      const s=(.026+rand()*.082)*w
      blob(o,pick([0x428e36,0x60ac2b,0x188944,0x277846,0x99c93b]),w*(Math.sin(a)*f+.11*y),h*y,d*(Math.cos(a)*f-.092*y),s,s*.83,s)
    }
  }
  for(let i=0;i<27;i++){
    const a=i*TAU/27
    hill(110+Math.cos(a)*426,Math.sin(a)*354,53+rand()*59,4+rand()*11,63,true,true)
  }
  hill(-94,-164,28,28,26)
  hill(-65,-171,35,12,22,true)
  hill(-166,-133,29,12,26,true)
  hill(-195,-53,49,21,31)
  hill(-188,-25,34,8,21,true)
  hill(52,-92,35,24,15,true)
  hill(108,-78,27,32,23)
  hill(186,-125,42,23,26,true)
  hill(252,-68,36,23,23)
  hill(22,104,49,32,33)
  hill(117,84,36,15,27,true)
  hill(175,114,32,32,25)
  hill(278,64,38,28,25,true)
  // Cable car suspended between the peaks.
  const a0=[-65,13,-171], b0=[-91,30,-166]
  box(world,cream,-91,29,-166,5,2,2.5)
  box(world,red,-91,30.15,-166,5.5,.35,2.8)
  rod(world,navy,[-90,29,-166],[-90,32,-166],.12)
  const cable=[]
  for(let i=0;i<=10;i++){
    const p=vec(...a0).lerp(vec(...b0),i/10)
    p.y-=Math.sin(i*PI/10)*1.85
    cable.push(p.toArray())
    if(i===5) {
      rod(world,navy,p.toArray(),[p.x,p.y-1.25,p.z],.083)
      box(world,red,p.x,p.y-2.6,p.z,3.15,1.05,1.81)
      box(world,navy,p.x,p.y-1.8,p.z,3.14,1.01,1.8)
      box(world,cream,p.x,p.y-1.32,p.z,3.28,.22,1.93)
      for(const dx of [-1.3,-.51,.51,1.3])box(world,cream,p.x+dx,p.y-1.79,p.z,.13,1,1.85)
    }
  }
  tube(world,navy,cable,.07)
  function town(x,z,count) {
    for(let i=0;i<count;i++){
      const h=rand()*7+2, w=rand()*3+1.7
      const o=group(world,x+i*2.63,0,z+rand()*5)
      box(o,pick([0xffdbb5,cream,0xffad89,0xf7e796,0xb5d9e3]),0,h*.5,0,w,h,3)
      box(o,cream,0,h,0,w+.08,.3,3.14)
      for(let j=1;j<h-.8;j+=1.28)box(o,0x52789b,0,j,1.52,w*.81,.54,.09)
    }
  }
  town(-199,-116,19)
  town(-83,-154,10)
  town(41,-86,25)
  town(251,83,21)

  function sailboat(x,z,s) {
    const o=group(world,x,0,z)
    o.scale.setScalar(s)
    o.rotation.y=rand()*PI
    blob(o,cream,0,.24,0,2.87,.64,.98)
    box(o,navy,0,.5,0,3.67,.18,1.49)
    rod(o,cream,[0,.56,0],[0,6.05,0],.064)
    mesh(o,geometry([-.14,6,0,-2.18,1.27,0,-.14,1.26,.18,.18,5.47,0,.16,1.15,.08,2.35,1.15,0],[0,1,2,3,4,5,2,1,0,5,4,3]),cream)
    mesh(o,geometry([.2,5.5,.02,1.12,3.69,.044,.18,3.69,.07],[0,1,2,2,1,0]),pick(palette))
    blob(o,0x7decf9,0,.016,0,3.9,.017,1.4)
  }
  for(let i=0;i<41;i++){
    const x=-131+rand()*381
    sailboat(x,(i%2?1:-1)*(26+rand()*54+(x<0?32:0)),.51+rand()*.9)
  }
  sailboat(-47,-99,1.03)
  sailboat(-123,-54,1.2)
  for(let i=0;i<30;i++)for(const s of [-1,1]){
    const o=group(world,i*9,.05,s*16)
    cylinder(o,i%2?red:yellow,0,.36,0,.43,.78,.22,8)
    cylinder(o,cream,0,.45,0,.34,.19,.29,8)
    cylinder(o,navy,0,.05,0,.53,.15,.53,10)
  }
  bake(world,false)


  // Planks, nail heads, painted markings and timber grain.
  const plankTex=texture(2048,2048,(ctx,w,h)=>{
    ctx.fillStyle='#8d4d2b';ctx.fillRect(0,0,w,h)
    for(let i=0;i<16;i++){
      const y=i*128
      ctx.fillStyle=pick(['#d48d51','#d88d49','#e89f56','#dfa062','#dd9552'])
      ctx.fillRect(0,y+2,w,125)
      ctx.fillStyle='#ffc87b';ctx.fillRect(0,y+3,w,3)
      ctx.fillStyle='#a04d234d';ctx.fillRect(0,y+119,w,7)
      for(let j=0;j<67;j++){
        const x=rand()*w,v=y+rand()*116+6
        ctx.fillStyle=pick(['#9f451622','#fcca8942','#ffda942e'])
        ctx.beginPath();ctx.ellipse(x,v,4+rand()*142,.4+rand()*2.4,0,0,TAU);ctx.fill()
      }
      for(const x of [96,466,1572,1952]){
        for(const v of [28,102]) {
          ctx.fillStyle='#713618';ctx.beginPath();ctx.arc(x,v+y,5,0,TAU);ctx.fill()
          ctx.fillStyle='#b1845b';ctx.beginPath();ctx.arc(x,v+y-1,3.5,0,TAU);ctx.fill()
        }
      }
      const k=690+rand()*640
      ctx.strokeStyle='#843d2144';ctx.lineWidth=3
      for(let j=1;j<=3;j++){
        ctx.beginPath();ctx.ellipse(k,y+58,8*j*j,5*j,.01,0,TAU);ctx.stroke()
      }
    }
  })
  plankTex.wrapS=plankTex.wrapT=T.RepeatWrapping
  plankTex.repeat.set(1,4)
  const deck=mesh(dock,new T.PlaneGeometry(12,48,1,96),new T.MeshPhongMaterial({map:plankTex,shininess:4,specular:0x090705}),6,0,0)
  deck.rotation.order='YXZ';deck.rotation.set(-PI/2,PI/2,0)
  for(let i=-18;i<30;i++)box(dock,0x895036,i+.5,-.24,0,1,.46,12)
  for(const s of [-1,1]){
    for(let i=-18;i<30;i++)box(dock,cream,i+.5,.004,s*4.66,1,.008,.105)
    for(let i=-10;i<38;i++) {
      box(dock,i%2?cream:red,i-7.5,.015,s*5.74,1,.07,.53)
      if(i%4===0)box(dock,cream,i-7.5,.007,s*3.58,1.62,.006,.14)
    }
    for(const x of [4.9,5.7,6.5,16,17,18,26,27]){
      box(dock,cream,x,.007,s*.81,.34,.008,1.97).rotation.y=-s*.6
    }
    for(let i=-2;i<7;i++){
      const x=i*6-7
      box(dock,0x804628,x,-8,s*5.56,.36,16,.36)
      if(i<6) rod(dock,0x77401f,[x,-8,s*5.56],[x+6,-.21,s*5.56],.21)
    }
  }
  // Bunting along the edge of the platform.
  function flags(x,z,end,height) {
    const line=[]
    for(const at of [x,end]){
      cylinder(dock,0x9d5032,at,height/2,z,.095,height+.44)
      ball(dock,yellow,at,height+.23,z,.157)
      for(let j=0;j<3;j++) cylinder(dock,cream,at,height-j*.068,z,.105,.049)
    }
    const y=t=>height-.71*Math.sin(t*PI)
    const size=Math.round((end-x)/.64)
    for(let i=0;i<=size;i++) {
      const f=i/size, xx=x+f*(end-x)
      line.push([xx,y(f),z])
      if(i===size)break
      mesh(dock,
        geometry([xx,y(f),z,xx+.55,y(f+1/size),z,xx+.24,y(f+.5/size)-.58,z+.17],[0,1,2,0,2,1]),[red,yellow,0x00c5bb,cream,0xff6721,blue][i%6])
    }
    tube(dock,navy,line,.017)
  }
  flags(-20,-5.83,-10,2.46)
  flags(8,-5.83,15,2.3)
  flags(15,-5.83,26,2.3)
  flags(8,5.83,18,2.3)
  flags(18,5.83,28,2.3)
  for(let x=0;x<24;x++){
    for(let i=0;i<2;i++) box(dock,(x+i)%2?navy:cream,29.74-i*.46,.012,x*.46-5.3,.46,.015,.46)
  }
  const ramp=bake(dock)
  // Deform both the painted surface and the wooden structure to match the physics.
  for(const part of [ramp,deck]){
    const attr=part.geometry.attributes.position
    part.updateMatrix()
    const inv=part.matrix.clone().invert()
    for(let i=0;i<attr.count;i++){
      const v=vec().fromBufferAttribute(attr,i).applyMatrix4(part.matrix)
      v.y+=Flight.ramp(v.x-30)-16
      v.applyMatrix4(inv)
      attr.setXYZ(i,v.x,v.y,v.z)
    }
    part.geometry.computeVertexNormals()
  }

  const balloons=[]
  for(const [x,y,z,s,c] of [[-104,23,-65,.53,red],[-63,18,-71,.61,0xff562a],[64,27,-32,1,yellow],[137,29,44,1.46,red],[-71,20,7,.44,blue],[238,22,-32,.8,0x0bc4b5]]) {
    const o=group(scene,x,y,z)
    o.scale.setScalar(s)
    for(let i=0;i<12;i++){
      const a=TAU*i/12
      const strip=group(o)
      strip.rotation.y=a
      ball(strip,i%2?c:cream,0,0,1.61,.98,3.44,1.64)
      rod(strip,i%2?c:cream,[0,-4.44,.29],[0,-.61,1.65],.244,1.43,10)
      if(i%3===0)rod(strip,navy,[0,-4.28,.48],[0,-5.51,.58],.052)
    }
    box(o,0x9f592c,0,-5.81,0,1.39,1.03,1.39)
    box(o,0xe8a051,0,-5.45,0,1.47,.23,1.47)
    bake(o,false)
    balloons.push({o,y})
  }
  // Spectator stands, grouped by animation phase to keep the draw count low.
  const stands=group(scene), crowds=Array.from({length:4},()=>group(scene))
  for(const side of [-1,1]){
    for(let row=0;row<3;row++){
      const z=side*(6.88+row*1.04)
      box(stands,navy,-11,14.24+row*.61,z,17,1.48,1.13)
      box(stands,cream,-11,14.99+row*.61,z,17,.12,1.19)
      for(let j=0;j<18;j++){
        const x=-19.11+j*.94, y=15+row*.61
        const fan=group(pick(crowds),x,y,z)
        fan.rotation.y=(side<0?0:PI)+rand()*.56-.28
        fan.scale.setScalar(.71+rand()*.32)
        const skin=pick([0xed9957,0x9d593d,0xffbd82,0x713a29])
        const hair=pick([0x352334,0x57241c,0xf7ae32,navy])
        const shirt=pick(palette)
        for(const s of [-1,1]){
          box(fan,navy,.11*s,.31,0,.16,.76,.22)
          const hand=[.45*s,.95+rand()*.82,.11]
          rod(fan,skin,[.2*s,1,0],hand,.066,.075,6)
          blob(fan,skin,...hand,.094)
        }
        cylinder(fan,shirt,0,.87,0,.22,.64,.27,7)
        blob(fan,skin,0,1.35,0,.27,.31,.27)
        blob(fan,hair,0,1.5,-.026,.293,.17,.285)
        box(fan,navy,0,1.365,.22,.39,.079,.042)
        if(rand()>.55){
          cylinder(fan,pick(palette),0,1.59,.035,.29,.15,.19,8)
          box(fan,cream,0,1.53,.24,.4,.046,.34)
        }
      }
    }
    for(let i=0;i<5;i++){
      const x=-19+i*4
      box(stands,0x713f28,x,7,side*8.92,.38,15,.38)
      box(stands,0x713f28,x,7,side*6.35,.38,15,.38)
    }
    for(let i=0;i<10;i++)box(stands,i%2?yellow:red,-18.65+i*1.7,15.51,side*6.24,1.7,1.54,.14)
  }
  bake(stands,false)
  for(const o of crowds)bake(o,false)
  const confetti=new T.InstancedMesh(new T.BoxGeometry(.12,.23,.025),new T.MeshBasicMaterial(),135)
  const particles=[]
  for(let i=0;i<confetti.count;i++){
    confetti.setColorAt(i,new T.Color(pick(palette)))
    particles.push([i%2?-1:1,rand()*6,rand()*8,rand()*7,rand()*4])
  }
  confetti.frustumCulled=false
  scene.add(confetti)
  const paper=new T.Object3D()
  return {update(t,camera,state){
    stands.visible=state.x<18
    crowds.forEach((o,i)=>{
      o.visible=stands.visible
      o.position.y=.057+.104*Math.sin(7*t+i*2)
    })
    confetti.visible=(state.mode==='run'&&state.x>-12)||(state.mode==='flight'&&state.air<.7)
    if(confetti.visible){
      const age=state.mode==='run'?(state.x+12)/22:.55+state.air
      particles.forEach(([s,x,h,v,phase],i)=>{
        paper.position.set(x-4+age*v,14+age*(5+h)-8*age*age,s*(5.2-age*v))
        paper.rotation.set(age*v+phase,age*12,age*h+phase)
        paper.updateMatrix()
        confetti.setMatrixAt(i,paper.matrix)
      })
      confetti.instanceMatrix.needsUpdate=true
    }
    waterMat.uniforms.clock.value=t
    skyGroup.position.copy(camera.position)
    for(const {o,y} of balloons)o.position.y=y+.48*Math.sin(t*.58+y)
  }}
}
