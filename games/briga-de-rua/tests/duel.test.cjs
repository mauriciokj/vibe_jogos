const test=require('node:test')
const assert=require('node:assert/strict')
const {roster,tower}=require('../combat.js')
const {Venues,Duel}=require('../duel.js')

test('cada lutador tem uma arena própria e o treino começa na Academia',()=>{
  assert.equal(Venues.homes.length,roster.length)
  assert.equal(new Set(Venues.all.map(v=>v.id)).size,roster.length+1)
  for(const {id} of roster){
    assert.equal(Venues.resolve('quick',id,null,null),Venues.homes[id])
    assert.equal(Venues.resolve('training',id,null,null),Venues.gym)
  }
})

test('luta rápida e treino permitem todas as arenas e ignoram uma preferência antiga inválida',()=>{
  for(const mode of ['quick','training']){
    for(const v of Venues.all)assert.equal(Venues.resolve(mode,1,2,v.id),v)
    assert.equal(Venues.resolve(mode,1,2,'inválida'),Venues.resolve(mode,1,2,null))
  }
})

test('a torre segue o adversário mesmo quando o histórico muda a ordem dos duelos',()=>{
  const wins=[8,5,29,7,0,15]
  for(const {id} of roster){
    const ladder=tower(id,wins)
    assert.deepEqual(ladder.map(enemy=>new Duel('tower',id,enemy,'gym').venue.id),
      ladder.map(enemy=>['pampa','cais','pelourinho','laje','jardim','igarape'][enemy]))
  }
})

for(const winner of [0,1]){
  for(const rounds of [[winner,winner],[1-winner,winner,winner],[winner,1-winner,winner]]){
    test('melhor de três — ordem dos vencedores '+rounds.join(', '),()=>{
      const duel=new Duel('tower',0,1)
      for(const [i,result] of rounds.entries()){
        duel.startRound()
        assert.equal(duel.round,i+1)
        assert.equal(duel.winner,null)
        duel.finish(result,7)
      }
      assert.equal(duel.winner,winner)
      assert.equal(duel.score[winner],2)
      assert.equal(duel.score[1-winner],rounds.length-2)
      assert.equal(duel.hits,7*rounds.length)
      duel.finish(1-winner,7)
      assert.equal(duel.winner,winner)
      assert.equal(duel.hits,7*rounds.length)
      const retry=new Duel('tower',0,1)
      assert.equal(retry.venue,duel.venue)
      assert.deepEqual(retry.score,[0,0])
    })
  }
}

test('empate repete o round sem mudar o placar, mesmo no desempate',()=>{
  const duel=new Duel('quick',4,0,'cais')
  for(const w of [0,1,1]){
    duel.startRound()
    const round=duel.round
    const score=duel.score.slice()
    duel.finish(-1,4)
    duel.startRound()
    assert.equal(duel.winner,null)
    assert.equal(duel.round,round)
    assert.deepEqual(duel.score,score)
    duel.finish(w,1)
  }
  assert.equal(duel.hits,15)
  assert.equal(duel.winner,1)
  assert.deepEqual(duel.score,[1,2])
})
