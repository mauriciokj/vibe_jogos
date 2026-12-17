const test=require('node:test')
const assert=require('node:assert/strict')
const {Fighters,Briga,THREE}=require('./rig.cjs')
const dende=()=>Fighters.build(new THREE.Scene(),2)

test('Dendê alterna o pé de apoio e a guarda sem sair do lugar',()=>{
  const model=dende()
  const [p]=new Briga.Fight(2,1,'training').players
  const supports=new Set()
  for(let i=0;i<180;i++){
    Fighters.pose(model,p,i/60)
    assert.equal(model.root.position.x,-.8)
    assert.ok(model.limbs.some(({shoe})=>shoe.position.y<.14),'um pé no chão')
    for(const {s,shoe,glove,upper} of model.limbs){
      if(shoe.position.x<-.55){
        supports.add(-s)
        assert.ok(glove.position.y>upper.position.y,'o braço do lado que recua protege o rosto')
      }
    }
  }
  assert.equal(supports.size,2)
})

test('Dendê mantém mãos e cotovelos à frente na ginga, nos passos e na inversão de direção',()=>{
  const model=dende()
  const [p]=new Briga.Fight(2,1,'training').players
  let frame=0
  for(const face of [1,-1]){
    p.face=face
    for(const walk of [0,1,-1,0]){
      p.walk=walk
      for(let i=0;i<120;i++){
        Fighters.pose(model,p,frame++/60)
        const chest=model.body.matrix.clone().invert()
        for(const {upper,arm,glove} of model.limbs){
          assert.ok(arm.position.x>upper.position.x,'cotovelo à frente do ombro')
          assert.ok(glove.position.clone().applyMatrix4(chest).z>.25,'mão à frente do peito')
        }
      }
    }
  }
})
