// Spirits follow the opponent in 3D. Build the flock once and animate the wings
// independently so the figures turn and bank as they pass behind the fighter.
function createForest(scene){
  const {T,TAU,group,ball,rod,bake}=Art
  const {clamp}=Briga
  const root=group(scene)
  const light=new T.MeshBasicMaterial({vertexColors:true})
  const navy=0x152242,cream=0xffffe3,gold=0xffd333
  function piece(parent,make){
    const o=group(parent)
    make(o)
    bake(o,false).material=light
    return o
  }
  function macaw(blue){
    const main=blue?0x00ebff:0x7aff52,shade=blue?0x1566fa:0x00ab7d
    const bird=piece(root,o=>{
      for(let j=-1;j<=1;j++)rod(o,shade,[-.09,0,0],[-.62+.1*Math.abs(j),-.12,.11*j],.071,.01,6)
      ball(o,shade,0,0,0,.218,.13,.119)
      ball(o,gold,.045,-.037,0,.16,.103,.118)
      ball(o,main,.136,.078,0,.132,.124,.122)
      ball(o,cream,.189,.065,0,.082,.085,.126)
      for(const s of [-1,1])ball(o,navy,.203,.089,.111*s,.033,.033,.021)
      rod(o,0xff842b,[.223,.049,0],[.364,.004,0],.086,.012,8)
      ball(o,navy,.293,-.001,0,.044,.04,.064)
    })
    const wings=[-1,1].map(s=>piece(bird,o=>{
      for(let j=0;j<5;j++){
        const x=.1-.069*j
        rod(o,j%2?shade:main,[x*.6,0,0],[x-.136,.032,s*(.51-j*.027)],.092,.012,6)
      }
      ball(o,main,-.022,.014,s*.11,.159,.075,.187)
      ball(o,cream,.047,.051,s*.19,.073,.048,.145)
    }))
    return {body:bird,wings}
  }
  function bee(){
    const body=piece(root,o=>{
      ball(o,navy,0,0,0,.146,.094,.093)
      for(let j=-1;j<=1;j++)ball(o,gold,-.016+j*.073,0,0,.028,j?.089:.101,j?.088:.1)
      ball(o,0xff9a12,.111,.009,0,.079,.081,.08)
      for(const s of [-1,1])ball(o,navy,.143,.03,.058*s,.021,.031,.018)
    })
    const wings=[-1,1].map(s=>piece(body,o=>{
      ball(o,0xaaffff,-.037,.063,s*.068,.063,.09,.098)
      ball(o,cream,-.021,.081,s*.076,.05,.061,.073)
    }))
    return {body,wings}
  }
  const flock=[macaw(true),macaw(false),...Array.from({length:5},bee)]
  function animate(shot){
    root.visible=!!shot
    if(!shot)return
    const {age:t,x,y}=shot
    const enter=clamp(t/.24,0,1),exit=clamp((t-1.12)/.24,0,1)
    const glow=Math.sin(enter*Math.PI/2)*(1-exit*exit)
    for(const [j,{body,wings}] of flock.entries()){
      const bird=j<2
      const angle=bird?t*5.7+j*Math.PI-.67:-t*9.8+(j-2)*TAU/5
      const radius=(bird?1.06:.81)*(.62+.38*enter+.46*exit)
      const height=bird?.66+.23*Math.sin(angle+.4):-.19+.56*Math.sin(angle*2+j*.37)
      body.position.set(x+radius*Math.sin(angle),y+height+.48*exit+.32*(1-enter),.84*Math.cos(angle))
      body.rotation.order='YXZ'
      body.rotation.y=bird?angle:angle+Math.PI
      body.rotation.x=.24*Math.sin(angle)
      body.rotation.z=.17*Math.cos(angle*2)
      body.scale.setScalar(glow)
      const flap=Math.sin(t*(bird?31:73)+j*3.7)
      wings[0].rotation.x=.35+flap*.83
      wings[1].rotation.x=-wings[0].rotation.x
    }
  }
  return {root,animate}
}
