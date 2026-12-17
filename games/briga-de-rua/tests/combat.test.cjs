const test=require('node:test')
const assert=require('node:assert/strict')
const {Fight,roster,HP,BAR,STEP,tower,combos,basics}=require('../combat.js')
function run(f,time,input){
  for(let j=0;j<Math.round(time/STEP);j++)f.step(STEP,input)
}
function setup(id=0,dist=1.26,mode='training'){
  const f=new Fight(id,(id+1)%6,mode)
  run(f,1.2)
  f.players[0].x=-dist/2
  f.players[1].x=dist/2
  return f
}
function enter(f,seq){for(const k of seq)f.command(k)}

for(const person of roster){
  test(person.name+' · quatro sequências, custo e dano total',()=>{
    assert.deepEqual(person.moves.map(m=>m.cost),[0,0,1,2])
    assert.ok(person.moves.slice(0,3).every(m=>m.damage<person.moves[3].damage))
    for(const [i,m] of person.moves.entries()){
      const f=setup(person.id)
      const [p,r]=f.players
      p.meter=m.cost*BAR
      enter(f,combos[i])
      assert.equal(p.action.m,m)
      assert.equal(p.meter,0)
      run(f,Math.max(2,m.duration+.65))
      assert.equal(HP-r.hp,m.damage,m.name)
      const count=({barrage:5,spirits:5,doubleKick:2,spiral:10,bandal:6})[m.kind]||1
      assert.equal(p.meter,m.cost?0:count,m.name)
      assert.equal(p.landed,count,m.name)
      assert.equal(p.action,null)
    }
  })
}

test('4 e 8 acertos limpos desbloqueiam as barras, limite de duas',()=>{
  const f=setup(3,3)
  const [p]=f.players
  for(let i=1;i<=9;i++){
    enter(f,'DRQ');run(f,1.1)
    assert.equal(p.meter,Math.min(i,8))
    assert.equal(Math.floor(p.meter/BAR),Math.min(Math.floor(i/4),2))
    if(i<8){
      enter(f,'DDW')
      assert.equal(p.action,null)
      assert.equal(f.events.at(-1).need,8-i)
    }
  }
  enter(f,'DDW')
  assert.equal(p.action.m.kind,'rocket')
  assert.equal(p.meter,0)
  run(f,1.6)
  assert.equal(f.players[1].hp,0)
  assert.ok(f.players[1].fall.ground)
  run(f,1.05)
  assert.equal(f.players[1].fall,null)
  assert.equal(p.meter,0)
  assert.equal(f.players[1].hp,HP)
  assert.equal(f.state,'fight')
  assert.equal(f.clock,60)
})
test('erros de distância, defesa e esquiva não dão barra',()=>{
  const f=setup(0,4)
  const [p,b]=f.players
  enter(f,'W');run(f,1)
  assert.equal(p.meter,0)
  b.x=p.x+1.14
  f.bot=()=>({guard:true})
  enter(f,'W');run(f,1)
  assert.ok(f.events.some(e=>e.blocked))
  assert.equal(p.meter,0)
  f.bot=()=>({down:true})
  enter(f,'Q');run(f,1)
  assert.equal(p.landed,0)
  assert.equal(p.meter,0)
})
test('defesa alta falha contra rasteira, baixa funciona',()=>{
  for(const down of [true,false]){
    const f=setup(2)
    f.bot=()=>({guard:true,down})
    enter(f,'DLW');run(f,1)
    assert.equal(f.players[0].meter,down?0:1)
  }
})
test('janela de sequência, fila de golpe e salto',()=>{
  const f=setup()
  enter(f,'D');run(f,1)
  enter(f,'RQ')
  assert.equal(f.players[0].action.m.kind,'punch')
  run(f,.34);enter(f,'W');run(f,.15)
  assert.equal(f.players[0].action.m.kind,'kick')
  run(f,1)
  enter(f,'U');run(f,.22,{left:true})
  assert.ok(f.players[0].y>1)
  run(f,.6)
  assert.equal(f.players[0].y,0)
})
test('a ordem da torre é congelada, com desempate estável e sem o jogador',()=>{
  const wins=[1,4,2,9,4,7]
  const order=tower(2,wins)
  wins[0]=22
  assert.deepEqual(order,[0,1,4,5,3])
  assert.deepEqual(tower(2,wins),[1,4,5,3,0])
})
test('a CPU encerra a luta, emite um único resultado e respeita a arena',()=>{
  for(let id=0;id<6;id++){
    const f=new Fight((id+1)%6,id,'tower',4)
    run(f,80)
    assert.equal(f.state,'result')
    assert.equal(f.winner,1)
    assert.equal(f.events.filter(e=>e.type==='ko').length,1)
    assert.equal(f.events.filter(e=>e.type==='result').length,1)
    for(const p of f.players){
      assert.ok(Math.abs(p.x)<=4.85)
      assert.equal(p.y,0)
      assert.equal(p.action,null)
    }
  }
})
test('empate por tempo',()=>{
  const f=setup(1,1,'quick')
  f.clock=.02
  run(f,2)
  assert.equal(f.winner,-1)
  assert.equal(f.state,'result')
})

