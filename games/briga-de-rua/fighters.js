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
      p.xyz+=normalize(normalMatrix*normal)*.004;
      gl_Position=projectionMatrix*p;
    }`,
    fragmentShader:`void main(){gl_FragColor=vec4(.073,.037,.099,1.);}`
  })
  function paint(){
    return new T.ShaderMaterial({
      vertexColors:true, uniforms:{flash:{value:0},keyTint:{value:vec(1,.47,.107)},fillTint:{value:vec(.14,.126,.31)}},
      vertexShader:`varying vec3 n;varying vec3 tint;varying vec3 view;
        void main(){
          n=normalize(normalMatrix*normal);
          tint=color;
          vec4 p=modelViewMatrix*vec4(position,1.);
          view=-p.xyz;
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`varying vec3 n;varying vec3 tint;varying vec3 view;uniform float flash; uniform vec3 keyTint; uniform vec3 fillTint;
        void main(){
          vec3 N=normalize(n);
          float a=dot(N,normalize(vec3(-.55,1.,.65)));
          float hemi=smoothstep(-.7,.95,N.y);
          float light=.22+.33*hemi+.42*smoothstep(.06,.11,a)+.26*smoothstep(.56,.61,a);
          vec3 rgb=tint*light*mix(vec3(.74,.61,.97),vec3(1.19,1.07,.98),smoothstep(-.1,.23,a));
          float rim=pow(1.-clamp(dot(N,normalize(view)),0.,1.),2.);
          float sun=max(dot(N,normalize(vec3(-1.,.5,-.35))),0.);
          rgb+=vec3(.009,.004,.018)*(.62+hemi*.5)+keyTint*smoothstep(.23,.78,rim)*sun*2.03;
          float spec=max(dot(N,normalize(normalize(view)+vec3(-.57,.84,.22))),0.);
          rgb+=smoothstep(.954,.993,spec)*vec3(.073,.047,.056)*(.33+.67*hemi);
          rgb+=fillTint*rim*max(N.x,0.);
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
  // A convex ink or cloth detail laid directly on the front of a sculpt.
  function patch(o,c,points){
    const idx=[]
    let area=0
    for(let i=0;i<points.length;i++){
      const [x,y]=points[i],[u,v]=points[(i+1)%points.length]
      area+=x*v-y*u
    }
    for(let i=2;i<points.length;i++)idx.push(0,...(area>0?[i-1,i]:[i,i-1]))
    mesh(o,geometry(points.flat(),idx),c)
  }
  function eyes(o,id,s,shade){
    const girl=id===1||id===4,sleepy=id===3
    const eye=group(o,s*.088,.024,.176)
    eye.rotation.y=s*.42
    eye.rotation.z=s*(sleepy?.06:girl?.245:.16)
    const line=(color,z,...pts)=>patch(eye,color,pts.map(([x,y])=>[s*x,y,z-1.65*x*x]))
    const h=sleepy?.012:girl?.029:.021
    // Sloped lids, iris, catchlight and a solid, tapered brow.
    line(shade,.023,[-.072,-.014],[-.057,.032],[.05,.06],[.083,.024],[.052,-.034],[-.036,-.034])
    line(ink,.026,[-.07,-.011],[-.039,h],[.019,h+.012],[.086,h+.014],[.05,-.015],[.011,-h-.007],[-.039,-h-.004])
    line(sleepy?0xff3535:0xffedcc,.028,[-.057,-.011],[-.022,h*.77],[.017,h*.9],[.059,h*.52],[.039,-.012],[0,-h],[-.037,-h*.79])
    const r=girl?.023:.018
    ball(eye,ink,-.004,.001,.029,r,h+.003,.004)
    ball(eye,id===4?0xa961fc:sleepy?0x800c13:0x97431d,-.003,-.003,.033,r*.74,h*.72,.002)
    ball(eye,0x0c0610,-.004,.003,.035,r*.54,h*.68,.002)
    ball(eye,0xffffff,-.012,.009,.037,.0055,.0055,.002)
    line(ink,.033,[-.08,h+.007],[-.006,h+.037],[.057,h+.045],[.101,h+.025],[.05,h+.024],[-.021,h+.007],[-.067,h-.002])
    line(shade,.023,[-.033,-.038],[.036,-.036],[.059,-.023],[.026,-.044])
    if(girl)line(ink,.028,[.042,.009],[.094,.041],[.067,.012])
    if(id===0||id===3)line(shade,.017,[.051,-.027],[.092,-.02],[.062,-.033])
  }
  function head(o,id,design){
    if(design?.headgear==='capuz'&&design.mask)return Atelier.head(o,design,{loft,lock,patch})
    const skin=design?.skin??skinColors[id],girl=id===1||id===4
    const hair=id===4?0xdac7ff:id===3?0xffe5ab:0x19121c
    const shade=dark(skin,.49)
    const shape=design?.details?.shape
    const jaw=({fino:[.048,.092,.146],redondo:[.085,.143,.178],quadrado:[.104,.16,.19]})[shape]
    loft(o,skin,[
      [-.226,jaw?.[0]??(girl?.043:.077),.075,.099],[-.202,jaw?.[1]??(girl?.086:.127),.139,.053],
      [-.136,jaw?.[2]??(girl?.143:.182),.168,.023],[-.07,.187,.18,.02],[-.022,.196,.196,.006],
      [.03,.188,.187,.005],[.078,.197,.203,.001],[.184,.18,.19,-.012],
      [.252,.126,.153,-.009],[.296,.026,.05]
    ],24,.81)
    for(const s of sides){
      ball(o,skin,s*.189,-.017,-.005,.043,.072,.041)
      ball(o,shade,s*.205,-.021,.018,.023,.044,.024)
      if(id===1)torus(o,gold,s*.22,-.123,.039,.05,.01).rotation.y=.37*s
      if(id===3||id===2)ball(o,gold,s*.213,-.071,.011,.014)
      eyes(o,design?.details&&id===3?2:id,s,shade)
      if(id===5){
        // Face paint follows the cheek contour.
        const stripe=[[0,.207],[.065,.202],[.122,.18],[.159,.144],[.188,.083]]
        for(let i=1;i<stripe.length;i++){
          const edge=([x,z],y)=>[s*x,y+x*x*.62,z]
          const a=stripe[i-1],b=stripe[i]
          patch(o,0xcd1e19,[edge(a,-.051),edge(b,-.051),edge(b,-.09),edge(a,-.09)])
        }
      }
    }
    if(id!==4){
      loft(o,skin,[[-.09,.017,.013,.209],[-.078,.04,.03,.21],[-.061,.035,.044,.209],[.013,.021,.023,.195],[.057,.013,.012,.185]],9)
      for(const s of sides)ball(o,shade,s*.025,-.081,.227,.012,.005,.008)
      if(id===5)patch(o,0xd3231b,[[-.032,-.05,.243],[0,-.05,.255],[.032,-.05,.243],[.021,-.079,.24],[0,-.082,.246],[-.026,-.079,.241]])
      const grin=id===1||id===2,smirk=grin||id===3
      const lip=id===1?0x8a2434:0x39151e
      const left=smirk?-.106:-.142
      patch(o,lip,[[-.09,left,.168],[-.024,-.122,.198],[.035,-.124,.197],[.08,smirk?-.123:-.14,.176],[.012,grin?-.151:-.136,.198],[-.041,grin?-.14:-.133,.193]])
      if(grin)patch(o,0xffedc8,[[-.069,-.116,.186],[-.022,-.127,.201],[.062,-.128,.191],[.004,-.143,.202],[-.034,-.135,.197]])
      lock(o,shade,[[-.041,-.156,.19],[.001,-.161,.193],[.037,-.158,.19]],.006)
    }
    if(design)return Atelier.head(o,design,{loft,lock,patch})
    if(id===0){
      loft(o,hair,[[-.272,.054,.058,.095],[-.238,.136,.115,.081],[-.173,.177,.171,.037],[-.144,.175,.166,.024]],20,.73)
      for(const s of sides){
        lock(o,hair,[[s*.18,.049,.073],[s*.172,-.099,.104],[s*.117,-.165,.153],[s*.042,-.207,.175]],.039,.03)
        lock(o,hair,[[0,-.105,.204],[s*.053,-.107,.199],[s*.126,-.158,.165]],.025,.007)
        for(let j=0;j<4;j++)lock(o,j%2?0x47252a:hair,[[s*(.029+j*.029),-.172,.201-j*.01],[s*(.02+j*.032),-.22,.189-j*.012],[s*(.009+j*.034),-.277+j*.012,.148]],.012)
      }
    }else if(id===2||id===3){
      loft(o,0x21141d,[[-.247,.025,.022,.12],[-.22,.065,.043,.133],[-.186,.041,.02,.178]],12,.74)
      if(id===2)for(const s of sides)lock(o,hair,[[s*.012,-.102,.205],[s*.051,-.101,.185],[s*.095,-.116,.162]],.009)
    }
    if(id===4){
      loft(o,0x351449,[[-.248,.052,.092,.068],[-.213,.119,.154,.038],[-.13,.173,.194,.029],[-.051,.193,.213,.021]],16,.79)
      for(const s of sides){
        patch(o,0x572476,[[0,-.028,.255],[s*.135,-.052,.188],[s*.127,-.162,.174],[0,-.226,.2]])
        lock(o,0xc881fa,[[0,-.026,.254],[s*.119,-.051,.207],[s*.183,-.03,.097]],.006)
        for(let j=0;j<3;j++)lock(o,0xaa65d9,[[s*.126,-.08-.025*j,.201],[s*.156,-.069-.025*j,.169],[s*.179,-.065-.025*j,.122]],.005)
      }
    }
    hairStyle(o,id,hair)
  }

  function hairStyle(o,id,hair){
    if(id===0){
      for(let i=0;i<16;i++){
        const a=1.03+i*.28,x=Math.sin(a),z=Math.cos(a),flare=i%3*.032
        lock(o,i%4?hair:0x35202a,[[x*.148,.17,z*.16],[x*.198,.072,z*.213],[x*.173,-.06,z*.199],[x*(.246+flare),-.149-.017*(i%4),z*.28-.064],[x*.207,-.235+.073*Math.sin(i*2),z*.255-.108]],.071)
      }
      const hat=group(o,0,.133,0)
      hat.rotation.z=.06;hat.rotation.x=.042
      const brim=loft(hat,0x19111a,[[0,.474,.438],[.022,.495,.45],[.035,.49,.446],[.037,.319,.306],[.065,.245,.244]],48)
      const a=brim.geometry.attributes.position
      for(let i=0;i<a.count;i++)a.setY(i,a.getY(i)+.048*Math.pow(a.getX(i)/.49,4))
      brim.geometry.computeVertexNormals()
      loft(hat,hair,[[.041,.25,.25],[.137,.234,.242],[.237,.226,.222],[.263,.191,.195],[.244,.12,.119]],32,.87)
      loft(hat,0x71331d,[[.051,.269,.268],[.131,.26,.26]],32,.87)
      for(const y of [.062,.116])loft(hat,0xbc6e39,[[y,.271-(y-.062)*.108,.272],[y+.005,.271-(y-.062)*.108,.272]],32,.87)
      ball(hat,gold,-.13,.093,.236,.04,.04,.016)
      ball(hat,bone,-.13,.093,.253,.024,.024,.01)
    }
    if(id===2){
      const curls=new T.IcosahedronGeometry(1,1)
      ball(o,hair,0,.262,-.056,.319,.249,.302)
      for(let i=0;i<168;i++){
        const a=i*2.399, y=i/167
        const r=(.306+.02*Math.sin(i*54))*Math.sqrt(1-y*y)
        const curl=mesh(o,curls,[hair,0x2e1920,0x1e101b,0x271821][i%4],r*Math.sin(a),.2+.302*y+.019*Math.sin(i*1.16),.93*r*Math.cos(a)-.064)
        curl.scale.setScalar(.035+.036*Math.abs(Math.sin(i*44)))
      }
      loft(o,0x0da963,[[.098,.218,.23],[.149,.242,.25],[.2,.261,.253]],28)
      loft(o,0x047247,[[.137,.24,.249],[.154,.25,.252]],28)
      for(const s of sides)lock(o,0x0fb166,[[0,.124,-.221],[-.16,.036,-.238],[-.287,-.083,-.26],[s*.12-.223,-.218,-.289]],.039,.012)
    }
    if(id===1||id===4||id===5){
      const pony=id===1,bob=id===4
      const shine=pony?0x513338:bob?0xffefff:0x373047
      ball(o,hair,0,.132,-.025,.222,.223,.241)
      for(let i=0;i<17;i++){
        const a=.93+i*.276,x=Math.sin(a),z=Math.cos(a)
        const y=pony?-.048:bob?-.21:-.412
        const r=pony?.187:bob?.264:.275
        const end=y+.045*Math.sin(i*41)
        const c=i%4?hair:dark(hair,.6)
        const path=[[.062*x,.282,.08*z],[x*.182,.237,z*.182],[x*.218,.122,z*.221],[x*r,y*.46,z*r-.036],[x*(r+.027*Math.cos(i*9)),end,z*r-.055]]
        lock(o,c,path,.078,pony?.009:.029)
        if(!pony&&i%2===0)lock(o,shine,path.map(([a,b,c],j)=>[a+.052*x,b+.024,c+.058*z]),.011)
      }
      if(pony){
        ball(o,gold,0,.311,-.167,.106,.098,.099)
        for(let i=0;i<8;i++){
          const dx=.024*i-.099
          lock(o,i===1||i===5?gold:hair,[[0,.312,-.185],[dx,.432,-.325],[dx*1.39,.38,-.501],[dx*1.63,.072,-.626],[dx*2.16-.142,-.19-.028*i,-.648],[dx*2.25-.24,-.082-i*.037,-.775]],.079)
        }
        for(const s of sides){
          lock(o,hair,[[.045,.287,.086],[s*.142,.237,.179],[s*.185,.066,.151],[s*.172,-.009,.124],[s*.213,-.105,.123]],.056)
          lock(o,gold,[[s*.038,.32,.125],[s*.125,.244,.182],[s*.18,.09,.177]],.013)
        }
        lock(o,hair,[[.097,.261,.042],[.018,.31,.17],[-.112,.247,.234],[-.113,.128,.232],[-.04,.093,.238]],.049)
        lock(o,gold,[[.02,.313,.211],[-.116,.228,.278],[-.115,.15,.254]],.01)
      }else{
        // Long swept fringe on the bob and a straight, notched fringe on Cauã.
        for(let j=-4;j<=4;j++){
          const u=j/4,x=u*.174,z=.245-.111*u*u
          const side=bob?-.075:.021*u
          const end=(bob?.09:.094)+.017*Math.cos(j*9)-.036*Math.abs(u)**5
          lock(o,j%3?hair:dark(hair,.73),[[.042+x*.28,.298,.063],[x*.72-side*.42,.247,z*.75],[x,.167,z*.95],[x+side*.46,end+.027,z],[x+side,end,z+.002]],.051,bob?.001:.014)
          if(j%2===0)lock(o,shine,[[x*.65,.254,z*.75+.042],[x,.179,z+.02],[x+side*.6,end+.023,z+.017]],.008)
        }
      }
    }
    if(id===3){
      loft(o,0x42252b,[[.059,.199,.2],[.153,.209,.212],[.227,.184,.198]],24)
      loft(o,hair,[[.139,.213,.226],[.208,.214,.222],[.288,.169,.177],[.314,.097,.101]],28,.89)
      const tuft=new T.IcosahedronGeometry(1,0)
      for(let j=0;j<78;j++){
        const a=j*2.4,h=j/77,r=.191*Math.sqrt(1-h*h)
        mesh(o,tuft,j%3?hair:0xe5b975,r*Math.sin(a),.193+.111*h,r*Math.cos(a)).scale.set(.043,.035+.011*Math.cos(j),.053)
      }
      for(const s of sides)for(let j=0;j<2;j++)lock(o,0xc88e63,[[s*.173,.084+j*.03,.121],[s*.199,.071+j*.03,.041],[s*.196,.057+j*.03,-.052]],.008)
    }
  }

  function jacket(o,id){
    const skin=skinColors[id],main=cloth[id],trim=colors[id],girl=id===1||id===4
    const shoulder=girl?.314:.392
    const base=id===3?0x191627:main
    loft(o,base,[[-.041,.236,.167],[.134,.239,.178],[.17,.258,.196],[.206,.233,.181],
      [.264,girl?.204:.236,.171],[.39,girl?.219:.286,.186],[.465,shoulder*.83,.207],
      [.542,shoulder*.92,.238],[.618,shoulder,.244],[.68,shoulder,.215],[.733,shoulder*.94,.185],
      [.806,.21,.151],[.86,.135,.125]],24,.85)
    loft(o,skin,[[.742,.161,.141],[.874,.125,.119],[1.04,.114,.119]],14)
    // Cloth gathering over the belt and curved folds under the arms.
    for(const s of sides){
      lock(o,dark(base,.68),[[s*.229,.421,.106],[s*.182,.384,.147],[s*.09,.33,.166]],.013)
      lock(o,dark(base,.55),[[s*.268,.528,.129],[s*.168,.495,.192],[s*.049,.484,.216]],.009)
      lock(o,dark(base,.71),[[s*.208,.199,.099],[s*.129,.219,.157],[s*.04,.255,.168]],.013)
    }
    const belt=id===0?0x5b291d:id===2?0x046447:ink
    loft(o,belt,[[.026,.271,.204],[.106,.265,.207],[.151,.257,.197]],24,.85)
    for(const y of [.042,.131])loft(o,id===0?0xaa693f:id===4?0x412c56:trim,[[y,.273,.208],[y+.009,.273,.208]],24,.85)
    if(id!==2&&id!==4){
      box(o,gold,0,.092,.211,.146,.089,.026)
      box(o,belt,0,.092,.227,.113,.067,.014)
      box(o,gold,0,.092,.238,.036,.036,.01).rotation.z=.785
    }
    for(const s of sides){
      if(id===0||id===3)for(let j=0;j<3;j++){
        const a=.46+j*.32
        ball(o,gold,Math.sin(a)*s*.28,.091,.215*Math.cos(a),.011)
      }
      if(id!==3){
        const piping=[0xb37952,ink,gold,ink,0xc799e7,red][id]
        tube(o,piping,[[s*.197,.147,.129],[s*(girl?.17:.191),.289,.109],[s*shoulder*.76,.484,.125],[s*shoulder*.91,.681,.109],[s*.19,.806,.098]],id===4?.01:.02)
      }
      if(id===1||id===0)tube(o,id===0?0xae7951:ink,[[s*.012,.151,.206],[s*.012,.271,.172],[s*.012,.401,.194],[s*.012,.597,.247],[s*.013,.696,.209],[s*.117,.81,.153]],.012)
      if(id===0){
        const pocket=group(o,s*.175,.539,.21)
        pocket.rotation.y=s*.28
        patch(pocket,0xc9966c,[[-.078,.041,.006],[.078,.041,.006],[.073,-.069,-.017],[0,-.096,-.016],[-.073,-.069,-.017]])
        patch(pocket,main,[[-.084,.054,.019],[.084,.054,.019],[.078,.018,.019],[0,-.015,.019],[-.078,.018,.019]])
        ball(pocket,0x643021,0,.015,.024,.012)
      }
      if(id===3){
        // Open teal vest framing the black undershirt.
        loft(o,main,[[.136,.079,.126,.031,s*.173],[.29,.077,.129,.036,s*.174],
          [.484,.111,.158,.039,s*.211],[.603,.121,.177,.049,s*.244],[.726,.109,.158,.027,s*.246],
          [.821,.098,.117,.022,s*.181]],16,.76)
        tube(o,0x32e9e1,[[s*.096,.156,.163],[s*.099,.29,.158],[s*.127,.518,.225],[s*.128,.621,.235],[s*.122,.742,.18],[s*.089,.822,.119]],.017)
        box(o,ink,s*.236,.473,.199,.132,.046,.019).rotation.z=s*.18
        for(let j=0;j<3;j++)box(o,0x55e7f5,s*.23,.456-.041*j,.199-j*.011,.104,.012,.011).rotation.z=s*.18
      }
      if(id===5||id===2){
        const edge=id===5?red:gold
        tube(o,edge,[[0,.666,.233],[s*.115,.7,.198],[s*.171,.75,.153],[s*.164,.819,.092]],.02)
        tube(o,edge,[[s*.343,.515,.02],[s*.337,.615,.134],[s*.283,.75,.139],[s*.2,.809,.084]],.02)
        if(id===5){
          patch(o,red,[[s*.083,.637,.243],[s*.291,.709,.15],[s*.283,.614,.187],[s*.151,.513,.217]])
          patch(o,red,[[s*.182,.424,.158],[s*.238,.468,.137],[s*.14,.2,.158],[s*.103,.178,.183]])
        }
      }
    }
    if(id===3||id===5){
      for(const s of sides){
        const path=[[0,.503,.258],[s*.082,.548,.257],[s*.145,.668,.221],[s*.175,.764,.159],[s*.15,.829,.088],[s*.125,.85,-.008]]
        const strand=new T.CatmullRomCurve3(path.map(v=>vec(...v)))
        tube(o,id===5?0xa71216:0xca8022,path,.012)
        for(let j=0;j<12;j++){
          const p=strand.getPointAt((j+.5)/12)
          if(id===3)torus(o,gold,p.x,p.y,p.z,.021,.009).rotation.y=j%2?.22:1.2
          else ball(o,j===4||j===5?bone:red,p.x,p.y,p.z,.021)
        }
      }
      if(id===3){
        torus(o,gold,0,.456,.258,.044,.013)
        box(o,0xffdb5a,0,.455,.255,.057,.057,.013).rotation.z=.75
      }
    }
    if(id===0){
      loft(o,red,[[.694,.153,.226],[.751,.244,.218],[.808,.249,.185],[.877,.196,.154],[.898,.162,.144]],22)
      for(const s of sides){
        lock(o,0xb20d24,[[s*.204,.831,.092],[s*.17,.789,.175],[s*.068,.734,.235],[0,.7,.258]],.027,.012)
        lock(o,0xff4540,[[s*.181,.86,.099],[s*.098,.831,.177],[0,.789,.209]],.015)
        const len=s<0?.36:.455
        loft(o,s<0?0xd51c2d:0xf53131,[[len,.008,.004,.246,s*.129],[len+.079,.059,.017,.262,s*.097],[.574,.045,.026,.281,s*.056],[.697,.037,.026,.251,s*.012]],9)
        lock(o,0x9a1326,[[0,.67,.291],[s*.046,.6,.293],[s*.101,len+.02,.259]],.011)
      }
      ball(o,0xb81224,0,.704,.259,.076,.065,.062)
      ball(o,red,0,.722,.274,.073,.054,.058)
      for(let i=0;i<2;i++)ball(o,0x744228,0,.243+i*.114,.195,.015)
    }
    if(id===4){
      for(const s of sides){
        tube(o,ink,[[s*.126,.863,.079],[s*.129,.779,.162],[s*.062,.641,.24],[0,.557,.244]],.041)
        tube(o,trim,[[s*.161,.84,.083],[s*.169,.738,.161],[s*.059,.559,.238]],.012)
        lock(o,ink,[[0,.108,.211],[s*.078,.021,.23],[s*.138,-.221,.221]],.043,.033)
      }
      tube(o,0xb5b2cb,[[0,.565,.239],[-.091,.391,.178],[-.167,.137,.126]],.01)
      box(o,ink,0,.102,.216,.129,.1,.051)
      const crest=group(o,.162,.614,.227)
      crest.rotation.y=.34
      torus(crest,trim,0,0,0,.053,.011)
      patch(crest,0x3e165b,[[-.03,.021,.006],[.035,.026,.006],[0,-.031,.006]])
    }
    if(id===1){
      loft(o,main,[[.711,.234,.2],[.819,.195,.17],[.903,.201,.174]],20)
      loft(o,ink,[[.88,.205,.18],[.91,.204,.178]],18)
      for(const s of sides){
        tube(o,ink,[[s*.195,.804,.087],[s*.139,.718,.187],[s*.091,.62,.233],[s*.072,.549,.237]],.023)
        ball(o,gold,s*.072,.535,.238,.022,.05,.022)
        patch(o,ink,[[s*.048,.448,.209],[s*.203,.538,.189],[s*.185,.449,.145],[s*.056,.354,.19]])
        patch(o,ink,[[s*.056,.323,.172],[s*.182,.42,.147],[s*.065,.245,.175]])
      }
    }
    if(id===2){
      for(let j=0;j<3;j++)box(o,gold,0,.423+j*.051,.212+j*.018,.27-j*.029,.019,.016).rotation.z=.36
      for(let j=0;j<2;j++)loft(o,j?0x00ac6c:gold,[[.051+j*.039,.277,.216],[.091+j*.039,.277,.216]],22)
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
  function build(scene,slot,info=Briga.roster[slot]){
    const design=info.design,heavy=design?.build==='volumoso',ninja=design?.outfit==='ninja'
    const id=design?(design.face==='feminino'?1:3):slot
    const skin=design?.skin??skinColors[id],accent=design?.accent??colors[id]
    const girl=id===1||id===4
    const sole=0xffecc4,shirt=design?.shirt??cloth[id],pants=design?.pants??[0x48323b,0x202534,0xf6e4b9,0x193246,0xf3f4ff,0x422330][id]
    const root=group(scene),basis=group(root)
    const toon=paint()
    const bone=(parent,make)=>part(parent,make,toon)
    const body=bone(basis,o=>design?Atelier.body(o,design,{loft,lock,patch}):jacket(o,id))
    const face=bone(body,o=>head(o,id,design))
    face.position.set(0,heavy?1.13:1.117,heavy?.117:.05)
    face.scale.setScalar(girl?1.035:1.066)
    if(design?.details){
      const {shape}=design.details
      face.scale.x*=shape==='fino'?.93:shape==='redondo'?1.08:1
      face.scale.y*=shape==='fino'?1.065:shape==='redondo'?.95:1
    }
    const hips=bone(basis,o=>{
      loft(o,pants,[[-.15,.172,.147],[-.072,.272,.191],[.056,.26,.184],[.098,.246,.158]])
      if(id===2)for(const s of sides)lock(o,s>0?gold:0x00a559,[[.16,.045,.162],[.206,-.169,.177],[.272,-.338,s*.045]],.021,.015)
    })
    // Limbs are sculpted from proximal to distal, along each bone's own Y axis.
    const limbs=sides.map(s=>{
      const thigh=bone(basis,o=>{
        const w=heavy?.255:design?.build==='pesado'?.192:id===0?.206:id===4?.17:girl?.141:.164
        const loose=heavy||id===0||id===4||id===2
        const seam=id===2?0x158854:accent
        loft(o,pants,[[-.073,w*.62],[.004,w*.91],[.1,w],[.18,w*1.04],[.29,w*.96],[.405,w*.81],
          [.429,w*(loose?.95:.81)],[.469,w*.85],[.518,w*.76],[.577,w*.71],[.603,w*.55]],18,.93)
        for(const f of sides){
          tube(o,seam,[[f*w*.97,.05,0],[f*w*1.036,.18,0],[f*w*.91,.323,0],[f*w*.85,.461,0],[f*w*.718,.531,0]],.015)
          if(id===1||id===2)lock(o,seam,[[f*w*.94,.112,-.07],[f*w*.99,.185,-.049],[f*w*.94,.303,-.026]],.012)
          if(loose)lock(o,dark(pants,.58),[[0,.447,f*w*.912],[f*w*.53,.413,f*w*.708],[f*w*.82,.386,0]],.011)
        }
        if(id===3||id===5)loft(o,dark(pants,.54),[[.388,.145],[.458,.148],[.504,.129]],14)
      })
      const leg=bone(basis,o=>{
        if(heavy){
          loft(o,pants,[[-.122,.137],[.065,.212],[.137,.212],[.272,.187],[.352,.15],[.48,.111],[.541,.093]],18)
          loft(o,ink,[[.279,.181],[.353,.157],[.482,.119]],18)
          loft(o,accent,[[.309,.178],[.342,.169]],18)
          return
        }
        const boot=id===0?0x482526:pants
        const trim=id===0?0x8c4524:accent
        loft(o,boot,[[-.086,.053],[-.038,.103],[.032,.125],[.121,.124],[.192,.134,.129,-.008],
          [.252,.123,.126,-.019],[.316,.108,.113,-.018],[.426,.083,.09,-.01],[.546,.083]],16)
        if(id===4||id===2){
          loft(o,pants,[[.025,.127],[.108,.15],[.212,.147],[.315,.133],[.42,.119],[.448,.126],[.482,.116]],16)
          loft(o,id===4?0xd9ccea:0x128759,[[.449,.126],[.469,.124]],14)
        }else if(id===0){
          loft(o,trim,[[.054,.132],[.163,.152],[.182,.151]],16)
          for(const y of [.071,.166])loft(o,0xb36a34,[[y,.144+(y-.071)*.11],[y+.011,.145+(y-.071)*.11]])
          loft(o,trim,[[.416,.098],[.459,.107]],16)
          for(const f of sides)ball(o,gold,f*.103,.434,0,.014,.019,.019)
        }else{
          loft(o,ink,[[.019,.121],[.09,.138],[.177,.147],[.211,.139]],16)
          for(const y of [.085,.157])loft(o,trim,[[y,.146],[y+.023,.148]],16)
        }
      })
      const shoe=bone(basis,o=>{
        if(id===2){
          // Bare feet with separate toes, a rounded heel and an ankle wrap.
          loft(o,skin,[[-.13,.088,.174,.061],[-.102,.11,.201,.06],[-.079,.104,.201,.06],[-.021,.09,.138,.013],[.079,.083,.098,-.007]],16)
          for(let j=0;j<5;j++)ball(o,skin,s*(j-2)*.041,-.1,.247-.008*j,.026-j*.0016,.028,.05-j*.002)
          loft(o,sole,[[.016,.093,.114],[.081,.091,.104]],16)
          return
        }
        const shoes=design?.details?.shoes??(id===0?0x512822:id===4?0x342545:black)
        loft(o,shoes,[[-.117,.109,.219,.073],[-.074,.115,.22,.075],[-.046,.111,.216,.071],[-.012,.103,.174,.044],[.061,.092,.108,-.008],[.106,.089,.1,-.007]],16,.75)
        loft(o,id===0?ink:sole,[[-.132,.112,.225,.073],[-.1,.115,.224,.075]],16,.74)
        if(id===0){
          box(o,0x1a0f16,0,-.126,-.063,.199,.027,.165)
          loft(o,0x8d4625,[[.024,.104,.13],[.055,.102,.12]],14)
        }else{
          loft(o,accent,[[.06,.102,.118,-.008],[.089,.099,.109,-.008]],16)
          for(let j=0;j<3;j++)box(o,j===1?sole:accent,0,.041-j*.026,.134+j*.04,.139,.017,.023)
          for(const f of sides)lock(o,accent,[[f*.107,.003,-.046],[f*.121,-.072,.049],[f*.11,-.05,.207]],.018)
        }
      })
      const upper=bone(basis,o=>{
        const sleeve=design?!['regata','colete','semCamisa'].includes(design.outfit):id===0||id===1||id===4
        const w=heavy?.187:design?.build==='pesado'?.151:girl?.106:id===5?.143:.134
        const shell=sleeve?shirt:skin
        // Deltoid narrows into the biceps and flares into the elbow.
        loft(o,shell,[[-.107,w*.58],[-.074,w*1.02],[-.01,w*1.23],[.071,w*1.24],[.128,w*1.11],[.19,w*.997],
          [.264,w*1.068,w*1.13,-.008],[.329,w*.972],[.379,w*.755],[.421,w*.71]],18)
        if(id===4){
          loft(o,shirt,[[.006,.136],[.122,.15],[.212,.137],[.242,.148],[.339,.125],[.417,.139]],16)
          loft(o,accent,[[.155,.15],[.188,.146]],16)
        }else if(ninja){
          loft(o,shirt,[[.214,w*1.08],[.338,w*1.13],[.438,w*.87]],18)
          loft(o,ink,[[.326,w*1.16],[.37,w*1.14]],18)
        }else if(sleeve){
          loft(o,skin,[[.302,w],[.368,w*.88],[.427,w*.744]],16)
          loft(o,shirt,[[.035,w*1.26],[.119,w*1.24],[.198,w*1.09],[.228,w*1.18],[.265,w*1.13],[.283,w*1.24],[.321,w*1.17]],16)
          const cuff=id===1?ink:0xd09c68
          loft(o,cuff,[[.271,w*1.245],[.315,w*1.201],[.333,w*1.146]])
          loft(o,shirt,[[.285,w*1.256],[.304,w*1.244]])
        }else{
          loft(o,accent,[[.15,w*1.104],[.189,w*1.085],[.226,w*1.18]])
          loft(o,id===2?gold:ink,[[.165,w*1.116],[.188,w*1.105]])
          if(id===5||id===3)loft(o,ink,[[.245,w*1.186],[.27,w*1.19]])
        }
      })
      const arm=bone(basis,o=>{
        const w=heavy?.157:girl?.101:.122
        loft(o,ninja?shirt:skin,[[-.086,w*.37],[-.052,w*.773],[.014,w*.86],[.101,w*1.05],[.147,w*1.06],[.214,w*.92],[.313,w*.69],[.41,w*.61]])
        const cuff=id===0?0x68311b:id===2?0xf5d9a2:ink
        loft(o,cuff,[[.183,w*1.04],[.21,w*1.048],[.304,w*.852],[.356,w*.827],[.404,w*.94]])
        if(id===4)loft(o,shirt,[[-.084,.089],[.032,.143],[.153,.13],[.232,.108],[.257,.122],[.298,.116]],16)
        for(let j=0;j<3;j++){
          if(id===4&&j<2)continue
          const r=w*[1.057,.942,.897][j],y=.192+.072*j
          loft(o,j===1?dark(cuff,.54):id===0?0xb7602f:accent,[[y,r],[y+.025,r]])
        }
        if(id===0)for(const f of sides)ball(o,gold,0,.22,f*.131,.016)
      })
      const glove=bone(basis,o=>{
        const leather=design?.gloves??(id===0?0x502921:id===2?0xe8c793:ink)
        loft(o,leather,[[-.127,.065,.073],[-.097,.106,.103],[.003,.121,.119],[.098,.109,.106],[.118,.067,.081]],16,.72)
        for(let j=0;j<4;j++){
          const y=.089-j*.055,x=.078-.006*j
          ball(o,leather,x,y,-s*.029,.076,.039,.086)
          ball(o,skin,x+.034,y,s*.038,.046,.031,.047)
        }
        ball(o,leather,.005,.036,.107*s,.083,.055,.053).rotation.z=-.58
        ball(o,skin,.057,.003,.119*s,.042,.044,.038)
        box(o,accent,.002,.002,-s*.116,.133,.112,.024)
        box(o,leather,.002,.002,-s*.131,.073,.061,.011).rotation.z=.79
      })
      // A raised index and three curled fingers replace the fist during the gesture.
      const noHand=s===-1&&info.moves.some(m=>m.kind==='refuse')?bone(basis,o=>{
        const palm=design?.gloves??ink
        ball(o,palm,0,.018,0,.128,.143,.093)
        for(let j=0;j<3;j++){
          const x=-.086+j*.057
          ball(o,palm,x,.101,.051,.041,.065,.068)
          ball(o,skin,x,.068,.109,.031,.041,.033)
        }
        rod(o,palm,[.079,.079,0],[.085,.231,.013],.052,.044,12)
        rod(o,skin,[.085,.213,.013],[.081,.345,.011],.045,.034,12)
        ball(o,skin,.081,.344,.011,.034,.044,.034)
        ball(o,palm,.087,.007,.078,.061,.048,.072).rotation.z=.58
        ball(o,skin,.048,.012,.136,.048,.033,.037)
        loft(o,accent,[[-.13,.11,.087],[-.074,.113,.098]],14)
      }):null
      if(noHand)noHand.visible=false
      if(girl)glove.scale.setScalar(.86)
      if(heavy)glove.scale.setScalar(1.21)
      return {s,thigh,leg,shoe,upper,arm,glove,noHand}
    })
    // The three props use exaggerated comic silhouettes, solely for the move animations.
    const props=(design?info.moves.some(m=>['rocket','barrage'].includes(m.kind)):id===3)?['shot','barrage','rocket'].map((kind,j)=>bone(basis,o=>{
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
    // The curled silhouette includes folded tunic and belt. Exposed arms,
    // shoes, head and shoulders remain articulated around the same centre.
    const fold=info.moves.some(m=>m.steps?.some(s=>s.op==='curl'))?bone(basis,o=>{
      ball(o,shirt,0,0,0,.874,.874,.73)
      for(const [y,r,c] of [[-.12,.876,ink],[.012,.891,accent],[.097,.884,ink]]){
        loft(o,c,[[y-.055,r*.99,r*.83],[y+.045,r,r*.84]],32)
      }
      for(const s of sides){
        lock(o,ink,[[.45*s,.736,.08],[.39*s,.52,.497],[.25*s,.31,.657],[.09*s,.1,.73]],.047,.028)
      }
    }):null
    return {root,basis,body,face,limbs,hips,props,fold,toon,id:info.stance??id,info}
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
  // Take the support point from the last stance *before* the attack. In the
  // ginga either leg can be the one bearing weight when the input arrives.
  function plantFoot(model,p,action,readyX){
    if(model.plant?.action===action)return model.plant
    let s=1,foot=vec(readyX,.138,-.178)
    if(model.lastActor===p){
      const front=model.limbs.find(l=>l.s===1),rear=model.limbs.find(l=>l.s===-1)
      const leg=model.id===2&&front.shoe.position.y>rear.shoe.position.y+.01?rear:front
      s=leg.s
      foot=leg.shoe.position.clone()
      foot.y=.138
    }
    return {action,s,foot}
  }
  // Start the transfer before unfolding the knee and finish it at contact.
  function kickTiming(t,peak,duration){
    const wind=t/peak,back=(duration-t)/(duration-peak)
    return {
      load:smooth(wind)*smooth(back/.75),
      gather:smooth(wind/.68)*smooth(back/.70),
      fold:smooth((wind-.20)/.56)*smooth((back-.19)/.56),
      extend:smooth((wind-.53)/.47)*smooth((back-.33)/.51)
    }
  }
  // Tomoe nage. The thrower sits, rolls onto the shoulders, extends one
  // foot into the other fighter's belt and then rocks forward to stand.
  function throwPose(a,size){
    const g=a.grip, u=g?.phase??0
    const reach=g?1-smooth((u-.38)/.16):pulse(a.t,a.m.start,a.m.duration)
    const sit=smooth((u-.04)/.28)*(1-smooth((u-.81)/.19))
    const roll=smooth((u-.12)/.28)*(1-smooth((u-.76)/.19))
    const push=pulse(u-.29,.23,.48)
    const lift=smooth((u-.09)/.18)*(1-smooth((u-.64)/.2))
    const waist=.28+.22*push
    const chest=g?(g.distance+Math.sin(g.angle)*.6)/size:1.04
    const collar=g?(g.waist+Math.cos(g.angle)*.6)/size:1.55
    return {reach,sit,roll,push,lift,waist,chest,collar,u,g}
  }
  function pose(model,p,t,opt={}){
    const {root,basis,body,face,hips,id,limbs,props,info}=model
    const {menu=false,final=false,win=0}=opt
    const held=p.held
    const fall=p.fall?falling(p.fall,final,id):held?falling({age:held.turn,land:1},false,id):null
    root.position.set(p.x,p.y,0)
    root.scale.set(info.size*p.face,info.size,info.size)
    root.rotation.set(0,0,0)
    basis.position.set(0,0,0)
    basis.rotation.set(0,menu?-.36:0,0)
    model.toon.uniforms.flash.value=p.flash>0?p.flash*4.2:0
    const heavy=info.design?.build==='volumoso'
    const a=p.pose??(p.action?.m.steps?p.action.pose:p.action),k=a?.m.kind||'',elapsed=a?.t||0
    const curl=p.action?.curl,tuck=curl?.tuck||0
    basis.scale.setScalar(1)
    if(model.fold){
      model.fold.visible=tuck>0
      model.fold.position.set(0,1,-.12)
      model.fold.scale.setScalar(Math.max(.001,tuck))
      model.fold.rotation.z=.25
    }
    if(curl){
      // Fold around the hips, then rotate the entire tucked skeleton about its centre.
      const scale=1+(curl.scale-1)*tuck,angle=-TAU*curl.turn
      basis.scale.setScalar(scale)
      basis.rotation.z=angle
      basis.position.set(scale*Math.sin(angle),scale*(1-.088*tuck-Math.cos(angle)),0)
    }
    const toss=k==='backThrow'?throwPose(a,info.size):null
    const peak=a?.m.start||.3, duration=a?.m.duration||1
    const series=a&&Briga.kickBeat(a.m,elapsed)
    const bandal=k==='bandal'
    const mist=id===4&&k==='wave'
    const motion=series?pulse(series.u,.48,1):pulse(elapsed,peak,duration)
    const snap=series?pulse((series.u-.21)/.67,.43,1):0
    const vertical=mist?pulse(elapsed,peak,duration*.92):0
    const extension=smooth((elapsed-.31*peak)/(.69*peak))*smooth((duration-elapsed)/((duration-peak)*.72))
    const prep=series?0:pulse(elapsed,.36*peak,.84*peak)
    const no=k==='refuse'?smooth(elapsed/.28)*smooth((duration-elapsed)/.28):0
    const wag=no*Math.sin((elapsed-.23)*Math.PI*5.6)
    const uppercut=k==='uppercut'?pulse(elapsed,duration*.6,duration):0
    const throwing=k==='toss'||k==='bola'||k==='lasso'||k==='molotov'
    const cast=k==='lightning'?smooth(elapsed/peak)*smooth((duration-elapsed)/.42):0
    const arrow=k==='arrow'?smooth(elapsed/peak)*smooth((duration-elapsed)/.36):0
    const crossed=k==='cross'?smooth(elapsed/.27)*smooth((duration-elapsed)/.23):0
    const invoke=k==='spirits'||k==='gather'?smooth(elapsed/peak)*smooth((duration-elapsed)/.48):0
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
    // Aim at the opponent as the jump rises and falls, in rig coordinates.
    const airAim=a?.air?clamp((1.94+(opt.targetY??0)-p.y)/info.size,.86,1.97):0
    const lowFist=k==='lowPunch'||k==='duckPunch'
    const lowFoot=k==='lowKick'||k==='duckKick'
    const strike=lowFist||['punch','rush'].includes(k)?extension:0
    const legKick=lowFoot||['kick','round','sweep','spin'].includes(k)
    const kick=legKick||k==='cyclone'?extension:0
    const spin=series&&!bandal?TAU*series.u:['round','spin','twirl'].includes(k)?TAU*smooth(elapsed/duration):0
    const stanceDepth=[.02,0,0,.04,.055,.083][id]
    const readyX=id===2?.46:.487+stanceDepth*.82
    const plant=(legKick&&!a.air||mist||series)?plantFoot(model,p,a,readyX):null
    model.plant=plant
    model.lastActor=p
    const side=bandal&&series.index%2?1:plant?-plant.s:-1
    const pivot=bandal?-.92*snap*side:0
    // Dendê rolls into a two-hand balance. Transfer weight to the hands,
    // scissor the legs above the hips, then return to his ginga.
    const inverted=k==='cyclone'?pulse(elapsed,peak,duration*.87):0
    const slam=k==='quake'?motion:0
    const breath=Math.sin(t*(id===2?4.4:3.8)+id)
    const crouch=p.low||p.fall?.low&&fall.up<.01
    const low=(k==='crouch'||k==='drop'?.53*motion:k==='uppercut'?.29*prep:k==='leap'?-.29*motion:0)+(crouch?.57:0)+(k==='lowPunch'?.25:0)*motion+.11*prep+(k==='sweep'?.54:k==='quake'?.38:0)*motion
    const idle=1-Math.max(jump,hit,fall?1-fall.up:0,win,motion,travel,p.guard||p.low?1:0)
    // One beat per foot. The weight shifts onto the planted leg as the
    // opposite foot steps back. Shoulders counter-rotate against the hips.
    const ginga=id===2&&!tied&&!held?Math.min(idle,1-extension):0
    const phase=t*TAU/1.84
    const beat=ginga?Math.sin(phase):0
    const sway=ginga*beat, dip=sway*beat
    const stance=id===2?.12*ginga+.08*travel+.09*Math.abs(gait):stanceDepth*idle
    const width=id===2?.465+.25*gait:.487+stance*.82+.286*gait
    const brace=id===5?idle*(1-invoke)*(1-reachIn)*(1-arrow):0
    const h=1.123-.095*brace-.23*reachIn+.33*lift-.23*drive+.028*breath+.04*Math.abs(gait)-low-.081*hit-.1*jump-stance-.11*dip
    // Transfer weight over the pivot, leaving aerial kicks on their own path.
    const support=legKick?1-jump:0
    const {load,gather,fold,extend}=kickTiming(elapsed,peak,duration)
    const balance=support*load,chamber=support*gather,driveKick=support*extend
    const groundLow=k==='duckKick'||k==='sweep'
    const pivotX=plant?.foot.x??readyX
    const base=vec(.053*breath-(plant?.018:.148)*prep+.165*strike-.163*kick*(1-support),h,0)
    if(airAim)base.x+=jump*(.43*kick+.15*strike)
    if(ginga){
      base.x+=.11*ginga-.21*dip-.12*sway
      base.z=.13*sway
    }
    base.x+=.105*reachIn+.045*lift
    if(balance){
      const height=groundLow?.61:k==='lowKick'?1.057:1.18
      base.x+=(pivotX+.04-base.x)*balance
      base.y+=(height-base.y)*balance
      base.z+=((plant?.foot.z||0)*.48-base.z)*balance
    }
    if(series){
      base.x+=(pivotX+.04-base.x)*motion
      base.y+=(1.164-base.y)*motion
    }
    if(mist){
      base.x+=(pivotX+.035-base.x)*vertical
      base.y+=(1.179-base.y)*vertical
    }
    if(inverted)base.lerp(vec(.24,1.44,.04),inverted)
    if(toss){
      base.x+=(.12*toss.reach-.09*toss.roll-base.x)*Math.max(toss.sit,toss.reach)
      base.y+=(toss.waist-base.y)*toss.sit
    }
    if(fall){
      base.x+=.11*fall.bend-.09*fall.drop+.13*fall.sit
      base.y+=(fall.waist-base.y)*fall.drop-.19*fall.sit
    }
    if(uppercut){base.y+=.155*uppercut;base.x+=.22*uppercut}
    if(tuck)base.lerp(vec(-.433,.785,.215),tuck)
    body.position.copy(base);hips.position.copy(base)
    const yaw=(id===2?.77+.25*travel:.64)+.076*breath+.19*gait+.48*ginga-.39*sway+.82*strike-.34*prep+spin+pivot
    body.rotation.order='ZXY'
    body.rotation.set(.04+.32*hit-.115*sway,yaw,-.095-.49*stance-.15*dip-.149*strike+.36*kick+.4*hit-.24*low+.06*breath)
    if(crossed){
      body.rotation.y+=(.43-body.rotation.y)*crossed
      body.rotation.z+=(.035-body.rotation.z)*crossed
    }
    if(inverted){
      body.rotation.z+=(2.66-body.rotation.z)*inverted
      body.rotation.y*=1-inverted
    }
    if(series)body.rotation.z+=(bandal?.23:.31)*motion
    body.rotation.z+=.41*vertical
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
    if(balance){
      const tilt=groundLow?-.09:k==='lowKick'?.025:id===2?.095:.155
      body.rotation.z+=(tilt-body.rotation.z)*balance
      if(!spin)hips.rotation.y+=(1.82-hips.rotation.y)*balance
      hips.rotation.z=(groundLow?.038:.194)*driveKick
    }
    if(airAim){
      hips.rotation.y+=(2.02-hips.rotation.y)*jump*kick
      body.rotation.z-=jump*(.16*kick+.29*strike)
    }
    if(mist)hips.rotation.y+=(2.12-hips.rotation.y)*vertical
    if(toss){
      body.rotation.z+=(-.36+1.82*toss.roll-body.rotation.z)*toss.sit-.22*toss.reach*(1-toss.sit)
      body.rotation.y+=(1.34-body.rotation.y)*Math.max(toss.reach,toss.sit)
      hips.rotation.z=1.45*toss.roll
    }
    face.rotation.set(.037+.05*breath-.31*hit,(menu?.91:1.31)-yaw+spin,-.058)
    if(menu)face.rotation.y-=.086
    if(toss){
      face.rotation.y+=(.06-face.rotation.y)*Math.max(toss.sit,toss.reach)
      face.rotation.z-=.42*toss.roll
    }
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
    if(held?.back){
      // Rotate about the moving pelvis, not the fighter's ground origin.
      // The last quarter blends into the same supine pose used after impact.
      const angle=(held.angle-body.rotation.z)*held.pull
      basis.rotation.z=angle
      const origin=base.clone().applyEuler(basis.rotation)
      basis.position.set(base.x*(1-held.pull)-origin.x,
        base.y+(held.waist/info.size-p.y-base.y)*held.pull-origin.y,0)
    }
    if(no){
      body.rotation.set(body.rotation.x*(1-no),body.rotation.y*(1-no),body.rotation.z*(1-no))
      face.rotation.set(-.06*no,face.rotation.y*(1-no)+.123*wag,-.084*no)
      hips.rotation.y*=1-.75*no
    }
    if(uppercut){
      body.rotation.y+=.92*uppercut
      body.rotation.z+=.27*uppercut-.29*prep
      face.rotation.y-=.76*uppercut
    }
    if(tuck){
      body.rotation.set(0,body.rotation.y+(1.45-body.rotation.y)*tuck,body.rotation.z+(-1.14-body.rotation.z)*tuck)
      hips.rotation.y+=(1.56-hips.rotation.y)*tuck
      face.rotation.set(.54*tuck,face.rotation.y*(1-tuck),0)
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
    for(const {s,thigh,leg,shoe,upper,arm,glove,noHand} of limbs){
      const front=s===1
      const hip=vec(s*(heavy?.231:.166),0,0).applyMatrix4(hips.matrix)
      const step=travel?travel*Math.max(0,Math.cos(t*12)*s):0
      const ankle=vec(s*width,.138+step*.22,-s*.178)
      const back=smooth(s*beat)
      if(ginga){
        // Pass through a wide parallel base. Lift only the travelling foot.
        const lift=4*back*(1-back)
        const planted=front?.46:.09
        ankle.lerp(vec(planted-(planted+.62)*back,.138+.145*lift+.046*back,-s*(.39-.2*back)),ginga)
      }
      const strikingLeg=s===side
      // In a Bandal combination the kicking leg lands forward and becomes
      // the next support. Step back only after the final kick has retracted.
      if(bandal&&!front){
        const forward=smooth((series.index+series.u-.48)/.46)
        const reset=series.last?smooth((series.u-.76)/.24):0
        ankle.x+=(pivotX-ankle.x)*forward*(1-reset)
        ankle.y+=.13*4*reset*(1-reset)
      }
      if(plant&&s===plant.s){
        // Once the leg is back under the body the idle step can resume.
        const release=id===2?smooth((duration-elapsed)/.085):1
        ankle.lerp(plant.foot,release)
      }
      if(jump)ankle.addScaledVector(vec(front?.065:-.17,front?.448:.175,0),jump)
      if(kick&&!front&&support<1){
        const flight=k==='cyclone'?vec(1.184,1.82,.09):vec(1.33,airAim,.09)
        ankle.lerp(flight,kick*(1-support))
      }
      if(chamber&&strikingLeg){
        // Bring the heel under the body before lifting it to avoid a knee flip.
        ankle.x+=(hip.x+.478-ankle.x)*chamber
        ankle.y+=(hip.y-(groundLow?.28:lowFoot?.39:.24)-ankle.y)*fold*support
        ankle.z+=(hip.z-s*.178-ankle.z)*chamber
        const y=groundLow?.246:k==='lowKick'?.49:1.845
        const reach=Math.sqrt(Math.max(0,1.087**2-(y-hip.y)**2-.055**2))
        const distance=(opt.gap??Infinity)/info.size
        const x=clamp(distance-(lowFoot?.28:.20),hip.x+(lowFoot?.5:.35),hip.x+reach)
        ankle.lerp(vec(x,y,hip.z-s*.055),driveKick)
      }
      if(inverted){
        const swing=(elapsed-peak)*5.4
        ankle.lerp(front?vec(-.28+.53*swing,2.38-.16*swing,-.18):vec(1.34-.2*swing,1.67+.44*swing,.23),inverted)
      }
      // A high rising kick releases the low wave. Alternating Bandal kicks
      // fold at the knee, then sweep through the opponent on the same beat.
      if(mist&&strikingLeg){
        const arc=vertical*1.45-.12
        ankle.lerp(vec(hip.x+1.09*Math.cos(arc),hip.y+1.09*Math.sin(arc),hip.z),vertical)
      }
      if(series&&strikingLeg){
        const theta=(series.u-.5)*(bandal?2.9:5.8)*side
        const high=bandal?1.29+.09*(series.index%3):1.64+.17*(series.index%2)
        const reach=bandal?1.26:1.177
        const tuck=smooth(series.u/.26)*smooth((1-series.u)/.26)
        ankle.lerp(vec(pivotX+.18,.78,-s*.32),tuck)
        ankle.lerp(vec(.04+reach*Math.cos(theta),high,reach*Math.sin(theta)-s*.13),snap)
      }
      if(win)ankle.x*=.85
      if(fall){
        const {feet,swing,bump,sit}=fall
        ankle.lerp(vec(front?.93:1.066,front?.132:.158,front?-.29:.4),feet)
        ankle.x+=s*(.09*swing-.18*sit)
        ankle.y+=(front?.46:.87)*swing+(front?.084:.166)*bump
        ankle.z+=s*-.1*swing
      }
      const kneePole=vec(.85,0,front?-.42:.77)
      if(toss){
        const {sit,roll,lift,u,g}=toss
        if(front&&g){
          const drive=vec(g.distance/info.size-.16,g.waist/info.size-.14,-.1)
          drive.lerp(vec(-.59,1.48,-.16),smooth((u-.51)/.11))
          ankle.lerp(drive,lift)
        }else{
          ankle.lerp(vec(.66-.22*roll,.138+.4*toss.push,.22),sit)
        }
        kneePole.lerp(vec(.77,1,-s*.47),sit)
        ankle.copy(diff(ankle,hip).clampLength(0,1.095)).add(hip)
      }
      if(airAim&&strikingLeg)kneePole.lerp(vec(.26,1,.55),kick*jump)
      if(balance)kneePole.lerp(strikingLeg?vec(.3,1,-s*(lowFoot?.81:.32)):vec(.58,0,-s),chamber)
      if(mist||series){
        const legPhase=series?motion:vertical
        const bend=strikingLeg?vec(.48,1,-s*.86):vec(.38,0,-s)
        kneePole.lerp(bend,legPhase)
      }
      if(tuck){
        ankle.lerp(vec(-.13,.408,-s*.27),tuck)
        kneePole.lerp(vec(.97,.24,-s*.22),tuck)
      }
      const thighLength=.557,shinLength=.538
      if(((mist||series)&&strikingLeg)||kick&&(strikingLeg||inverted)){
        // Limit only the moving limb. Do not lift a planted foot off the floor.
        const span=diff(ankle,hip).clampLength(0,thighLength+shinLength)
        ankle.copy(hip).add(span)
      }
      const knee=joint(hip,ankle,kneePole,thighLength,shinLength)
      if(fall){
        const mid=hip.clone().lerp(ankle,.51)
        mid.y+=front?.262:.09
        mid.z+=front?-.076:.055
        knee.lerp(mid,fall.feet)
      }
      align(thigh,hip,knee,.571);align(leg,knee,ankle,.53)
      shoe.position.copy(ankle)
      shoe.rotation.set(.04,.98+(front?.4:-.45),kick&&strikingLeg?.3:0,balance||mist||series?'ZXY':'XYZ')
      if(balance){
        if(!strikingLeg){
          shoe.rotation.y+=(.95-shoe.rotation.y)*balance
          shoe.rotation.x*=1-balance
        }else{
          shoe.rotation.y+=(1.43-shoe.rotation.y)*balance
          shoe.rotation.z+=((groundLow?.026:k==='lowKick'?-.24:.428)-shoe.rotation.z)*driveKick-.55*(fold-extend)*support
        }
      }
      if(airAim&&strikingLeg){
        shoe.rotation.y+=(1.43-shoe.rotation.y)*kick*jump
        shoe.rotation.z+=((airAim-1.06)*.65-shoe.rotation.z)*kick*jump
      }
      if(strikingLeg){
        shoe.rotation.z+=1.46*vertical+.37*snap
        shoe.rotation.y+=(1.43-shoe.rotation.y)*vertical+.81*side*snap
      }else if(mist||series){
        shoe.rotation.y+=(.95-shoe.rotation.y)*(mist?vertical:motion)
      }
      if(ginga){
        shoe.rotation.y+=ginga*(front?.29:-.07)+ginga*back*(front?-.16:.84)
        shoe.rotation.z-=.17*back*ginga
      }
      if(fall)shoe.rotation.z+=(front?.84:1.29)*fall.feet+.38*fall.swing
      if(toss)shoe.rotation.z+=front?toss.lift*(.68+1.35*toss.roll):toss.push*.64
      if(tuck)shoe.rotation.z+=(1.14-shoe.rotation.z)*tuck
      const shoulder=vec(s*(heavy?.47:id===1||id===4?.301:.366),.683,0).applyMatrix4(body.matrix)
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
      if(heavy){
        hand.x+=front?.23:.196
        hand.y+=.132
        hand.z-=s*.17
        pole.x+=.385
        pole.z-=s*.42
      }
      if(menu)hand.y-=front?.061:.042
      if(p.guard){
        if(p.low)hand.set(front?.72:.62,h+.79-.114*s,-s*.191)
        else hand.set(front?.427:.338,h+1.016-.165*s,-s*.158)
      }
      if(hit)hand.lerp(vec(.043,h+.42,-s*.51),hit)
      if(strike&&!front){
        const height=k==='lowPunch'?1.03:k==='duckPunch'?.73:k==='punch'?airAim||1.97:1.694
        hand.lerp(vec(lowFist?1.24:1.33,height,.09),strike)
        if(airAim)hand.copy(diff(hand,shoulder).clampLength(0,.845)).add(shoulder)
      }
      if(kick&&id!==2){
        hand.lerp(vec(front?.384:-.77,h+.46,front?-.29:.459),kick*(1-support))
        hand.lerp(vec(base.x+(front?.417:-.383),base.y+(front?.56:.69),front?-.29:.459),balance)
      }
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
      if(toss){
        hand.lerp(shoulder.clone().add(vec(.3,.51,-s*.16)),toss.sit)
        hand.lerp(vec(toss.chest,toss.collar,-s*.32),toss.reach)
        hand.copy(diff(hand,shoulder).clampLength(0,.845)).add(shoulder)
        pole.lerp(vec(.24,.12,-s),toss.sit)
      }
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
      if(k==='sweep'&&!front)hand.lerp(vec(-.38,.16,.41),motion)
      if(slam)hand.lerp(vec(.82,.146,-s*.22),slam)
      if(fall){
        const {swing,roll,sit,bump}=fall
        hand.lerp(vec(front?.38:-.35,1.35+s*.27,-s*.62),swing)
        hand.lerp(vec(front?-1.19:-.08,.147+.056*bump,front?-.872:.678),roll)
        hand.lerp(vec(front?.54:-.55,front?.88:.16,-s*.37),sit)
      }
      if(no){
        hand.lerp(front?vec(heavy?.51:.41,h+.21,.32):vec(-.52-.119*wag,h+.92,.403),no)
        pole.lerp(vec(front?.72:-.81,-1,.23),no)
      }
      if(k==='uppercut'){
        const u=elapsed/duration,load=pulse(u,.21,.54),drive=pulse(u,.55,1)
        if(!front){
          hand.lerp(vec(.62,.919,.41),load)
          hand.lerp(vec(.87,2.59,.11),drive)
          pole.lerp(vec(.82,-1,.34),drive)
        }else hand.lerp(vec(.31,1.52,-.55),drive)
      }
      if(k==='drop')hand.lerp(vec(.65,.71,-s*.32),motion)
      if(tuck){
        hand.lerp(vec(-.08,.623,-s*.46),tuck)
        pole.lerp(vec(.41,-.87,-s*.46),tuck)
      }
      if(crossed){
        hand.lerp(vec(-s*(heavy?.227:.18),.56+s*.086,heavy?.481:.39).applyMatrix4(body.matrix),crossed)
        pole.lerp(vec(.74*s,-1,.48).applyQuaternion(body.quaternion),crossed)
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
      if(noHand){
        noHand.visible=no>.39
        glove.visible=!noHand.visible
        noHand.position.copy(hand)
        noHand.rotation.set(.035,-.07,.56*wag)
      }
      glove.position.copy(hand)
      glove.rotation.set(-.28*s,-.18*s,(front?.17:-.16)+(fall?fall.roll*s:0))
    }
    if(p.rebuild)reassemble(model,1-p.rebuild/Briga.rebuildTime)
  }
  // Pose writes fresh joint transforms every frame. Separate the actual rigid
  // pieces after IK, then pull them back to their live sockets from the feet up.
  function reassemble(model,u){
    const burst=1-(1-clamp(u/.36,0,1))**2
    function partOut(part,x,y,z,spin,delay){
      const out=burst*(1-smooth((u-.38-delay)/.34))
      part.position.x+=x*out
      part.position.z+=z*out
      part.position.y=Math.max(.12,part.position.y+(y+.26*Math.sin(Math.PI*clamp(u/.57,0,1)))*out)
      part.rotation.z+=spin*out
    }
    partOut(model.hips,-.26,-.42,.17,.5,.03)
    partOut(model.body,-.09,.41,-.23,.19,.11)
    for(const {thigh,leg,shoe,upper,arm,glove,s} of model.limbs){
      partOut(thigh,s*.51,.14,s*.34,s*.89,.05)
      partOut(leg,s*.86,.12,-s*.27,s*1.26,.01)
      partOut(shoe,s*.64,.16,s*.16,-s*.48,0)
      partOut(upper,s*.78,.58,-s*.26,s*1.84,.13)
      partOut(arm,s*1.02,.02,-s*.41,-s*1.43,.18)
      partOut(glove,s*1.14,.56,s*.43,s*2.64,.23)
    }
  }
  return {build,pose,paint,part,lock}
})()
