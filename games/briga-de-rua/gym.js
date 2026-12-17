// The practice ring shares the skyline and lighting with the rooftop.
function practiceRing(floor){
  const {T,group,texture,mesh,box,ball,rod,bake,PI,TAU}=Art
  const gym=group(floor)
  const solid=group(gym)
  const paint=(color)=>new T.MeshBasicMaterial({color})
  const ink=0x19152c,steel=0x363450,gold=0xffbc36
  const strip=paint(0x98f9fe),amber=paint(gold)
  const grid=texture(2048,1024,(c,w,h)=>{
    const light=c.createRadialGradient(w/2,h/2,90,w/2,h/2,819)
    light.addColorStop(0,'#52638b');light.addColorStop(.65,'#2c365b');light.addColorStop(1,'#151729')
    c.fillStyle=light;c.fillRect(0,0,w,h)
    c.translate(w/2,h/2)
    for(let j=-5;j<6;j++)for(let i=-11;i<12;i++){
      c.strokeStyle='#09163390';c.lineWidth=2
      c.strokeRect(100*i,100*j,100,100)
      c.fillStyle='#c0d8ff2a';c.fillRect(100*i,100*j+2,100,1)
    }
    c.lineWidth=5
    c.strokeStyle='#9bb9d67a'
    c.strokeRect(-517,-189,1034,378)
    c.lineWidth=8;c.strokeStyle='#f1c651'
    c.beginPath();c.arc(0,0,193,0,TAU);c.stroke()
    c.strokeStyle='#ffe9c073';c.lineWidth=2
    c.beginPath();c.arc(0,0,177,0,TAU);c.stroke()
    for(const side of [-1,1]){
      c.fillStyle=side===1?'#ff7854':'#ffcd42'
      c.fillRect(side*61,-41,5,82)
      for(let n=0;n<4;n++){
        c.fillRect(side*507,-185+n*98,14,76)
      }
    }
    c.fillStyle='#cee5fb7a'
    for(let x=-490;x<=490;x+=10){
      const length=x%50===0?15:6
      c.fillRect(x,-132,2,length)
      c.fillRect(x,132,2,-length)
    }
  })
  mesh(gym,new T.PlaneGeometry(21,11),new T.MeshBasicMaterial({map:grid}),0,.003,0).rotation.x=-PI/2
  const glass=new T.MeshBasicMaterial({transparent:true,color:0x19153d,opacity:.57,depthWrite:false})
  mesh(gym,new T.PlaneGeometry(42,24),glass,0,6,-4.51)
  // Metal window frames, boxing ropes, hanging bags and the lower wall pads.
  for(let i=-8;i<=8;i++){
    const x=i*1.62
    box(solid,ink,x,2.73,-4.08,.067,6,.1)
    box(solid,steel,x,2.73,-4.01,.013,6,.024)
    box(solid,i%2?0x252441:0x20203a,x,.424,-3.8,1.6,.87,.25)
    box(solid,0x393251,x,.83,-3.64,1.6,.029,.068)
    if(i%2===0){
      box(solid,ink,x,3.65,-3.8,2.64,.119,.32)
      box(gym,strip,x,3.578,-3.66,2.46,.038,.11)
    }
  }
  for(const y of [1.06,2.76,3.79,4.41])box(solid,ink,0,y,-4.1,28,.051,.09)
  box(solid,ink,0,5.7,-4.28,28,3,.18)
  box(gym,amber,0,.105,-3.6,24,.033,.11)
  for(let j=-4;j<=4;j++){
    const x=j*2.94
    box(solid,ink,x,1.23,-3.46,.128,2.46,.12)
    if(!j)continue
    const bag=group(solid,x,0,-3.08)
    for(const s of [-1,1])rod(bag,steel,[s*.265,2.42,0],[0,2.86,0],.022)
    rod(bag,ink,[0,2.78,0],[0,4.66,0],.043)
    const layer=(y,h,r,c)=>rod(bag,c,[0,y,0],[0,y+h,0],r,r,24)
    layer(.56,1.88,.36,j%2?0x8e2939:0x254773)
    for(const y of [.53,2.22])layer(y,.24,.37,ink)
    for(const y of [.83,2.1])layer(y,.041,.363,gold)
    for(let k=0;k<3;k++)box(bag,0xffc376,0,1.5+.113*k,.359,.276,.046,.024).rotation.z=.34
    ball(bag,ink,0,.55,0,.364,.11,.36)
  }
  for(const y of [.41,.76,1.11])rod(solid,y===1.11?0xc74443:0x333252,[-10,y,-2.17],[10,y,-2.17],.026)
  for(const side of [-1,1]){
    for(const x of [2.43,5.67,8.91]){
      box(solid,ink,x*side,2.13,-3.82,.164,3.99,.18)
      box(gym,strip,x*side,2.11,-3.7,.04,2.06,.015)
    }
    for(const x of [4.97,8.48]){
      box(solid,ink,x*side,.79,-2.12,.238,1.55,.29)
      box(solid,side<0?gold:0xbb3039,x*side,.86,-1.95,.24,1.23,.151)
    }
  }
  bake(solid,false)
  return gym
}