test('os seis ataques básicos de cada lutador acertam e carregam uma vez',()=>{
  for(const {id} of roster){
    for(const [i,key] of ['Q','W','A','S','Q','W'].entries()){
      const f=setup(id)
      const [p,b]=f.players
      f.command(key,i>3)
      assert.equal(p.action.m,basics[i])
      run(f,.22)
      assert.equal(p.low,i>3)
      assert.equal(p.meter,1)
      assert.equal(b.hp,HP-basics[i].damage)
      run(f,.55)
      assert.ok(!p.low&&!p.action)
    }
  }
})
test('abaixar evita altos, a guarda alta só cobre altos e a baixa protege contra baixos',()=>{
  for(const target of [1,2,3]){
    for(const [i,key] of ['Q','W','A','S','Q','W'].entries()){
      const f=setup()
      f.target=target
      f.command(key,i>3)
      run(f,1)
      const hit=f.events.find(e=>e.type==='hit')
      if(i<2&&target!==1)assert.equal(hit,undefined)
      else assert.equal(hit.blocked,target===2||i<2)
      assert.equal(f.players[0].meter,i>=2&&target!==2?1:0)
    }
  }
})
test('segurar para baixo preserva a postura entre golpes e permite defesa baixa',()=>{
  const f=setup()
  const down={down:true}
  run(f,.2,down)
  f.command('Q')
  run(f,.42,down)
  assert.equal(f.players[0].low,true)
  f.command('W')
  assert.equal(f.players[0].action.m.kind,'duckKick')
  run(f,.8,{down:true,guard:true})
  assert.ok(f.players[0].low&&f.players[0].guard)
})
test('a sequência de duas barras tem prioridade com a tecla para baixo pressionada',()=>{
  const f=setup()
  const p=f.players[0]
  p.meter=BAR*2
  for(const key of 'DDW')f.command(key,true)
  assert.equal(p.action.m.cost,2)
  assert.equal(p.meter,0)
})
test('rasteira derruba, bloqueia ações e dano no chão e permite levantar',()=>{
  const f=setup(2)
  enter(f,'DLW')
  run(f,.39)
  const [p,b]=f.players
  assert.ok(b.fall&&!b.fall.ground)
  assert.equal(f.start(1,basics[0]),false)
  run(f,.57)
  assert.ok(b.fall.ground)
  assert.equal(b.y,0)
  const hp=b.hp
  f.hit(0,basics[1],1)
  assert.equal(b.hp,hp)
  assert.equal(p.meter,1)
  run(f,1)
  assert.equal(b.fall,null)
  assert.equal(f.events.filter(e=>e.type==='land').length,1)
  assert.equal(f.start(1,basics[1]),true)
})
test('nocaute após salto termina no chão e emite um único impacto',()=>{
  const f=setup(3,1.2,'quick')
  const [p]=f.players
  p.hp=1;p.y=1.36
  f.hit(1,basics[0],-1)
  run(f,.38)
  assert.equal(f.state,'ko')
  assert.ok(p.fall&&!p.fall.ground)
  f.command('Q')
  run(f,2)
  assert.equal(f.state,'result')
  assert.equal(p.y,0)
  assert.ok(p.fall.ground&&!p.action)
  assert.equal(f.events.filter(e=>e.type==='land').length,1)
})
test('repor no treino cancela projéteis, queda e sequência sem afetar a carga ou o alvo',()=>{
  const f=setup(3,4)
  f.target=1
  f.players[0].meter=4
  enter(f,'DRQ')
  run(f,.24)
  assert.equal(f.shots.length,1)
  f.fall(1,1)
  f.command('D')
  f.resetTraining()
  assert.equal(f.shots.length,0)
  assert.equal(f.seq,'')
  assert.equal(f.players[1].fall,null)
  assert.equal(f.players[0].meter,4)
  assert.equal(f.target,1)
  assert.ok(f.players[1].x-f.players[0].x<basics[0].range)
  const normal=setup(0,3,'quick')
  normal.resetTraining()
  assert.equal(normal.players[0].x,-1.5)
})

