const test=require('node:test')
const assert=require('node:assert/strict')
const {Fighters,Briga,THREE}=require('./rig.cjs')

function start(model,m,face=1){
  const f=new Briga.Fight(model.id,(model.id+1)%Briga.roster.length,'training')
  const p=f.players[0]
  p.meter=2*Briga.BAR
  p.face=face
  assert.ok(f.start(0,m))
  return (t,gap=1.6)=>{
    p.action.t=t
    Fighters.pose(model,p,1.5+t,{gap})
  }
}

function checkSupport(model,side=1){
  const foot=model.limbs.find(l=>l.s===side).shoe.position
  assert.ok(Math.abs(foot.x-model.hips.position.x)<.12,'quadril sobre o apoio')
  assert.ok(Math.abs(foot.y-.138)<.002,'pé de apoio no chão')
  assert.ok(Math.abs(model.body.rotation.z)<.43,'inclinação do tronco')
  return foot
}

const heights={kick:1.845,lowKick:.49,duckKick:.246}
for(const {id,name} of Briga.roster){
  test(name+' mantém o apoio nos chutes alto, baixo e agachado para os dois lados',()=>{
    const model=Fighters.build(new THREE.Scene(),id)
    const foot=model.limbs.find(l=>l.s===-1).shoe.position
    for(const m of Briga.basics.filter(m=>m.kind in heights)){
      for(const face of [-1,1]){
        const pose=start(model,m,face)
        pose(m.start)
        assert.equal(Math.sign(model.root.scale.x),face)
        const planted=checkSupport(model).clone()
        // Measure reach against the target. The hip itself travels forward.
        const remaining=1.6-foot.x*model.info.size
        assert.ok(remaining>.1&&remaining<.38,'o peito do pé chega ao adversário')
        assert.ok(Math.abs(foot.y-heights[m.kind])<.015,m.name)
        for(const dt of [.04,.075]){
          pose(m.start+dt)
          assert.ok(checkSupport(model).distanceTo(planted)<.005,'apoio firme durante o contato')
        }
      }
    }
  })
}

test('A perna flexiona de perto e mantém o comprimento da coxa e da canela durante o chute',()=>{
  const model=Fighters.build(new THREE.Scene(),0)
  const {thigh,leg,shoe}=model.limbs.find(l=>l.s===-1)
  for(const m of Briga.basics.filter(m=>m.kind in heights)){
    const pose=start(model,m)
    pose(m.start,1.17)
    const near=shoe.position.x
    pose(m.start,1.9)
    assert.ok(shoe.position.x>near+.25)
    for(let t=0;t<m.duration;t+=Briga.STEP){
      pose(t,1.9)
      assert.ok(thigh.position.distanceTo(leg.position)<.56)
      assert.ok(leg.position.distanceTo(shoe.position)<.54)
    }
  }
})

test('Dendê conserva a base nas rotações em pé e na rasteira',()=>{
  const model=Fighters.build(new THREE.Scene(),2)
  for(const m of Briga.roster[2].moves.filter(m=>m.kind!=='cyclone')){
    const pose=start(model,m)
    pose(m.start)
    checkSupport(model)
  }
})

test('Naja apoia o pé oposto em cada chute, inclusive na troca de lado do Bandal',()=>{
  const model=Fighters.build(new THREE.Scene(),4)
  for(const m of Briga.roster[4].moves){
    const pose=start(model,m)
    const hits={doubleKick:2,spiral:10,bandal:6,wave:1}[m.kind]
    for(let i=0;i<hits;i++){
      pose(m.kind==='wave'?m.start:m.duration*(i+.5)/hits)
      checkSupport(model,m.kind==='bandal'&&i%2?-1:1)
    }
  }
})

test('o pé de apoio fica onde estava na guarda e o tronco avança sobre ele',()=>{
  for(const {id} of Briga.roster){
    const model=Fighters.build(new THREE.Scene(),id)
    for(const m of Briga.basics.filter(m=>m.kind in heights)){
      for(const face of [-1,1]){
        const f=new Briga.Fight(id,(id+1)%6,'training')
        const [p]=f.players
        p.face=face
        p.low=!!m.crouch
        const time=1.5
        Fighters.pose(model,p,time)
        const support=model.limbs.find(l=>l.s===1).shoe
        const first=support.position.clone()
        const chest=()=>new THREE.Vector3(0,.65,0).applyMatrix4(model.body.matrix).x
        const start=chest()
        f.start(0,m)
        for(let t=0;t<m.duration;t+=Briga.STEP){
          p.action.t=t
          Fighters.pose(model,p,time+t,{gap:1.6})
          if(id!==2||t<m.duration-.085){
            assert.ok(support.position.distanceTo(first)<.001,'pé fixo desde a preparação')
          }
          if(t>=m.start&&t<m.start+Briga.STEP){
            assert.ok(chest()>start+.18,'tronco acompanha o quadril')
          }
        }
      }
    }
  }
})

test('Dendê aproveita o pé já plantado em cada metade da ginga',()=>{
  const model=Fighters.build(new THREE.Scene(),2)
  for(const [time,side] of [[.46,-1],[1.38,1]]){
    const f=new Briga.Fight(2,1,'training')
    const p=f.players[0],kick=Briga.basics[1]
    Fighters.pose(model,p,time)
    const first=model.limbs.find(l=>l.s===side).shoe.position.clone()
    f.start(0,kick)
    p.action.t=kick.start
    Fighters.pose(model,p,time+kick.start,{gap:1.6})
    assert.ok(checkSupport(model,side).distanceTo(first)<.001)
    assert.ok(model.limbs.find(l=>l.s!==side).shoe.position.y>1.7)
  }
})

test('Naja troca o apoio do Bandal sem puxar o pé para trás na hora de bater',()=>{
  const model=Fighters.build(new THREE.Scene(),4)
  for(const m of Briga.roster[4].moves){
    const f=new Briga.Fight(4,1,'training')
    const p=f.players[0]
    p.meter=8
    Fighters.pose(model,p,0)
    const pivot=model.limbs.find(l=>l.s===1).shoe.position.x
    assert.ok(f.start(0,m))
    for(let t=0;t<m.duration;t+=Briga.STEP){
      p.action.t=t
      Fighters.pose(model,p,t,{gap:1.6})
      const beat=Briga.kickBeat(m,t)
      if(beat&&(beat.u<.47||beat.u>.68))continue
      const s=m.kind==='bandal'&&beat.index%2?-1:1
      const foot=model.limbs.find(l=>l.s===s).shoe.position
      assert.ok(Math.abs(foot.x-pivot)<.001,m.name)
    }
  }
})

test('na descida, a luva e a bota acompanham a altura do adversário',()=>{
  const model=Fighters.build(new THREE.Scene(),0)
  const {shoe,glove}=model.limbs.find(l=>l.s===-1)
  for(const key of ['Q','W']){
    const f=new Briga.Fight(0,1,'training')
    const [p]=f.players
    f.command('U')
    for(let i=0;i<43;i++)f.step(Briga.STEP)
    f.command(key)
    for(let i=0;i<24;i++)f.step(Briga.STEP)
    assert.ok(p.y>0&&p.vy<0)
    Fighters.pose(model,p,f.t,{gap:1.6,targetY:0})
    const point=key==='Q'?glove:shoe
    const height=p.y+point.position.y*model.info.size
    assert.ok(Math.abs(height-1.94)<.24,'contato na altura da cabeça')
  }
})
