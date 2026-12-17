// Foregrounds share a world-space contact plane, so no stage changes hit distances.
function outdoorStage(parent,id){
  const {T,PI,TAU,group,mesh,box,rod,tube,texture,bake}=Art
  const stage=group(parent),props=group(stage)
  const ranch=id==='pampa',dock=id==='igarape',neon=id==='cais',park=id==='jardim'
  let seed=14251
  const random=()=>{seed=seed*16807%2147483647;return seed/2147483647}
  const mix=list=>list[Math.floor(random()*list.length)]
  const base={pampa:'#b5683b',igarape:'#302a35',jardim:'#362c51',cais:'#151433',pelourinho:'#50485c'}
  const map=texture(2048,1024,(c,w,h)=>{
    const paint=(color,...rect)=>{c.fillStyle=color;c.fillRect(...rect)}
    function glow(x,y,color,r){
      const g=c.createRadialGradient(x,y,0,x,y,r)
      g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
      paint(g,0,0,w,h)
    }
    paint(base[id]||'#231523',0,0,w,h)
    if(id==='dojo'){
      for(let y=0;y<h;y+=172)for(let x=0;x<w;x+=327){
        paint('#351d21',x,y,325,170)
        paint(mix(['#ab6f49','#b97c54','#bf8759']),x+9,y+3,309,165)
        for(let j=0;j<166;j+=3)paint('#3e152345',x+9,y+j+3,309,1)
        for(let j=0;j<9;j++)paint('#fac480',x+3,y+j*19+6,2,2)
      }
      glow(1012,419,'#ffe7b073',478)
    }else if(ranch){
      for(let j=0;j<1800;j++)paint(mix(['#722e202e','#ffbe6247','#f592422e']),random()*w,random()*h,2+random()*138,1+random()*12)
      glow(1280,190,'#ffdf83ce',710)
      for(let i=0;i<400;i++){
        const x=random()*w,y=random()*h,r=2+random()*6
        paint('#693c367d',x,y,r*1.9,r)
        paint('#fcbc6b99',x+1,y-1,r*1.25,2)
      }
    }else if(dock){
      for(let y=0;y<h;y+=49){
        for(let x=-random()*422;x<w;x+=422){
          paint(mix(['#835438','#714534','#775035','#604537']),x,y,419,46)
          paint('#fcbd6c80',x+1,y,418,3)
          for(let i=0;i<24;i++)paint(mix(['#33192a4d','#f69b5433']),x+random()*266,y+random()*42,random()*150+2,1+random()*3)
          for(const j of [9,405])for(const k of [9,34])paint('#211e26',x+j,y+k,4,4)
        }
      }
      glow(690,215,'#fee6878c',552)
      glow(1440,319,'#4ef0bb67',485)
    }else{
      const dx=neon?215:park?124:68,dy=neon?142:park?91:44
      const tiles=neon?['#292b5a','#24274e','#28285c']:park?['#635781','#5b5276','#59527a']:['#958779','#afa397','#b3a499','#a39589']
      for(let j=0;j<h;j+=dy){
        for(let i=j%(dy*2)?-dx/2:0;i<w;i+=dx){
          c.fillStyle=mix(tiles)
          c.beginPath();c.roundRect(i,j,dx-3,dy-3,neon?1:park?4:7);c.fill()
          paint('#fff9d747',i+5,j+1,dx-13,2)
        }
      }
      if(neon){
        for(const y of [264,314,709,759]){
          for(const [x,col] of [[0,'#07ecff'],[w/2,'#ff34ae']]){
            c.shadowColor=col;c.shadowBlur=22
            paint(col,x,y,w/2,6);paint('#eaffff',x,y,w/2,3)
            c.shadowBlur=0
          }
        }
        glow(544,335,'#13d5ff89',492)
        glow(1520,379,'#fd1ccd80',565)
      }else if(park){
        glow(663,229,'#ffae898c',492)
        glow(1356,184,'#b178ffa3',565)
        for(let i=0;i<270;i++){
          c.save();c.translate(random()*w,random()*h);c.rotate(random()*PI)
          c.fillStyle=mix(['#f38cb8','#dc7acf','#f5abcb'])
          c.beginPath();c.ellipse(0,0,5,2.1,0,0,TAU);c.fill();c.restore()
        }
      }else{
        c.save();c.translate(w/2,h/2)
        for(let i=0;i<72;i++){
          c.rotate(TAU/72)
          paint(i%2?'#fbd46ab0':'#275478a8',-7,211,15,i%3?24:35)
        }
        for(const r of [202,256]){
          c.beginPath();c.arc(0,0,r,0,TAU)
          c.strokeStyle='#fff4ce9c';c.lineWidth=6;c.stroke()
        }
        c.restore();glow(1276,170,'#ffeab099',587)
      }
    }
    for(let i=0;i<18700;i++)paint(i%2?'#fff7df25':'#110e2936',random()*w,random()*h,random()*9+.6,random()*3+.6)
    const shade=c.createLinearGradient(0,160,0,854)
    shade.addColorStop(0,'#120c2800');shade.addColorStop(.6,'#130f271e');shade.addColorStop(1,'#100c29ad')
    paint(shade,0,0,w,h)
  })
  mesh(stage,new T.PlaneGeometry(21,11),new T.MeshBasicMaterial({map}),0,0,0).rotation.x=-PI/2
  if(id==='dojo'){
    for(let i=-4;i<=4;i++){
      const x=i*2.1
      box(props,0x2d1821,x,.175,-3.9,2.1,.35,.24)
      box(props,0xb46537,x,.35,-3.9,2.1,.055,.35)
    }
  }else if(ranch||dock){
    const wood=dock?0x54312b:0x6e3721
    for(let i=-4;i<=4;i++){
      const x=i*2.42
      if(dock){
        rod(props,wood,[x,-.04,-4],[x,.65,-4],.115,.107)
        for(const y of [.39,.452,.514])rod(props,0xc59b62,[x,y,-4],[x,y+.058,-4],.124)
        if(i<4)tube(props,0xbe9559,[[x,.47,-4],[x+1.21,.183,-3.99],[x+2.42,.47,-4]],.032)
      }else{
        box(props,wood,x,.42,-3.9,.152,.88,.145).rotation.z=.04*Math.sin(i*7)
        for(const y of [.3,.65])box(props,0x412329,x,y,-3.75,.048,.048,.036)
      }
    }
    if(ranch){
      for(const y of [.3,.65]){
        box(props,wood,0,y,-3.82,21,.128,.078)
        box(props,0xeb9d52,0,y+.061,-3.82,21,.018,.082)
      }
      for(let i=0;i<96;i++){
        const x=random()*21-10.5,y=random()*.22+.08
        for(let j=-3;j<=3;j++){
          const h=y*(.47+random()*.55)
          rod(props,mix([0xd58431,0xc76c2a,0xffce64]),[x+j*.018,0,-3.84],[x+j*.052+.06,h,-3.87],.023,.001,4)
        }
      }
    }
  }else if(neon){
    box(props,0x141733,0,.078,-4.1,21,.155,.29)
    for(const y of [.33,.63])rod(props,0x181831,[-10.5,y,-4.1],[10.5,y,-4.1],.027)
    for(let i=-5;i<=5;i++){
      const x=i*1.92
      box(props,0x12152d,x,.43,-4.1,.124,.83,.134)
      box(props,i%2?0xff52b0:0x36eaff,x,.492,-4.02,.044,.58,.021)
    }
  }else{
    box(props,park?0x493953:0x8e7863,0,.079,-4.6,21,.155,.29)
    box(props,park?0xe6acec:0xffdf95,0,.161,-4.6,21,.025,.32)
    if(park)for(const x of [-8,-5,-2,2,5,8]){
      box(props,0x241638,x,.31,-4.56,.21,.61,.21)
      box(props,0xffdd91,x,.63,-4.56,.171,.25,.171)
      box(props,0x261434,x,.788,-4.56,.296,.068,.296)
    }
  }
  bake(props,false)
  return stage
}