test('Boleadeira derruba no chão e pode ser evitada com salto ou defesa baixa',()=>{
  for(const mode of ['parado','salto','baixo']){
    const f=setup(0,3)
    const b=f.players[1]
    if(mode==='baixo')f.target=2
    enter(f,'DRQ')
    run(f,.45)
    if(mode==='salto')b.vy=8.2
    run(f,.49)
    assert.equal(!!b.fall,mode==='parado')
    assert.equal(f.players[0].meter,mode==='parado'?1:0)
  }
})
test('Laçada dura cinco segundos de jogo, impede ações e não é renovada enquanto ativa',()=>{
  const f=setup(1,2)
  const [p,b]=f.players
  const m=roster[0].moves[1]
  // Simulate a player getting caught, including an attack buffered just before contact.
  p.queued=basics[1];p.wait=.1
  f.hit(1,m,-1)
  assert.equal(p.bound,5)
  assert.equal(p.queued,null)
  const x=p.x
  while(f.stop>0)f.step(STEP)
  for(let j=0;j<599;j++){
    if(j===240) {
      f.hit(1,m,-1)
      assert.ok(p.bound<3.01)
      while(f.stop>0)f.step(STEP)
    }
    f.command('U');f.command('W')
    f.step(STEP,{left:true,guard:true})
    assert.equal(p.x,x)
    assert.equal(p.y,0)
    assert.ok(!p.action&&!p.guard&&p.bound>0)
  }
  f.step(STEP)
  assert.equal(p.bound,0)
  f.command('W')
  assert.equal(p.action.m,basics[1])
  assert.equal(b.meter,2)
})
test('bloquear, abaixar ou pular evita a Laçada',()=>{
  for(const target of [1,2,3,'jump']){
    const f=setup(0,3.2)
    if(target!=='jump')f.target=target
    enter(f,'DLW')
    run(f,.58)
    if(target==='jump')f.players[1].vy=8.2
    run(f,.83)
    assert.equal(f.players[1].bound,0)
    assert.equal(f.players[1].hp,HP)
    assert.equal(f.players[0].meter,0)
  }
})
test('Assobio do Boi atravessa o ringue sem acertar duas vezes, nas duas direções',()=>{
  for(const dir of [1,-1]){
    const f=setup(0,dir*6)
    f.step(STEP) // The practice fixture just moved both actors. Let them face each other.
    const [a,b]=f.players
    a.meter=8
    enter(f,'DDW')
    run(f,1)
    assert.equal(f.shots[0].sign,dir)
    assert.equal(a.meter,0)
    run(f,1.4)
    assert.ok(b.fall)
    run(f,2)
    assert.equal(a.landed,1)
    assert.equal(b.hp,HP-49)
    assert.equal(f.shots.length,0)
  }
})
test('Molotov cria uma área temporária que pode acertar uma vez depois de pousar',()=>{
  const f=setup(3,3)
  const [a,b]=f.players
  enter(f,'DLW')
  run(f,.4)
  const goal=b.x
  b.x+=2
  run(f,.83)
  assert.ok(f.shots[0].lit)
  assert.equal(f.shots[0].x,goal)
  assert.equal(b.hp,HP)
  b.x=goal
  run(f,2.7)
  assert.equal(a.meter,1)
  assert.equal(b.hp,HP-15)
  assert.equal(f.shots.length,0)
})
test('o Raio Marcado registra a posição no lançamento e não acompanha o alvo',()=>{
  for(const escape of [true,false]){
    const f=setup(1,3)
    const [a,b]=f.players
    enter(f,'DLW')
    run(f,.2)
    b.x=2.33
    run(f,.21)
    assert.equal(f.shots[0].goal,2.33)
    assert.equal(b.hp,HP)
    if(escape)b.x+=1
    run(f,.41)
    assert.equal(f.shots[0].x,2.33)
    assert.equal(b.hp,HP)
    run(f,.62)
    assert.equal(b.hp,escape?HP:HP-16)
    assert.equal(a.meter,escape?0:1)
    assert.equal(f.events.filter(e=>e.type==='thunder').length,1)
    assert.equal(f.shots.length,0)
  }
})

