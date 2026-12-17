const test=require('node:test')
const assert=require('node:assert/strict')
const {Fighters,Briga,THREE}=require('./rig.cjs')

const world=bone=>bone.getWorldPosition(new THREE.Vector3())

test('agarrão dos seis · deitar, impulsionar pela cintura e projetar sobre a cabeça',()=>{
  const scene=new THREE.Scene()
  const models=Briga.roster.map(({id})=>Fighters.build(scene,id))
  for(const {id,name} of Briga.roster){
    const rival=(id+1)%models.length
    const fight=new Briga.Fight(id,rival,'training')
    const a=models[id],b=models[rival]
    const foot=a.limbs.find(l=>l.s===1).shoe
    let frame=0
    function poseAt(time){
      for(;frame<Math.round(time/Briga.STEP);frame++)fight.step(Briga.STEP)
      Fighters.pose(a,fight.players[0],fight.t)
      Fighters.pose(b,fight.players[1],fight.t)
    }
    fight.command('A',false,-1)
    poseAt(.69)
    assert.ok(world(a.face).y<.8,name+' deita de costas')
    assert.ok(world(foot).y>1.3&&world(foot).distanceTo(world(b.hips))<.32,name+' apoia o pé na cintura')
    poseAt(.91)
    assert.ok(world(b.hips).y>2.2&&world(b.hips).y>world(b.face).y,name+' vira o rival no ar')
    assert.ok(world(b.face).y>world(a.face).y+.5,name+' dá espaço para a passagem')
    poseAt(1.6) // Depois do quique dos ombros e antes de levantar.
    assert.ok(fight.players[1].fall?.ground&&world(b.face).y<.55&&world(b.hips).y<.3,name+' derruba o rival')
    assert.ok(world(b.hips).x<world(a.hips).x&&world(a.face).y>2,name+' volta de pé do outro lado')
  }
})
