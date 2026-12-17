const test=require('node:test')
const assert=require('node:assert/strict')
const {Reader,layouts,combatKeys}=require('../gamepad.js')
const {Fight,roster,STEP,HP}=require('../combat.js')

function device(down=[],axes=[0,0,0,0],id='Xbox Wireless Controller'){
  const buttons=Array.from({length:17},(_,i)=>({pressed:down.includes(i),value:Number(down.includes(i))}))
  return {id,buttons,axes,connected:true,index:0,mapping:'standard'}
}

test('Botões físicos, dicas e conexão em um índice livre',()=>{
  for(const [id,format,names] of [
    ['Xbox Wireless Controller','xbox','A B X Y'],
    ['DualSense Wireless Controller (054c)','ps','× ○ □ △'],
    ['Nintendo Switch Pro Controller','switch','B A Y X']
  ]){
    const reader=new Reader()
    const pad=device([0,1,2,3],[],id)
    pad.index=1
    const first=reader.sample([null,pad])
    assert.equal(first.layout,format)
    assert.equal(first.pressed.map(k=>layouts[format][k]).join(' '),names)
    assert.deepEqual(reader.sample([null,pad]).pressed,[])
    const end=reader.sample([null,null])
    assert.equal(end.lost,true)
    assert.equal(end.held.size,0)
    assert.equal(reader.sample([pad]).lost,false)
  }
})

test('O analógico filtra ruído perto do centro e reconhece diagonais em ordem',()=>{
  const r=new Reader()
  const stick=(x,y,buttons=[])=>r.sample([device(buttons,[x,y])])
  assert.equal(stick(.17,-.19).held.size,0)
  assert.deepEqual(stick(.1,.78).pressed,['D'])
  assert.deepEqual(stick(.71,.65).pressed,['R'])
  assert.deepEqual(stick(.43,.43).pressed,[])
  assert.deepEqual(stick(.9,0).released,['D'])
  assert.deepEqual(stick(.2,0).released,['R'])
  assert.deepEqual(combatKeys(stick(-.68,-.74,[3]).held),['L','U','W'])
  assert.deepEqual(combatKeys(stick(.6,-.75,[13,14,2]).held),['D','L','Q'])
  assert.deepEqual(combatKeys(stick(0,0,[12,13,14,15]).held),[])
})

test('LB, RB, LT e RT defendem e a boleadeira só é bloqueada com a guarda baixa',()=>{
  for(const button of [4,5,6,7]){
    for(const low of [false,true]){
      const fight=new Fight(1,0,'training')
      const r=new Reader()
      const pad=device(low?[13,button]:[button])
      const keys=combatKeys(r.sample([pad]).held)
      assert.equal(keys[0],'G')
      fight.step(STEP,{guard:keys.includes('G'),down:keys.includes('D')})
      const actor=fight.players[0]
      assert.equal(actor.guard,true)
      assert.equal(actor.low,low)
      fight.hit(1,roster[0].moves[0],-1)
      const event=fight.events.find(e=>e.type==='hit')
      assert.equal(event.blocked,low)
      assert.ok(actor.hp<=HP)
      assert.equal(!!actor.fall,!low)
    }
  }
})

test('A defesa usa só uma tecla lógica e continua até soltar o último botão',()=>{
  const reader=new Reader()
  for(const down of [[4],[4,6],[6,7],[7],[7,5],[5]]){
    assert.deepEqual(combatKeys(reader.sample([device(down)]).held),['G'])
  }
  assert.deepEqual(combatKeys(reader.sample([device()]).held),[])
  const trigger=device()
  trigger.buttons[7].value=.8
  assert.deepEqual(combatKeys(reader.sample([trigger]).held),['G'])
})