test('Boleadeira, Huka-Huka e Impacto sísmico exigem defesa baixa',()=>{
  for(const [id,seq,distance] of [[0,'DRQ',3],[5,'DLW',1.58],[5,'DDW',5.2]]){
    for(const target of [1,2,3]){
      const f=setup(id,distance)
      f.players[0].meter=8
      f.target=target
      enter(f,seq)
      run(f,1.24)
      const hits=f.events.filter(e=>e.type==='hit')
      assert.equal(hits.length,1)
      assert.equal(hits[0].blocked,target===2)
      assert.equal(!!f.players[1].fall,target!==2)
    }
  }
})
test('Huka-Huka sincroniza os dois lutadores e só causa dano no chão',()=>{
  for(const dir of [-1,1]){
    const f=setup(5)
    const [a,b]=f.players
    b.x=dir*4.85
    a.x=b.x-dir*1.45
    f.step(STEP)
    enter(f,dir>0?'DLW':'DRW')
    run(f,.61)
    assert.ok(f.grab&&b.held&&b.y>.67)
    assert.equal(f.start(1,basics[0]),false)
    assert.equal(b.hp,HP)
    run(f,.35)
    assert.equal(b.hp,HP-19)
    assert.ok(!b.held&&!f.grab&&b.fall.ground)
    assert.ok(Math.abs(b.x)<=4.85)
    run(f,1.5)
    assert.equal(f.events.filter(e=>e.type==='land').length,1)
    assert.equal(a.meter,1)
    assert.ok(!b.fall)
  }
  const f=setup(5)
  enter(f,'DLW');run(f,.52)
  f.resetTraining()
  run(f,1)
  assert.ok(!f.grab&&!f.players[1].held&&f.players[1].hp===HP)
})
test('Huka-Huka perde para salto e distância, Impacto tem limite',()=>{
  for(const [seq,dist,jump] of [['DLW',2.6,0],['DLW',1.4,8.2],['DDW',5.6,0],['DDW',2,8.2]]){
    const f=setup(5,dist)
    f.players[0].meter=8
    f.players[1].vy=jump
    enter(f,seq);run(f,1.6)
    assert.equal(f.players[1].hp,HP)
    assert.equal(f.events.some(e=>e.type==='grab'),false)
  }
})
test('Flecha de Luz cruza a arena e aceita esquiva e guarda',()=>{
  for(const [target,damage] of [[0,15],[1,1],[3,0]]){
    const f=setup(5,6)
    f.target=target
    enter(f,'DRQ')
    run(f,.4)
    assert.equal(f.shots[0].m.kind,'arrow')
    run(f,1)
    assert.equal(f.players[1].hp,HP-damage)
    assert.equal(f.shots.length,0)
  }
})
test('Chamado da Mata dá cinco acertos mesmo contra as duas defesas',()=>{
  for(const guard of [1,2]){
    const f=setup(5,6)
    f.target=guard
    f.players[0].meter=4
    enter(f,'DDQ')
    run(f,2.2)
    assert.equal(f.players[1].hp,HP-31)
    assert.equal(f.players[0].meter,0)
    assert.equal(f.players[0].landed,5)
    assert.equal(f.shots.length,0)
  }
})

