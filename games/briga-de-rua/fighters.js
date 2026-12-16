/* Sculpted cross sections, baked per bone. The local stage points right (+X).
   Character faces are sculpted towards +Z then turned into guard. */
const Fighters=(()=>{
  const {T,PI,TAU,vec,group,mesh,box,ball,rod,tube,torus,geometry,bake}=Art
  const {clamp}=Briga
  const ink=0x151122, gold=0xffbe37, bone=0xffecd2, black=0x211a2a, red=0xe1202f
  const skinColors=[0xcd7d4e,0xcc7043,0x8b4127,0xb6613b,0xda8865,0xc36538]
  const colors=[0xed2432,0xffb512,0x0ba25b,0x0589a6,0x823ac1,0xd32f22]
  const cloth=[0xf2c799,0xffbd14,0x099755,0x0e8ba3,0xfffdf7,0x29202a]
  const sides=[-1,1]
  const Y=vec(0,1,0)
  const dark=(c,n=.53)=>new T.Color(c).multiplyScalar(n).getHex()
  const edge=new T.ShaderMaterial({
    side:T.BackSide,
    vertexShader:`void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      p.xyz+=normalize(normalMatrix*normal)*.005;
      gl_Position=projectionMatrix*p;
    }`,
    fragmentShader:`void main(){gl_FragColor=vec4(.073,.037,.099,1.);}`
  })
  function paint(){
    return new T.ShaderMaterial({
      vertexColors:true, uniforms:{flash:{value:0}},
      vertexShader:`varying vec3 n;varying vec3 tint;varying vec3 view;
        void main(){
          n=normalize(normalMatrix*normal);
          tint=color;
          vec4 p=modelViewMatrix*vec4(position,1.);
          view=-p.xyz;
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`varying vec3 n;varying vec3 tint;varying vec3 view;uniform float flash;
        void main(){
          vec3 N=normalize(n);
          float a=dot(N,normalize(vec3(-.55,1.,.65)));
          float hemi=smoothstep(-.7,.95,N.y);
          float light=.26+.31*hemi+.39*smoothstep(.025,.08,a)+.22*smoothstep(.64,.69,a);
          vec3 rgb=tint*light*mix(vec3(.74,.58,.89),vec3(1.18,1.04,.93),smoothstep(-.1,.23,a));
          float rim=pow(1.-clamp(dot(N,normalize(view)),0.,1.),2.);
          float sun=max(dot(N,normalize(vec3(-1.,.5,-.35))),0.);
          rgb+=vec3(.021,.009,.032)*(.59+hemi*.5)+vec3(1.,.34,.062)*smoothstep(.25,.8,rim)*sun*1.86;
          rgb+=vec3(.11,.082,.19)*rim*max(N.x,0.);
          rgb=mix(rgb,vec3(1.,.68,.43),flash);
          gl_FragColor=vec4(rgb,1.);
          #include <colorspace_fragment>
        }`
    })
  }
  // Each row [height, half-width, depth, front offset, side offset].
  function loft(o,c,rows,n=16,power=1){
    const pos=[],idx=[]
    const curve=a=>Math.sign(a)*Math.pow(Math.abs(a),power)
    rows.forEach(([y,w,d=w,z=0,x=0],r)=>{
      for(let j=0;j<n;j++){
        const a=TAU*j/n
        pos.push(x+w*curve(Math.sin(a)),y,z+d*curve(Math.cos(a)))
        const k=r*n+j,l=r*n+(j+1)%n
        if(r)idx.push(k-n,l-n,k,k,l-n,l)
      }
    })
    const last=n*(rows.length-1)
    for(let i=2;i<n;i++)idx.push(0,i,i-1,last,last+i-1,last+i)
    return mesh(o,geometry(pos,idx),c)
  }
  // A tapering strand follows a curve, keeping its base and tip at the given points.
  function lock(o,c,points,width,tip=.002){
    const curve=new T.CatmullRomCurve3(points.map(v=>vec(...v)))
    const g=new T.TubeGeometry(curve,9,1,7)
    const attr=g.attributes.position
    for(let i=0;i<attr.count;i++){
      const t=Math.floor(i/8)/9
      const center=curve.getPointAt(t),p=vec().fromBufferAttribute(attr,i)
      p.sub(center).multiplyScalar(tip+(width-tip)*Math.pow(1-t,.68)).add(center)
      attr.setXYZ(i,p.x,p.y,p.z)
    }
    g.computeVertexNormals()
    return mesh(o,g,c)
  }
  function head(o,id){
    const skin=skinColors[id],girl=id===1||id===4
    const hair=id===4?0xe3c5ff:id===3?0xffe5a4:0x21131a
    const shade=dark(skin,.52)
    loft(o,skin,[
      [-.215,.058,.073,.105],[-.191,girl?.088:.123,.135,.053],
      [-.117,girl?.144:.177,.166,.025],[-.024,.191,.198,.008],
      [.031,.19,.193,.005],[.079,.193,.207,.001],[.184,.178,.188,-.012],
      [.252,.126,.153,-.009],[.296,.026,.05]
    ],24,.8)
    for(const s of sides){
      ball(o,skin,s*.188,-.024,-.005,.043,.078,.041)
      ball(o,shade,s*.206,-.027,.018,.025,.046,.024)
      if(girl)torus(o,gold,s*.217,-.126,.015,.047,.01).rotation.y=.3*s
      const eye=group(o,s*.086,.026,.185)
      eye.rotation.y=s*.31
      eye.rotation.z=s*(id===3?.12:.19)
      eye.scale.set(.91,girl?.84:.74,.94)
      ball(eye,ink,0,.003,0,.075,girl?.042:.034,.012)
      ball(eye,id===3?0xff3933:0xfff1c9,-s*.001,0,.005,.066,id===3?.019:girl?.034:.026,.011)
      ball(eye,ink,-s*.008,.002,.015,girl?.027:.021,girl?.032:.025,.006)
      ball(eye,id===4?0xb866fc:id===3?0x87091a:0x74320e,-s*.008,-.002,.019,.014,.016,.004)
      ball(eye,ink,-s*.008,.003,.021,.01,.014,.004)
      ball(eye,bone,-s*.013,.011,.024,.005,.006,.002)
      lock(eye,ink,[[-s*.064,.043,.018],[0,.066,.017],[s*.059,.069,.003],[s*.089,.05,-.02]],girl?.015:.024)
      if(!girl)lock(eye,shade,[[-s*.047,-.033,.005],[0,-.043,.008],[s*.047,-.04,-.009]],.006)
      if(id===0)lock(o,hair,[[s*.167,.094,.109],[s*.17,-.081,.1],[s*.112,-.169,.153],[s*.048,-.197,.158]],.041,.028)
      if(id===5)tube(o,0xb21e18,[[0,-.059,.217],[s*.086,-.063,.198],[s*.15,-.048,.154],[s*.18,-.048,.089]],.021)
    }
    if(id!==4)loft(o,skin,[[-.092,.018,.016,.213],[-.077,.046,.032,.216],[-.059,.037,.047,.21],[.013,.023,.022,.196],[.057,.015,.012,.186]],9)
    if(id!==4)for(const s of sides)ball(o,shade,s*.026,-.082,.231,.013,.005,.007)
    const smile=id===1||id===2||id===3
    if(id!==4)tube(o,0x501c20,[[-.077,smile?-.12:-.141,.176],[0,-.131,.202],[.077,smile?-.103:-.142,.175]],.009)
    if(smile&&id!==3)ball(o,bone,.008,-.133,.2,.049,.011,.005)
    if(id===0){
      loft(o,hair,[[-.267,.043,.044,.099],[-.233,.116,.101,.09],[-.165,.153,.15,.048],[-.136,.151,.151,.026]],18,.77)
      for(const s of sides){
        lock(o,hair,[[0,-.104,.201],[s*.053,-.111,.2],[s*.108,-.149,.17]],.024,.009)
        for(let j=0;j<4;j++)lock(o,dark(0x5d3430,.6),[[s*(.042+j*.025),-.175,.19-j*.01],[s*(.025+j*.027),-.21,.185-j*.01],[s*(.009+j*.03),-.263+j*.012,.146]],.012)
      }
    }else if(id===2||id===3)ball(o,0x27151a,0,-.204,.145,.072,.039,.037)
    if(id===4){
      loft(o,0x361541,[[-.245,.045,.095,.068],[-.211,.111,.15,.04],[-.13,.167,.193,.033],[-.044,.191,.214,.022]],16,.75)
      tube(o,0x9c60b2,[[-.184,-.027,.073],[0,-.048,.255],[.184,-.027,.073]],.012)
    }
    if(id===0){
      for(let i=0;i<15;i++){
        const a=1.03+i*.306,x=Math.sin(a),z=Math.cos(a)
        lock(o,hair,[[x*.15,.149,z*.155],[x*.195,.053,z*.201],[x*.186,-.069,z*.237],[x*.242,-.182+.041*Math.sin(i*2),z*.288]],.066,.013)
      }
      const hat=group(o,0,.123,0)
      hat.rotation.z=.109
      hat.rotation.x=.08
      loft(hat,0x231a22,[[0,.486,.435],[.039,.487,.436],[.048,.414,.382],[.061,.248,.259],[.227,.219,.225],[.27,.181,.185]],32)
      loft(hat,0x8c4828,[[.063,.254,.261],[.133,.243,.251]],32)
      ball(hat,gold,-.113,.099,.233,.042,.042,.014)
      ball(hat,bone,-.113,.099,.245,.019,.019,.006)
    }
    if(id===2){
      const curls=new T.IcosahedronGeometry(1,1)
      ball(o,hair,0,.244,-.045,.303,.226,.283)
      for(let i=0;i<66;i++){
        const a=i*2.399, y=i/65
        const r=.292*Math.sqrt(1-y*y)
        const curl=mesh(o,curls,i%4?hair:0x3b2022,r*Math.sin(a),.163+.27*y,.9*r*Math.cos(a)-.041)
        curl.scale.setScalar(.053+.025*Math.abs(Math.sin(i*44)))
      }
      loft(o,0x11b45d,[[.103,.216,.231],[.148,.237,.245],[.202,.248,.259]],28)
    }
    if(id===1||id===4||id===5){
      ball(o,hair,0,.139,-.034,.218,.206,.228)
      for(let i=0;i<21;i++){
        const a=i*TAU/21,x=Math.sin(a),z=Math.cos(a)
        const front=z>.62
        const y=front?(id===1?.13:.093)+.025*Math.cos(i*4):id===1?-.042:id===4?-.22:-.39
        const length=id===1?.21:.267
        const tint=id===1&&i===2?gold:i%3?hair:dark(hair,.78)
        lock(o,tint,[[.058*x,.278,.085*z],[x*.156,.248,z*.18],[x*.209,.143,z*.208],[x*length+(front?.044:0),y,z*(front?.25:length)-.012]],.071,front?.017:.012)
      }
      if(id===1){
        ball(o,gold,0,.281,-.179,.092,.098,.102)
        for(let i=0;i<7;i++)lock(o,i===4?gold:hair,[[0,.27,-.188],[.02*i-.06,.341,-.334],[.025*i-.09,.034,-.467],[.042*i-.137,-.31,-.55-.03*i]],.061)
      }
    }
    if(id===3){
      loft(o,0x40272a,[[.085,.194,.213],[.197,.185,.207],[.26,.135,.147]],20)
      loft(o,hair,[[.148,.197,.222],[.233,.19,.2],[.308,.107,.114],[.318,.045,.048]],24)
      for(let i=0;i<23;i++){
        const a=i*TAU/23
        rod(o,hair,[.16*Math.sin(a),.177,.187*Math.cos(a)],[.159*Math.sin(a),.286+.022*Math.cos(i*3),.14*Math.cos(a)],.05,.001,6)
      }
    }
  }

  function jacket(o,id){
    const skin=skinColors[id],main=cloth[id],trim=colors[id],girl=id===1||id===4
    const shoulder=girl?.307:.374
    loft(o,main,[[-.035,.229,.167],[.16,.232,.175],[.24,.214,.171],[.39,girl?.213:.257,.188],
      [.542,shoulder*.91,.228],[.686,shoulder,.215],[.752,shoulder*.94,.18],[.814,.185,.145],[.84,.123,.13]],18,.9)
    loft(o,skin,[[.746,.137,.125],[.862,.123,.112],[1.04,.116,.12]],12)
    loft(o,id===0?0x602f20:ink,[[.038,.266,.2],[.147,.255,.187]],18)
    box(o,gold,0,.093,.202,.121,.082,.027)
    box(o,0x402235,0,.093,.223,.064,.042,.009)
    for(const s of sides){
      const piping=id===0?0xc49361:id===2?gold:id===1?black:id===3?0x44eeee:id===4?0xd382ee:red
      tube(o,piping,[[s*.187,.147,.106],[s*.258,.46,.068],[s*shoulder*.89,.693,.09],[s*.19,.813,.078]],.018)
      if(id!==2&&id!==5&&id!==4)tube(o,id===0?0x9a6247:ink,[[s*.015,.154,.185],[s*.015,.52,.229],[s*.014,.687,.213],[s*.133,.806,.148]],.012)
      if(id===3||id===0)box(o,dark(main,.72),s*.161,.552,.214,.155,.066,.024).rotation.z=-s*.11
      if(id===1||id===2||id===3||id===5){
        for(let j=0;j<9;j++){
          const u=j/8
          ball(o,id===5?red:gold,s*(.012+.179*u),.532+.287*u*u,.25-.13*u*u,id===3?.029:.018)
        }
      }
    }
    if(id===0){
      loft(o,red,[[.723,.216,.23],[.809,.272,.194],[.887,.19,.165]],20)
      for(const s of sides){
        lock(o,red,[[s*.19,.835,.111],[s*.096,.757,.2],[0,.708,.261],[s*.09,.442,.268]],.061,.011)
      }
      ball(o,0xb11d21,0,.698,.253,.079,.072,.061)
      for(let i=0;i<3;i++)ball(o,dark(main,.45),0,.248+i*.111,.21,.016)
    }
    if(id===4){
      // A high-contrast V collar, crossed jacket and black belt.
      for(const s of sides){
        tube(o,ink,[[s*.126,.866,.077],[s*.129,.776,.159],[s*.056,.641,.222],[0,.568,.23]],.041)
        tube(o,trim,[[s*.161,.84,.083],[s*.169,.738,.161],[s*.052,.559,.235]],.012)
        lock(o,ink,[[0,.108,.211],[s*.078,.021,.23],[s*.138,-.221,.221]],.043,.033)
      }
      tube(o,0xc0c5df,[[0,.565,.229],[-.091,.391,.175],[-.167,.137,.126]],.012)
      box(o,ink,0,.102,.216,.129,.1,.051)
      box(o,trim,.148,.63,.213,.079,.079,.026).rotation.z=.71
    }
    if(id===1||id===3){
      loft(o,main,[[.694,.252,.211],[.829,.198,.168],[.925,.205,.177]],18)
      loft(o,dark(main,.5),[[.898,.209,.179],[.926,.21,.18]],18)
    }
    if(id===5||id===2){
      for(let j=0;j<3;j++)box(o,id===5?red:gold,0,.407+j*.052,.209,.3-j*.057,.019,.018).rotation.z=.36
    }
  }

  function part(parent,make,toon){
    const o=group(parent)
    make(o)
    const model=bake(o)
    model.material=toon
    model.castShadow=model.receiveShadow=false
    const outline=mesh(o,model.geometry,edge)
    outline.castShadow=outline.receiveShadow=false
    return o
  }
  function build(scene,id){
    const info=Briga.roster[id], skin=skinColors[id],accent=colors[id]
    const girl=id===1||id===4
    const shirt=cloth[id],pants=[0x48323b,0x202534,0xf6e4b9,0x193246,0xf3f4ff,0x422330][id]
    const root=group(scene),basis=group(root)
    const toon=paint()
    const bone=(parent,make)=>part(parent,make,toon)
    const body=bone(basis,o=>jacket(o,id))
    const face=bone(body,o=>head(o,id))
    face.position.set(0,1.117,.05)
    const hips=bone(basis,o=>{
      loft(o,pants,[[-.15,.172,.147],[-.072,.272,.191],[.056,.26,.184],[.098,.246,.158]])
      if(id===2)for(const s of sides)lock(o,s>0?gold:0x00a559,[[.16,.045,.162],[.206,-.169,.177],[.272,-.338,s*.045]],.021,.015)
    })
    // Limbs are sculpted from proximal to distal, along each bone's own Y axis.
    const limbs=sides.map(s=>{
      const thigh=bone(basis,o=>{
        const w=id===0?.211:id===4?.162:girl?.139:.162
        loft(o,pants,[[-.06,w*.65],[.02,w],[.17,w],[.31,w*.92],[.43,w*.78],[.48,w*.83],[.55,w*.75],[.62,w*.55]],14)
        for(const f of [-1,1])tube(o,id===2?0x158854:accent,[[f*w,.065,0],[f*w*.98,.262,0],[f*w*.77,.526,0]],.017)
      })
      const leg=bone(basis,o=>{
        const boot=id===0?0x44221f:pants
        loft(o,boot,[[-.056,.08, .092],[.012,.121],[.143,.128],[.244,.112],[.425,.082],[.554,.081]],14)
        loft(o,id===0?0x733923:accent,[[.115,.135],[.178,.135]],14)
        if(id===4)loft(o,pants,[[.025,.127],[.192,.14],[.461,.121],[.494,.125]],14)
        if(id===0)loft(o,0x803e24,[[.42,.1],[.466,.105]],14)
      })
      const shoe=bone(basis,o=>{
        const shoes=id===0?0x462421:id===2?skin:black
        loft(o,shoes,[[-.118,.105,.21,.064],[-.053,.11,.208,.064],[.006,.096,.157,.019],[.091,.082,.09,-.006]],14,.78)
        loft(o,id===2?dark(skin):id===0?ink:boneColor(),[[-.133,.113,.224,.068],[-.094,.115,.222,.068]],14,.78)
        if(id!==0&&id!==2){
          for(let j=0;j<3;j++)box(o,accent,0,.032-j*.024,.106+j*.041,.138,.019,.026)
        }
      })
      function boneColor(){return 0xffecc4}
      const upper=bone(basis,o=>{
        const sleeve=id===0||id===1||id===4
        const w=girl?.1:.126
        loft(o,skin,[[-.025,w*.74],[.067,w],[.198,w*.97],[.263,w*1.05],[.348,w*.83],[.419,w*.72]],14)
        ball(o,sleeve?shirt:skin,0,.04,0,w*1.25,w*1.24,w*1.25)
        if(id===4){
          loft(o,shirt,[[.006,.136],[.122,.147],[.239,.132],[.417,.139]],14)
          loft(o,accent,[[.164,.146],[.198,.144]],14)
        }else if(sleeve){
          loft(o,shirt,[[.008,w*1.23],[.153,w*1.19],[.273,w*1.05],[.296,w*1.16],[.33,w*1.13]],14)
          loft(o,id===1?ink:0xd6ab81,[[.284,w*1.167],[.321,w*1.173]])
        }else{
          loft(o,accent,[[.178,w*1.06],[.238,w*1.09]])
          if(id===5||id===3)loft(o,ink,[[.257,w*1.075],[.283,w*1.078]])
        }
      })
      const arm=bone(basis,o=>{
        const w=girl?.096:.12
        if(id===4)ball(o,shirt,0,.005,0,.135,.135,.135)
        else ball(o,skin,0,.014,0,w*.841,w*.826,w*.861)
        loft(o,skin,[[-.058,w*.65],[.015,w*.83],[.103,w],[.19,w*.96],[.38,w*.6]])
        loft(o,id===0?0x643119:id===2?0xf5d9a2:ink,[[.163,w],[.232,w],[.352,w*.807],[.404,w*.87]])
        if(id===4)loft(o,shirt,[[-.053,.125],[.032,.137],[.238,.116],[.28,.122]],14)
        for(let j=0;j<2;j++)loft(o,id===0?gold:accent,[[.188+.13*j,w*(1.025-.127*j)],[.227+.13*j,w*(1.025-.127*j)]])
      })
      const glove=bone(basis,o=>{
        const leather=id===0?0x4d271e:id===2?0xe1be95:ink
        ball(o,leather,0,0,0,.134,.14,.131)
        for(let j=0;j<4;j++){
          ball(o,j===0?accent:leather,.064,.092-j*.053,.035,.084,.046,.09)
          ball(o,skin,.094,.084-j*.05,-.006,.044,.038,.059)
        }
        ball(o,leather,.019,.039,.102*s,.074,.065,.064)
        if(id!==0)box(o,accent,-.026,-.01,-s*.124,.105,.076,.021)
      })
      if(girl)glove.scale.setScalar(.86)
      return {s,thigh,leg,shoe,upper,arm,glove}
    })
    // The three props use exaggerated comic silhouettes, solely for the move animations.
    const props=id===3?['shot','barrage','rocket'].map((kind,j)=>bone(basis,o=>{
      const c=0x25324a
      if(j===2){
        rod(o,c,[-.61,.12,0],[.82,.12,0],.143,.167,10)
        for(const x of [-.52,.24,.71])rod(o,gold,[x,.12,0],[x+.072,.12,0],.17,.17,10)
        rod(o,red,[.85,.12,0],[1.21,.12,0],.142,.009,10)
      }else{
        box(o,c,.157,.092,0,j?.91:.48,j?.19:.145,.135)
        box(o,0x7992ae,.151,.154,0,j?.76:.41,.061,.143)
        if(j)box(o,ink,.537,.085,0,.5,.104,.11)
        box(o,accent,.07,.076,.072,.165,.067,.008)
      }
    })):[]
    return {root,basis,body,face,limbs,hips,props,toon,id,info}
  }

  const plus=(a,b)=>a.clone().add(b)
  const diff=(a,b)=>a.clone().sub(b)
  function align(bone,a,b,length){
    const v=diff(b,a)
    bone.position.copy(a)
    bone.scale.y=v.length()/length
    bone.quaternion.setFromUnitVectors(Y,v.normalize())
  }
  function joint(a,end,pole,u,v){
    const dir=diff(end,a),len=Math.max(.015,dir.length())
    dir.normalize()
    const base=(len*len+u*u-v*v)/(2*len)
    const normal=pole.addScaledVector(dir,-pole.dot(dir)).normalize()
    return a.clone().addScaledVector(dir,clamp(base,0,len)).addScaledVector(normal,Math.sqrt(Math.max(.0001,u*u-base*base)))
  }
  const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
  const pulse=(t,peak,end)=>smooth(t/peak)*smooth((end-t)/(end-peak))
  // Stagger, land hips first, rebound at the shoulders, then settle the feet.
  // All targets are local to the pelvis facing +X. Only a non-final fall gets a rise phase.
  function falling(f,final,id){
    const u=f.age/f.land,ground=f.age-f.land
    const up=final?0:smooth((ground-.48)/.54)
    const sit=final?0:pulse(ground-.48,.29,.54)
    const bump=pulse(ground,.073,.191)
    const drop=smooth(u/.91)*(1-up)
    const roll=smooth((u+.03)/1.05)*(1-up)
    const swing=pulse(u,.63,1.47)
    const feet=smooth((u-.12)/1.26)*(1-up)
    const lift=id===0?.17:id===2?.088:.027
    return {up,sit,drop,roll,swing,feet,bump,
      waist:.246+.095*bump,
      tilt:roll*(PI*.5-lift)-.29*sit-.173*bump,
      bend:pulse(u,.42,1.14)}
  }
  // Ease between Dendê's triangular stance and a travelling step. Only the
  // visual stride changes here, so the controls and hit distances stay exact.
  function stride(model,walk,t){
    const dt=t-model.walkTime
    model.walkTime=t
    const change=dt>=0?dt*8:2
    const approach=(from,to)=>from+clamp(to-from,-change,change)
    // Reversing direction must not restart the idle dance halfway through.
    model.walk=approach(model.walk??walk,walk)
    model.travel=approach(model.travel??Math.abs(walk),Math.abs(walk))
    return model.walk
  }
  function pose(model,p,t,opt={}){
    const {root,basis,body,face,hips,id,limbs,props,info}=model
    const {menu=false,final=false,win=0}=opt
    const held=p.held
    const fall=p.fall?falling(p.fall,final,id):held?falling({age:held.turn,land:1},false,id):null
    root.position.set(p.x,p.y,0)
    root.scale.set(info.size*p.face,info.size,info.size)
    root.rotation.set(0,0,0)
    basis.rotation.y=menu?-.36:0
    model.toon.uniforms.flash.value=p.flash>0?p.flash*4.2:0
    const a=p.action,k=a?.m.kind||'',elapsed=a?.t||0
    const peak=a?.m.start||.3, duration=a?.m.duration||1
    const series=a&&Briga.kickBeat(a.m,elapsed)
    const bandal=k==='bandal'
    const mist=id===4&&k==='wave'
    const motion=series?pulse(series.u,.48,1):pulse(elapsed,peak,duration)
    const snap=series?pulse((series.u-.21)/.67,.43,1):0
    const vertical=mist?pulse(elapsed,peak,duration*.92):0
    const extension=smooth((elapsed-.31*peak)/(.69*peak))*smooth((duration-elapsed)/((duration-peak)*.72))
    const prep=series?0:pulse(elapsed,.36*peak,.84*peak)
    const throwing=k==='bola'||k==='lasso'||k==='molotov'
    const cast=k==='lightning'?smooth(elapsed/peak)*smooth((duration-elapsed)/.42):0
    const arrow=k==='arrow'?smooth(elapsed/peak)*smooth((duration-elapsed)/.36):0
    const invoke=k==='spirits'?smooth(elapsed/peak)*smooth((duration-elapsed)/.48):0
    const grip=a?.grip
    const reachIn=k==='grapple'?smooth(elapsed/peak)*(grip?smooth((duration-elapsed)/.31):smooth((.7-elapsed)/.31)):0
    const lift=grip?grip.lift-grip.drop:0
    const drive=grip?grip.drop*reachIn:0
    const call=k==='bull'?smooth(elapsed/.15)*smooth((.86-elapsed)/.29):0
    const tied=p.bound&&!fall?Math.min(1,p.bound*6):0
    const walk=id===2?stride(model,p.walk*p.face,t):p.walk*p.face
    const travel=id===2?model.travel:Math.abs(walk)
    const gait=Math.sin(t*12)*walk
    const jump=clamp(p.y*2,0,1), hit=p.stun>0?clamp(p.stun*5,0,1):0
    const lowFist=k==='lowPunch'||k==='duckPunch'
    const lowFoot=k==='lowKick'||k==='duckKick'
    const strike=lowFist||['punch','rush'].includes(k)?extension:0
    const kick=lowFoot||['kick','round','sweep','spin','cyclone'].includes(k)?extension:0
    const spin=series&&!bandal?TAU*series.u:['round','spin'].includes(k)?TAU*smooth(elapsed/duration):0
    const side=bandal&&series.index%2?1:-1
    const pivot=bandal?-.92*snap*side:0
    // Dendê rolls into a two-hand balance. Transfer weight to the hands,
    // scissor the legs above the hips, then return to his ginga.
    const inverted=k==='cyclone'?pulse(elapsed,peak,duration*.87):0
    const slam=k==='quake'?motion:0
    const breath=Math.sin(t*(id===2?4.4:3.8)+id)
    const crouch=p.low||p.fall?.low&&fall.up<.01
    const low=(crouch?.57:0)+(k==='lowPunch'?.25:0)*motion+.11*prep+(k==='sweep'?.54:k==='quake'?.38:0)*motion
    const idle=1-Math.max(jump,hit,fall?1-fall.up:0,win,motion,travel,p.guard||p.low?1:0)
    // One beat per foot. The weight shifts onto the planted leg as the
    // opposite foot steps back. Shoulders counter-rotate against the hips.
    const ginga=id===2&&!tied&&!held?Math.min(idle,1-extension):0
    const phase=t*TAU/1.84
    const beat=ginga?Math.sin(phase):0
    const sway=ginga*beat, dip=sway*beat
    const stance=id===2?.12*ginga+.08*travel+.09*Math.abs(gait):[.02,0,0,.04,.055,.083][id]*idle
    const width=id===2?.465+.25*gait:.487+stance*.82+.286*gait
    const brace=id===5?idle*(1-invoke)*(1-reachIn)*(1-arrow):0
    const h=1.123-.095*brace-.23*reachIn+.33*lift-.23*drive+.028*breath+.04*Math.abs(gait)-low-.081*hit-.1*jump-stance-.11*dip
    const base=vec(.053*breath-.148*prep+.165*strike-.163*kick,h,0)
    if(ginga){
      base.x+=.11*ginga-.21*dip-.12*sway
      base.z=.13*sway
    }
    base.x+=.105*reachIn+.045*lift
    if(series)base.x+=.09*motion
    if(mist)base.x-=.083*vertical
    if(inverted)base.lerp(vec(.24,1.44,.04),inverted)
    if(fall){
      base.x+=.11*fall.bend-.09*fall.drop+.13*fall.sit
      base.y+=(fall.waist-base.y)*fall.drop-.19*fall.sit
    }
    body.position.copy(base);hips.position.copy(base)
    const yaw=(id===2?.77+.25*travel:.64)+.076*breath+.19*gait+.48*ginga-.39*sway+.82*strike-.34*prep+spin+pivot
    body.rotation.order='ZXY'
    body.rotation.set(.04+.32*hit-.115*sway,yaw,-.095-.49*stance-.15*dip-.149*strike+.36*kick+.4*hit-.24*low+.06*breath)
    if(inverted){
      body.rotation.z+=(2.66-body.rotation.z)*inverted
      body.rotation.y*=1-inverted
    }
    if(series)body.rotation.z+=(bandal?.37:.51)*motion
    body.rotation.z+=.68*vertical
    body.rotation.z+=-.093*brace-.31*reachIn+.33*lift-.56*drive+.23*invoke
    body.rotation.y+=.48*reachIn-.28*arrow
    if(held)body.rotation.z+=.046*held.pull*(1-held.turn)
    body.rotation.z+=.13*call-(k==='bola'?.51:k==='lasso'?.14:0)*motion
    body.rotation.z+=tied*(.043*Math.sin(t*17)-.11)
    if(throwing)body.rotation.y+=.63*motion-.33*prep
    body.rotation.z-=.92*slam+.15*(k==='lowPunch')*strike
    if(k==='duckPunch')body.rotation.z+=.33*strike
    if(lowFoot)body.rotation.z-=.13*kick
    if(crouch&&!fall)body.rotation.z-=.22*(1-.75*kick)
    hips.rotation.y=.86+spin+pivot+.23*gait+.4*ginga+.63*sway
    hips.rotation.z=inverted*2.9
    face.rotation.set(.037+.05*breath-.31*hit,(menu?.91:1.31)-yaw+spin,-.058)
    if(menu)face.rotation.y-=.086
    face.rotation.y-=.95*inverted+.48*reachIn-.28*arrow
    face.rotation.z-=.34*(snap+vertical)
    face.rotation.z+=.32*reachIn-.25*lift+.44*drive-.32*invoke
    face.rotation.x-=.26*call+.32*cast
    if(throwing)face.rotation.y-=.57*motion-.3*prep
    if(tied)face.rotation.x+=tied*(.17+.1*Math.cos(14*t))
    if(fall){
      body.rotation.z+=(fall.tilt-body.rotation.z*fall.roll)+.11*fall.bend
      body.rotation.y+=(1.41-body.rotation.y)*fall.roll
      hips.rotation.y+=(1.46-hips.rotation.y)*fall.drop
      hips.rotation.z=fall.drop*1.52
      face.rotation.x+=.28*fall.bend-.09*fall.bump
      face.rotation.y+=(-.78-face.rotation.y)*fall.roll
      face.rotation.z-=.14*fall.sit
    }
    face.updateMatrix()
    body.updateMatrix()
    hips.updateMatrix()
    const wave=a?.m.shot&&!mist&&!throwing&&!['bull','lightning','arrow','spirits'].includes(k)
    const prop=['shot','barrage','rocket'].indexOf(k)
    for(const [j,item] of props.entries()){
      item.visible=j===prop
      item.position.set(.71,1.5,.26)
      item.rotation.z=.12*Math.sin(elapsed*42)*smooth((elapsed-peak)*4)
    }
    for(const {s,thigh,leg,shoe,upper,arm,glove} of limbs){
      const front=s===1
      const hip=vec(s*.166,0,0).applyMatrix4(hips.matrix)
      const step=travel?travel*Math.max(0,Math.cos(t*12)*s):0
      const ankle=vec(s*width,.138+step*.22,-s*.178)
      const back=smooth(s*beat)
      if(ginga){
        // Pass through a wide parallel base. Lift only the travelling foot.
        const lift=4*back*(1-back)
        const planted=front?.46:.09
        ankle.lerp(vec(planted-(planted+.62)*back,.138+.145*lift+.046*back,-s*(.39-.2*back)),ginga)
      }
      if(jump)ankle.addScaledVector(vec(front?.065:-.17,front?.448:.175,0),jump)
      if(kick&&!front){
        const high=k==='sweep'||k==='duckKick'?.24:k==='lowKick'?.52:k==='round'?1.83:k==='cyclone'?1.82:1.86
        ankle.lerp(vec(lowFoot?1.09:k==='kick'?.978:1.184,high,.09),kick)
      }
      if(inverted){
        const swing=(elapsed-peak)*5.4
        ankle.lerp(front?vec(-.28+.53*swing,2.38-.16*swing,-.18):vec(1.34-.2*swing,1.67+.44*swing,.23),inverted)
      }
      // A high rising kick releases the low wave. Alternating Bandal kicks
      // fold at the knee, then sweep through the opponent on the same beat.
      const strikingLeg=s===side
      if(mist){
        if(strikingLeg){
          const arc=vertical*1.62-.12
          ankle.lerp(vec(hip.x+1.09*Math.cos(arc),hip.y+1.09*Math.sin(arc),hip.z),vertical)
        }else ankle.x-=.41*vertical
      }
      if(series){
        if(strikingLeg){
          const theta=(series.u-.5)*(bandal?2.9:5.8)*side
          const high=bandal?1.29+.09*(series.index%3):1.64+.17*(series.index%2)
          const reach=bandal?1.06:.956
          ankle.lerp(vec(.19,.91,-s*.32),motion)
          ankle.lerp(vec(.04+reach*Math.cos(theta),high,reach*Math.sin(theta)-s*.13),snap)
        }else ankle.x+=(.021-ankle.x)*motion
      }
      if(win)ankle.x*=.85
      if(fall){
        const {feet,swing,bump,sit}=fall
        ankle.lerp(vec(front?.93:1.066,front?.132:.158,front?-.29:.4),feet)
        ankle.x+=s*(.09*swing-.18*sit)
        ankle.y+=(front?.46:.87)*swing+(front?.084:.166)*bump
        ankle.z+=s*-.1*swing
      }
      const knee=joint(hip,ankle,vec(.85,0,front?-.42:.77),.557,.538)
      if(series&&strikingLeg)knee.lerp(vec(.56,1.29,-s*.21),motion*(1-snap)*.72)
      if(fall){
        const mid=hip.clone().lerp(ankle,.51)
        mid.y+=front?.262:.09
        mid.z+=front?-.076:.055
        knee.lerp(mid,fall.feet)
      }
      align(thigh,hip,knee,.571);align(leg,knee,ankle,.53)
      shoe.position.copy(ankle)
      shoe.rotation.set(.04,.98+(front?.4:-.45),kick&&!front?.3:0)
      if(strikingLeg){
        shoe.rotation.z+=1.46*vertical+.37*snap
        shoe.rotation.y+=.81*side*snap
      }
      if(ginga){
        shoe.rotation.y+=ginga*(front?.29:-.07)+ginga*back*(front?-.16:.84)
        shoe.rotation.z-=.17*back*ginga
      }
      if(fall)shoe.rotation.z+=(front?.84:1.29)*fall.feet+.38*fall.swing
      const shoulder=vec(s*(id===1||id===4?.301:.366),.683,0).applyMatrix4(body.matrix)
      const reach=front?.737:.203
      const hand=vec(reach+.053*breath+.115*gait*s,h+(front?.695:.641)+.042*s*breath,front?-.242:.379)
      const pole=vec(-.44,-1,front?-.39:.52)
      if(id===2){
        // Keep each forearm outside the moving chest. The arm on the
        // stepping side sweeps up to the chin a little before the foot lands.
        const cover=s*(ginga*Math.sin(phase+.23)+.28*gait)
        hand.set((front?.565:.515)-(front?.092:.038)*cover,-.075+.31*cover,-s*(.064-.21*cover))
        pole.set(.16,-1,-s*.63)
        if(spin){
          hand.applyAxisAngle(Y,spin)
          pole.applyAxisAngle(Y,spin)
        }
        hand.add(shoulder)
      }
      if(id===1)hand.y+=idle*(.21+s*.06)
      if(id===3)hand.y-=idle*(front?.27:.12)
      if(id===4){
        hand.x+=idle*s*.124
        if(series){
          // Keep the guard rotating with the torso instead of passing through it.
          const target=vec(.41,.045-.22*motion,-s*.109).applyAxisAngle(Y,spin+pivot).add(shoulder)
          const weight=bandal?motion:smooth(elapsed/.08)*smooth((duration-elapsed)/.08)
          hand.lerp(target,weight)
          pole.applyAxisAngle(Y,spin+pivot)
        }
        if(mist)hand.lerp(vec(front?.31:-.64,h+.58,-s*.37),vertical)
      }
      if(id===5){
        hand.x+=brace*(front?.075:.14)
        hand.y-=brace*(front?.045:.19)
      }
      if(menu)hand.y-=front?.061:.042
      if(p.guard){
        if(p.low)hand.set(front?.72:.62,h+.79-.114*s,-s*.191)
        else hand.set(front?.427:.338,h+1.016-.165*s,-s*.158)
      }
      if(hit)hand.lerp(vec(.043,h+.42,-s*.51),hit)
      if(strike&&!front)hand.lerp(vec(lowFist?1.24:1.33,k==='lowPunch'?1.03:k==='duckPunch'?.73:k==='punch'?1.97:1.694,.09),strike)
      if(kick&&id!==2)hand.lerp(vec(front?.384:-.77,h+.46,front?-.29:.459),kick)
      if(arrow){
        const release=smooth((elapsed-peak)/.14)
        hand.lerp(front?vec(.99,1.57,-.08):vec(.135-.48*release,1.59,.31),arrow)
      }
      if(invoke){
        const pulse=Math.sin(14*elapsed)
        hand.lerp(vec(.26+s*(.39+.09*pulse),2.37+s*.09*pulse,-s*.52),invoke)
      }
      if(reachIn){
        const x=1.08-.23*(grip?.pull||0)+.04*lift+.34*drive
        hand.lerp(vec(x,1.02+s*.12+.66*lift-.72*drive,-s*.265),reachIn)
        pole.lerp(vec(.12,-1,-s*.75),reachIn)
      }
      if(held)hand.lerp(vec(.48,h+.36,-s*.57),held.pull*(1-held.turn))
      if(k==='quake')hand.lerp(vec(.65,.87+s*.21,-s*.34),motion)
      if(wave){
        const point=prop>=0?vec(front?.95:.61,1.51,.21):vec(.898,1.44,-s*.112)
        hand.lerp(point,prop>=0?1:extension)
      }
      if(throwing){
        const f=smooth(elapsed/peak)
        const release=smooth((f-.47)/.53)
        if(!front){
          const target=vec(-.46,2.19,.43).lerp(vec(1.07,k==='bola'?.87:k==='molotov'?1.93:1.65,.31),release)
          hand.lerp(target,smooth(f*3.5)*smooth((duration-elapsed)/(duration-peak)))
        }else hand.lerp(vec(.04,1.32,-.46),motion)
      }
      if(cast)hand.lerp(front?vec(.27,1.42,-.24):vec(.53,2.62,.31),cast)
      if(call){
        const mouth=vec(0,-.13,.32).applyMatrix4(face.matrix).applyMatrix4(body.matrix)
        hand.lerp(front?vec(.93,1.56,-.33):mouth.add(vec(.02,0,.09)),call)
      }
      if(tied)hand.lerp(vec(.13,h+.12,-s*.32),tied)
      if(win)hand.lerp(vec(front?.24:-.316,front?2.57:1.234,s*.15),win)
      if(inverted)hand.lerp(vec(front?-.72:.29,.142,.23*s),inverted)
      if(k==='sweep'&&!front)hand.lerp(vec(-.84,.16,.41),motion)
      if(slam)hand.lerp(vec(.82,.146,-s*.22),slam)
      if(fall){
        const {swing,roll,sit,bump}=fall
        hand.lerp(vec(front?.38:-.35,1.35+s*.27,-s*.62),swing)
        hand.lerp(vec(front?-1.19:-.08,.147+.056*bump,front?-.872:.678),roll)
        hand.lerp(vec(front?.54:-.55,front?.88:.16,-s*.37),sit)
      }
      const elbow=joint(shoulder,hand,pole,.415,.43)
      if(tied)elbow.lerp(vec(-.12,h+.34,-s*.33),tied)
      if(fall){
        const rest=shoulder.clone().lerp(hand,.5)
        rest.y=.146
        rest.z+=front?-.163:.144
        elbow.lerp(rest,fall.roll)
      }
      align(upper,shoulder,elbow,.415);align(arm,elbow,hand,.426)
      glove.position.copy(hand)
      glove.rotation.set(-.28*s,-.18*s,(front?.17:-.16)+(fall?fall.roll*s:0))
    }
  }
  return {build,pose,paint,part,lock}
})()
