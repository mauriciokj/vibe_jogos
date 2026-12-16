// One practice session. Progress belongs to this player and never changes win totals.
class Training {
  constructor(fight){
    this.fight=fight
    this.list=[...Briga.basics,...Briga.roster[fight.players[0].id].moves]
    this.done=new Set()
    this.index=0
    this.targets=['Parado','Defesa alta','Defesa baixa','Agachado']
    this.total=0
    this.result('Treino livre','Acerte o golpe indicado')
    this.render()
  }
  render(){
    const m=this.list[this.index]
    $('lesson').textContent='Treino · '+this.done.size+' / '+this.list.length
    $('goal').textContent=(this.done.has(m)?'✓ ':'')+m.name
    $('recipe').innerHTML=keys(m.command)
    $('behavior').textContent='Alvo · '+this.targets[this.fight.target]
    $('exercise').title='Escolher golpe · '+m.name
  }
  select(i){
    this.index=(i+this.list.length)%this.list.length
    const m=this.list[this.index]
    this.fight.seq=''
    this.render()
    const hints={doubleKick:'Acerte os dois giros',spiral:'Avance girando por 5 s',bandal:'Emende seis chutes',arrow:'Alcance o alvo à distância',grapple:'Chegue perto para agarrar',spirits:'5 acertos mesmo com guarda',quake:'Derrube de longe',lightning:'Raio onde o alvo estava',bola:'Derrube o alvo',lasso:'Prenda o alvo por 5 s',bull:'Chame o boi · 2 barras',molotov:'Crie fogo no chão'}
    const hint=(m.kind==='wave'&&this.fight.players[0].id===4?'Chute alto e névoa baixa':hints[m.kind])||(m.crouch?'Segure ↓ e ataque':m.cost?'Custa '+m.cost+(m.cost===1?' barra':' barras'):m.index>=0?'Digite a sequência em ordem':'Acerte o alvo de perto')
    this.result('Pratique este golpe',hint)
  }
  result(label,message,type=''){
    $('lastMove').textContent=label
    $('feedback').textContent=message
    $('report').dataset.type=type
  }
  event(e){
    if(e.type==='empty'){
      this.result('Sem carga','Encha as barras para praticar','miss')
      return
    }
    if(e.i!==0)return
    if(e.type==='attack'){
      this.total=0
      this.result(e.m.name,'Em execução')
    }
    if(e.type==='hit'){
      if(e.blocked){
        this.result(e.m.name,'Defendido · '+e.harm+' de dano','miss')
        return
      }
      this.total+=e.harm
      this.done.add(e.m)
      if(this.list[this.index]===e.m&&this.done.size<this.list.length){
        do{this.index=(this.index+1)%this.list.length}while(this.done.has(this.list[this.index]))
      }
      this.render()
      this.result(e.m.name,(this.done.size===this.list.length?'Treino completo':'Acertou')+' · '+this.total+' de dano','ok')
    }
    if(e.type==='miss'){
      this.result(e.m.name,e.reason,'miss')
    }
  }
  tool(id){
    const f=this.fight
    if(id==='target'){
      f.target=(f.target+1)%this.targets.length
      this.render()
      this.result('Postura do alvo',this.targets[f.target])
    }
    if(id==='charge'){
      f.players[0].meter=2*Briga.BAR
      this.result('Carga máxima','2 barras disponíveis','ok')
    }
    if(id==='resetPos'){
      f.resetTraining()
      Arena.effects.reset()
      this.result('Posição inicial','Vida restaurada')
    }
    if(id==='previous'||id==='nextMove')this.select(this.index+(id==='previous'?-1:1))
  }
  snapshot(){
    return {target:this.targets[this.fight.target],drill:this.list[this.index].name,
      command:this.list[this.index].command,done:this.done.size,total:this.list.length,
      last:$('lastMove').textContent,feedback:$('feedback').textContent}
  }
}