test('Espiral dura 600 passos e alcança a outra ponta nas duas direções',()=>{
  for(const sign of [-1,1]){
    const f=setup(4,sign*9.6)
    f.step(STEP)
    const [a,b]=f.players
    a.meter=BAR
    enter(f,'DDQ')
    run(f,1)
    assert.ok(sign*a.x> -3&&a.action&&b.hp===HP)
    run(f,4-STEP)
    assert.ok(a.action&&a.meter===0)
    assert.ok(a.landed>0&&a.landed<10&&b.hp<HP)
    f.step(STEP)
    assert.equal(a.action,null)
  }
})
test('A guarda protege contra os giros da Naja e cada chute acerta uma vez',()=>{
  for(const [seq,count] of [['DRQ',2],['DDQ',10],['DDW',6]]){
    const f=setup(4,1.5)
    f.target=1
    f.players[0].meter=8
    enter(f,seq)
    run(f,5.2)
    const hits=f.events.filter(e=>e.type==='hit')
    assert.equal(hits.length,count)
    assert.ok(hits.every(e=>e.blocked))
    assert.ok(!f.players[1].fall)
  }
})
test('A sequência de Bandal alterna seis impactos e só o último derruba',()=>{
  const f=setup(4,1.54)
  const [a,b]=f.players
  a.meter=8
  enter(f,'DDW')
  run(f,1.6)
  assert.equal(a.landed,5)
  assert.ok(!b.fall)
  run(f,.36)
  assert.equal(a.landed,6)
  assert.equal(b.hp,HP-45)
  assert.ok(b.fall)
})
test('A guarda limpa a sequência de ataque no treino',()=>{
  const f=setup(5)
  enter(f,'D')
  f.command('G')
  f.step(STEP,{down:true,guard:true})
  assert.ok(f.players[0].low&&f.players[0].guard)
  assert.equal(f.seq,'')
  f.step(STEP)
  assert.ok(!f.players[0].guard)
})

test('o ataque no ar mantém o arco do salto para os dois lados mesmo soltando as setas',()=>{
  for(const {id,speed} of roster){
    for(const key of ['Q','W','A','S']){
      for(const dir of [-1,1]){
        const f=setup(id,6)
        const [p,b]=f.players
        p.x=0
        b.x=4.8
        f.command('U')
        run(f,.15,{left:dir<0,right:dir>0})
        f.command(key)
        assert.equal(p.action.m.kind,'QA'.includes(key)?'punch':'kick')
        let ticks=0
        while(p.y>0&&ticks++<100){
          const {x,y,vy}=p
          f.step(STEP)
          assert.ok(Math.abs(p.x-x-dir*speed*STEP)<1e-8)
          assert.ok(Math.abs(p.y-Math.max(0,y+(vy-23.1*STEP)*STEP))<1e-8)
        }
        assert.equal(p.y,0)
        const landed=p.x
        run(f,.2)
        assert.equal(p.x,landed,'sem deslizar ao pousar')
      }
    }
  }
})

test('um golpe conecta uma vez na descida e o salto continua até o chão',()=>{
  for(const key of ['Q','W']){
    const f=setup(0,3.55)
    const [p,b]=f.players
    f.command('U')
    run(f,.4,{right:true})
    f.command(key)
    run(f,.2)
    assert.ok(p.y>0&&p.vy<0)
    assert.equal(b.hp,HP-(key==='Q'?7:11))
    const {x,y}=p
    f.step(STEP)
    assert.ok(p.y<y&&p.x>x,'sem pausa no ar ao acertar')
    run(f,.5)
    assert.equal(p.landed,1)
    assert.equal(p.y,0)
    assert.equal(p.airVx,0)
  }
})

test('ataque e salto simultâneos permitem direção no ar e preservam o limite do cenário',()=>{
  const f=setup(0,5)
  const [p]=f.players
  enter(f,'US')
  assert.equal(p.action.m.kind,'kick')
  const start=p.x
  run(f,.1)
  assert.equal(p.x,start)
  run(f,.125,{right:true})
  assert.ok(p.x>start)
  run(f,.25,{left:true})
  assert.ok(p.x<start)
  p.x=-4.84
  run(f,.1)
  assert.equal(p.x,-4.85)
  f.resetTraining()
  assert.equal(f.players[0].airVx,0)
})

