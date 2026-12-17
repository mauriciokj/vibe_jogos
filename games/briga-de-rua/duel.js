// Home stages follow fighter IDs. The gym is also available outside training.
const Venues=(()=>{
  const homes=[
    {id:'pampa',name:'Pampa Gaúcho'},
    {id:'cais',name:'Cais Neon'},
    {id:'pelourinho',name:'Pelourinho'},
    {id:'laje',name:'Laje do Sol'},
    {id:'jardim',name:'Jardim Botânico'},
    {id:'igarape',name:'Igarapé'}
  ]
  const gym={id:'gym',name:'Academia'}
  const all=[...homes,gym]
  function resolve(mode,player,enemy,choice){
    if(mode==='tower')return homes[enemy]
    return all.find(v=>v.id===choice)??(mode==='training'?gym:homes[player])
  }
  return {homes,gym,all,resolve}
})()

// Fight simulates one round. Only a decided duel affects the tower and local wins.
class Duel {
  constructor(mode,player,enemy,choice){
    this.venue=Venues.resolve(mode,player,enemy,choice)
    this.score=[0,0]
    this.round=1
    this.winner=null
    this.hits=0
  }
  startRound(){
    this.round=1+this.score[0]+this.score[1]
  }
  finish(winner,hits){
    if(this.winner!==null)return
    this.hits+=hits
    if(winner===-1)return // Replay a drawn round, including a drawn decider.
    if(++this.score[winner]===2)this.winner=winner
  }
}
if(typeof module!=='undefined')module.exports={Venues,Duel}
