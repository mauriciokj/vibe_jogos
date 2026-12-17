// Small jet-powered boxers. Reuse the same articulated meshes on both sides.
function createReinforcements(scene){
  const {T,group,rod,box,ball,bake}=Art
  const steel=0xb7c7da,white=0xf2f4f1,dark=0x182038,ink=0x101326
  const base=new T.Group()
  const torso=group(base)
  box(torso,dark,0,-.014,0,.255,.253,.276)
  box(torso,steel,.061,.046,0,.195,.153,.336)
  box(torso,ink,.154,.045,0,.046,.066,.22)
  box(torso,dark,-.164,.051,0,.125,.227,.19)
  rod(torso,steel,[0,-.136,0],[0,-.213,0],.136,.104)
  rod(torso,dark,[0,-.209,0],[0,-.254,0],.085,.118)
  // Recessed visor and two cheek plates.
  ball(torso,white,.033,.239,0,.183,.155,.192)
  box(torso,dark,.146,.238,0,.131,.144,.344)
  box(torso,ink,.196,.239,0,.055,.105,.336)
  box(torso,steel,.116,.156,0,.142,.061,.19)
  for(const sign of [-1,1]){
    rod(torso,dark,[.028,.229,.157*sign],[.028,.229,.204*sign],.076,.074)
    rod(torso,steel,[.028,.229,.202*sign],[.028,.229,.223*sign],.052,.044)
    rod(torso,dark,[0,-.148,.078*sign],[-.072,-.259,.122*sign],.057,.061)
    rod(torso,steel,[-.066,-.25,.122*sign],[-.122,-.374,.15*sign],.071,.084)
    box(torso,dark,-.086,-.373,.15*sign,.177,.079,.135)
    ball(torso,white,0,.053,.186*sign,.119,.118,.097)
  }
  bake(torso)
  const arm=group(base)
  rod(arm,ink,[0,0,0],[.25,0,0],.074,.056)
  rod(arm,steel,[.146,0,0],[.31,0,0],.092,.119)
  rod(arm,dark,[.283,0,0],[.32,0,0],.124,.119)
  box(arm,white,.405,0,0,.192,.191,.194)
  box(arm,steel,.398,-.053,.084,.118,.1,.08)
  bake(arm)
  const pool=[]
  function build(){
    const root=group(scene),hull=torso.clone()
    const neon=new T.MeshBasicMaterial()
    root.add(hull)
    box(hull,neon,.225,.243,0,.018,.036,.297)
    box(hull,neon,.176,.05,0,.021,.025,.176)
    const jet=rod(hull,neon,[0,-.245,0],[0,-.468,0],.088,.008)
    const fists=[-1,1].map(sign=>{
      const fist=arm.clone()
      root.add(fist)
      box(fist,neon,.269,0,0,.038,.171,.193)
      return fist
    })
    return {root,neon,jet,fists}
  }
  let used=0
  function reset(){
    for(let i=0;i<used;i++)pool[i].root.visible=false
    used=0
  }
  function draw(robots,color,t){
    for(const [i,bot] of robots.entries()){
      const {root,neon,jet,fists}=pool[used]??=build()
      used++
      const {alpha,face,punch}=bot,wave=Math.sin(t*19+i*4)
      root.visible=alpha>.001
      root.position.set(bot.x,bot.y,bot.z)
      root.rotation.set(0,-.48*face,.14*wave-.14*punch)
      root.scale.set(alpha*face,alpha,alpha)
      neon.color.set(color)
      jet.scale.y=1+.27*wave
      for(const [j,fist] of fists.entries()){
        const drive=j===i%2?punch:0
        fist.position.set(.015+.128*drive,.015-.068*(1-drive),(j?1:-1)*.209)
        fist.rotation.z=.76*(1-drive)+.12*wave+j*.06
        fist.scale.x=.66+.41*drive
      }
    }
  }
  return {reset,draw}
}