test('golpe recebido interrompe o impulso, ataques no chão continuam com a base parada',()=>{
  const f=setup(1,4)
  const [p]=f.players
  f.command('U')
  run(f,.23,{right:true})
  f.command('W')
  f.hit(1,basics[0],-1)
  const x=p.x
  run(f,.17,{right:true})
  assert.equal(p.x,x)
  assert.equal(p.airVx,0)
  run(f,.55)
  f.command('W')
  run(f,.27,{right:true})
  assert.equal(p.x,x)
})

test('↑ com direção entre dois quadros conserva o impulso mesmo se a seta já foi solta',()=>{
  for(const dir of [-1,1]){
    const f=setup(0,5)
    const [p]=f.players
    p.x=0
    const start=p.x
    f.command('U',false,dir)
    f.command('W')
    run(f,.25)
    assert.ok(Math.abs((p.x-start)-dir*roster[0].speed*.25)<1e-8)
  }
})

test('pulo para a frente seguido de soco ou chute não para nem recua no contato ou no pouso',()=>{
  for(const gap of [1.6,2.1,3.55,5.6]){
    for(const key of ['Q','W']){
      for(const frame of [6,40,56,72]){
        const f=setup(0,gap)
        const [p]=f.players
        f.command('U')
        for(let j=0;j<90;j++){
          if(j===frame)f.command(key)
          const x=p.x
          f.step(STEP,{right:true})
          assert.ok(p.x>x,`distância ${gap}, ${key} no quadro ${frame}, parou em ${j}`)
        }
        assert.equal(p.y,0)
        if(frame===40)assert.equal(p.landed,gap===5.6?0:1)
      }
    }
  }
})

for(const {id,name} of roster){
  test(name+' · agarrão troca os lados nas duas bordas e só causa dano ao cair',()=>{
    for(const sign of [-1,1]){
      const f=setup(id),[a,b]=f.players
      a.x=-4.85*sign
      b.x=a.x+1.42*sign
      f.target=1 // A guarda alta não protege contra o agarrão.
      f.step(STEP)
      assert.equal(b.guard,true)
      f.command('A',false,-sign)
      run(f,.6)
      assert.ok(f.grab?.back&&b.held)
      assert.equal(a.meter,0)
      assert.equal(b.hp,HP)
      f.command('Q')
      run(f,.8)
      assert.equal(f.grab,null)
      assert.equal(b.held,null)
      assert.equal(b.hp,HP-14)
      assert.equal(a.landed,1)
      assert.equal(a.meter,1)
      assert.ok(b.fall?.ground)
      assert.equal(b.y,0)
      assert.equal(f.events.filter(e=>e.type==='land').length,1)
      assert.ok((b.x-a.x)*sign<-2&&Math.abs(b.x)<=4.85)
      assert.equal(a.face,-sign)
      run(f,1.5)
      assert.equal(b.fall,null)
      assert.equal(b.face,sign)
    }
  })
}

test('trás + A não agarra de longe, em salto ou com o alvo abaixado',()=>{
  for(const mode of ['longe','abaixado','defesa baixa','salto alvo','salto atacante']){
    const f=setup(0,mode==='longe'?2:1.3),[a,b]=f.players
    if(mode==='salto alvo')b.vy=8.2
    if(mode==='salto atacante')f.command('U')
    if(mode==='abaixado')f.target=3
    if(mode==='defesa baixa')f.target=2
    f.command('A',false,-1)
    run(f,1.6)
    // A no salto mantém o soco aéreo, mesmo com a seta para trás.
    assert.equal(b.hp,mode==='salto atacante'?HP-basics[0].damage:HP,mode)
    assert.equal(a.action,null,mode)
    assert.ok(a.x<b.x,mode)
    assert.equal(f.events.some(e=>e.type==='grab'),false,mode)
  }
})

test('repor posição interrompe a projeção e permite nova tentativa no treino',()=>{
  const f=setup()
  f.command('A',false,-1)
  run(f,.7)
  assert.ok(f.grab)
  f.resetTraining()
  assert.equal(f.grab,null)
  f.command('A',false,-1)
  run(f,1.4)
  assert.equal(f.players[0].landed,1)
})

test('o rival pode agarrar e vencer o round no impacto',()=>{
  const f=setup(0,1.3,'quick'),[a,b]=f.players
  f.bot=()=>({})
  a.hp=10
  assert.ok(f.start(1,basics.find(m=>m.kind==='backThrow')))
  run(f,.8)
  assert.equal(f.state,'fight')
  assert.equal(a.hp,10)
  run(f,.6)
  assert.equal(f.state,'ko')
  assert.equal(f.winner,1)
  assert.ok(a.x>b.x&&a.fall.ground)
})

test('trás + A só muda o soco baixo de perto, em pé e na direção de recuo',()=>{
  for(const [gap,down,direction,kind] of [
    [1.22,false,0,'lowPunch'],[1.22,false,1,'lowPunch'],[2,false,-1,'lowPunch'],
    [1.22,true,-1,'duckPunch'],[1.22,false,-1,'backThrow']
  ]){
    const f=setup(0,gap)
    f.command('E')
    assert.equal(f.players[0].action,null)
    f.command('A',down,direction)
    assert.equal(f.players[0].action.m.kind,kind)
  }
})

test('há tempo para tocar o soco depois da seta, mas recuar até longe devolve o soco baixo',()=>{
  for(const {id} of roster){
    for(const delay of [.066,.24]){
      const f=setup(id,1.6)
      run(f,delay,{left:true})
      f.command('A')
      assert.equal(f.players[0].action.m.kind,delay<.1?'backThrow':'lowPunch')
      run(f,1.4)
      assert.equal(f.players[1].hp,delay<.1?HP-14:HP)
    }
  }
})

test('todos os lutadores usam frente + Q e trás + W em relação à guarda, sem inverter ↓ ↓',()=>{
  const {commandFor}=require('../combat.js')
  for(const {id,moves} of roster){
    for(const face of [1,-1]){
      const sequences=face>0?['DRQ','DLW','DDQ','DDW']:['DLQ','DRW','DDQ','DDW']
      for(const [i,seq] of sequences.entries()){
        const f=setup(id,face*2)
        f.step(STEP)
        const a=f.players[0]
        assert.equal(a.face,face)
        const glyphs=[...seq].map(k=>({D:'↓',L:'←',R:'→'})[k]||k).join(' ')
        assert.equal(commandFor(moves[i],face),glyphs)
        a.meter=moves[i].cost*BAR
        enter(f,seq)
        assert.equal(a.action.m,moves[i])
        assert.equal(a.meter,0)
      }
      for(const wrong of face>0?['DLQ','DRW']:['DRQ','DLW']){
        const f=setup(id,face*2)
        f.step(STEP)
        enter(f,wrong)
        assert.equal(f.players[0].action.m.index,-1)
      }
    }
  }
})

test('depois da projeção para trás o próximo especial e o agarrão mostram as setas invertidas',()=>{
  const f=setup(0)
  const {commandFor}=require('../combat.js')
  f.command('A',false,-1)
  run(f,2.5)
  assert.equal(f.players[0].face,-1)
  assert.equal(commandFor(basics[6],-1),'→ + A')
  enter(f,'DRW')
  assert.equal(f.players[0].action.m,roster[0].moves[1])
  f.resetTraining()
  enter(f,'DLW')
  assert.equal(f.players[0].action.m,roster[0].moves[1])
})

test('a orientação é lida no toque da seta horizontal mesmo se o rival cruzar no meio do comando',()=>{
  for(const flip of ['antes','depois']){
    const f=setup()
    f.command('D')
    if(flip==='depois')f.command('L')
    f.players[0].x=2.6
    f.step(STEP)
    if(flip==='antes')f.command('R')
    assert.equal(f.seq,flip==='antes'?'DR':'DL')
    f.command('W')
    assert.equal(f.players[0].action.m,roster[0].moves[1])
  }
})
