const test=require('node:test')
const assert=require('node:assert/strict')
const {randomUUID}=require('node:crypto')
const {once}=require('node:events')
const {create,openStore}=require('../server/start.cjs')
const {schema,check}=require('../server/ai.cjs')
const {Briga,Fighters,Atelier,THREE}=require('./rig.cjs')

const brief={
  name:'Maré',city:'Recife • PE',appearance:'Boxeadora de regata turquesa e cabelo afro',
  arena:'Cais do Recife ao entardecer',simple1:'Onda',simple2:'Giro',bar1:'Investida',bar2:'Explosão'
}
function example(field=schema){
  if(field.properties)return Object.fromEntries(Object.entries(field.properties).map(([k,d])=>[k,example(d)]))
  if(field.type==='boolean')return false
  return field.enum?.[0]??(field.pattern?'#158DB2':'Marola')
}
function sheet(){
  const d=example()
  d.hairstyle='afro'
  d.arena.landscape='porto'
  d.arena.name='Cais do Recife'
  d.simple1.kind='wave'
  d.simple2.kind='doubleKick'
  d.bar1.kind='rush'
  d.bar2.kind='nova'
  return d
}

// Run HTTP requests against a throwaway local store, without invoking the CLI.
async function local(t,generate){
  const db=openStore(':memory:')
  const app=create({db,cooldown:0,verifyToken:async token=>{
    const uid=token.split(':')[0],now=Math.floor(Date.now()/1000)
    return {uid,auth_time:now,exp:now+3600,email_verified:true,
      firebase:{sign_in_provider:'google.com',identities:{'google.com':[uid]}}}
  },generate:generate??(async input=>{
    assert.deepEqual(input,brief)
    return {design:sheet(),model:'test',usage:{input:35,output:18}}
  })})
  app.listen(0,'127.0.0.1')
  await once(app,'listening')
  t.after(()=>{app.close();db.close()})
  const origin='http://127.0.0.1:'+app.address().port
  const api=async (op,body,cookie='',status=200)=>{
    if(op==='google')body={idToken:body.login+':'+randomUUID()}
    if(op==='generate'&&cookie&&!Object.hasOwn(body,'ticket')){
      const state=await (await fetch(origin+'/api/briga/catalog',{headers:{cookie}})).json()
      body={...body,ticket:state.ticket}
    }
    const r=await fetch(origin+'/api/briga/'+op,{method:body?'POST':'GET',
      headers:{origin,cookie,'Content-Type':'application/json'},body:JSON.stringify(body)})
    const json=await r.json()
    assert.equal(r.status,status,op+' '+JSON.stringify(json))
    if(op==='generate')delete json.ticket
    return {json,cookie:r.headers.get('set-cookie')?.split(';')[0]}
  }
  return Object.assign(api,{db})
}

test('O criador rejeita HTML, cores inválidas e campos de combate externos',()=>{
  const d=sheet()
  assert.equal(check(d),d)
  assert.throws(()=>check({...d,hair:'red'}))
  assert.throws(()=>check({...d,style:'<img src=x>'}))
  assert.throws(()=>check({...d,bar2:{...d.bar2,damage:999}}))
  assert.throws(()=>check({...d,bar1:{...d.bar1,kind:'unknown'}}))
})

test('Só a conta pode gerar, retomar e confirmar sua prévia. Cada conta tem uma vaga',async t=>{
  const api=await local(t)
  const user={login:'boxeadora'}
  await api('generate',brief,'',401)
  await api('confirm',{},'',401)
  const {cookie}=await api('google',user)
  await api('generate',{...brief,city:'<script>'},cookie,400)
  await api('generate',{...brief,name:'GAUCHO'},cookie,409)
  const {json:draft}=await api('generate',brief,cookie)
  assert.deepEqual(draft.design,sheet())
  assert.equal((await api('catalog')).json.draft,undefined)
  assert.equal((await api('catalog')).json.fighters.length,0)
  const another=await api('google',{...user,login:'outra'})
  await api('confirm',{token:draft.token},another.cookie,409)
  await api('logout',{},cookie)
  await api('confirm',{token:draft.token},cookie,401)
  const back=await api('google',user)
  assert.deepEqual((await api('catalog',undefined,back.cookie)).json.draft,draft)
  await api('confirm',{token:'antiga'},back.cookie,409)
  const {json:result}=await api('confirm',{token:draft.token,design:{},name:'Intruso'},back.cookie)
  assert.equal(result.id,6)
  await api('confirm',{token:draft.token},back.cookie,409)
  await api('generate',brief,back.cookie,409)
  assert.equal((await api('catalog',undefined,back.cookie)).json.mine,6)
  const guest=(await api('catalog')).json
  assert.deepEqual(guest.fighters,[{id:6,name:brief.name,city:brief.city,design:sheet()}])
  assert.deepEqual(guest.stats,[])
})

test('A torre soma um uso por entrada e uma vitória por adversário, mesmo com reenvio',async t=>{
  const api=await local(t)
  const run={run:randomUUID(),fighter:1}
  await api('tower',{...run,enemy:0},'',400)
  await api('tower',{...run,fighter:888},'',400)
  await api('tower',run)
  await api('tower',run)
  await api('tower',{...run,enemy:1},'',400)
  await api('tower',{...run,fighter:3,enemy:0},'',400)
  for(const enemy of [0,0,2,2])await api('tower',{...run,enemy})
  assert.deepEqual((await api('ranking')).json,[{fighter:1,uses:1,wins:2}])
  await api('tower',{run:randomUUID(),fighter:1})
  assert.deepEqual((await api('catalog')).json.stats,[{fighter:1,uses:2,wins:2}])
})

test('O modelo gerado usa as articulações do jogo e entra na torre com sua arena',t=>{
  const {roster,fromDesign,Fight,tower}=Briga
  const f=fromDesign({...brief,id:roster.length,design:sheet()})
  roster.push(f)
  t.after(()=>roster.pop())
  const model=Fighters.build(new THREE.Scene(),f.id)
  const [actor]=new Fight(f.id,1,'training').players
  Fighters.pose(model,actor,.3)
  model.root.updateMatrixWorld(true)
  model.root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
  assert.equal(Atelier.venue(f).name,'Cais do Recife')
  assert.equal(tower(0,{[f.id]:7}).at(-1),f.id)
  assert.ok(!tower(f.id,{}).includes(f.id))
})

test('Cada técnica das fichas anteriores funciona nas quatro sequências com custo e dano do jogo',t=>{
  const {Fight,fromDesign,roster,combos,HP,STEP,BAR}=Briga
  const id=roster.length
  t.after(()=>roster.splice(id))
  for(const kind of schema.properties.simple1.properties.kind.enum){
    const design=sheet()
    for(const key of ['simple1','simple2','bar1','bar2'])design[key].kind=kind
    const f=roster[id]=fromDesign({...brief,id,design})
    for(const [i,move] of f.moves.entries()){
      const fight=new Fight(id,0,'training')
      const [a,b]=fight.players
      a.meter=[0,0,1,2][i]*BAR
      for(const key of combos[i])fight.command(key)
      assert.equal(a.action.m,move)
      assert.equal(a.meter,0)
      for(let j=0;j<(move.duration+1.5)/STEP;j++)fight.step(STEP)
      assert.equal(HP-b.hp,[15,15,30,45][i],kind+' '+combos[i])
    }
  }
})

const content=require('../server/content.cjs')
function authored(name='Troca'){
  const d=sheet()
  for(const key of content.slots){
    d[key]={name,color:'#7788ff',steps:[{op:'blink',at:.2,duration:.2,side:'behind',distance:1.3}]}
  }
  return {design:d,model:'test'}
}

test('A conta tem uma geração e três edições, inclusive após novo login e com duas sessões',async t=>{
  let calls=0
  const api=await local(t,async()=>authored('Teste '+(++calls)))
  const u={login:'teste'}
  const {cookie}=await api('google',u)
  const draft=(await api('generate',brief,cookie)).json
  assert.equal(draft.remaining,3)
  const repeated=(await api('generate',{...brief,appearance:brief.appearance+' '},cookie)).json
  assert.equal(repeated.unchanged,true)
  assert.equal(repeated.token,draft.token)
  const {cookie:other}=await api('google',u)
  for(const i of [1,2]){
    const edit=(await api('generate',{...brief,bar2:'Vento '+i},other)).json
    assert.equal(edit.remaining,3-i)
    assert.deepEqual(edit.design.simple1,draft.design.simple1)
    assert.equal(edit.design.bar2.name,'Teste '+(i+1))
  }
  const last=(await api('generate',{...brief,bar2:'Vento 3'},cookie)).json
  assert.equal(last.remaining,0)
  const blocked=await api('generate',{...brief,bar2:'Vento 4',remaining:3},other,429)
  assert.equal(blocked.json.remaining,0)
  await api('logout',{},other)
  const back=await api('google',u)
  const state=(await api('catalog',undefined,back.cookie)).json
  assert.equal(state.remaining,0)
  assert.equal(state.draft.token,last.token)
  await api('generate',brief,back.cookie,429)
  assert.equal(calls,4)
  const different=await api('google',{...u,login:'independente'})
  assert.equal((await api('catalog',undefined,different.cookie)).json.remaining,4)
  await api('confirm',{token:last.token},back.cookie)
})

test('A moderação perde apenas os espaços afetados, mesmo com um cliente que tente reescrevê-los',async t=>{
  const sent=[]
  const api=await local(t,async fields=>{
    sent.push(fields)
    const next=authored()
    if(sent.length===1)next.design.bar1=content.refusal()
    return next
  })
  const {cookie}=await api('google',{login:'gesto'})
  for(const key of ['name','city','arena','appearance']){
    await api('generate',{...brief,[key]:'Pornografia'},cookie,422)
  }
  assert.equal(sent.length,0)
  const good='Arremessa água de coco'
  const first=(await api('generate',{...brief,simple1:'conteúdo sexual',simple2:good,bar2:'cocô'},cookie)).json
  assert.equal(first.remaining,3)
  assert.equal(sent[0].simple1,content.label)
  assert.equal(sent[0].bar2,content.label)
  assert.equal(sent[0].simple2,good)
  assert.deepEqual(first.design.simple2,authored().design.simple2)
  const edit=(await api('generate',{...brief,simple2:'Soco de fogo'},cookie)).json
  for(const key of ['simple1','bar1','bar2']){
    assert.equal(first.brief[key],content.label)
    assert.deepEqual(edit.design[key],content.refusal())
    assert.equal(sent[1][key],content.label)
  }
  assert.equal(edit.remaining,2)
  await api('confirm',{token:edit.token},cookie)
  assert.deepEqual((await api('catalog')).json.fighters[0].design,edit.design)
})

test('Falha técnica devolve a tentativa e pedido recusado pelo modelo preserva a última prévia',async t=>{
  const api=await local(t,async fields=>{
    if(fields.name==='Erro')throw Object.assign(Error('Teste'),{status:503})
    if(fields.name==='Inviável')throw Object.assign(Error('Teste'),{status:422})
    return authored()
  })
  const {cookie}=await api('google',{login:'falha'})
  const draft=(await api('generate',brief,cookie)).json
  const technical=await api('generate',{...brief,name:'Erro'},cookie,503)
  assert.equal(technical.json.remaining,3)
  const rejected=await api('generate',{...brief,name:'Inviável'},cookie,422)
  assert.equal(rejected.json.remaining,2)
  assert.equal((await api('catalog',undefined,cookie)).json.draft.token,draft.token)
})

test('Só uma solicitação simultânea pode consumir a última edição',async t=>{
  const entered=Promise.withResolvers(),finish=Promise.withResolvers()
  let count=0
  const api=await local(t,async()=>{
    if(++count===4){
      entered.resolve()
      await finish.promise
    }
    return authored()
  })
  const {cookie}=await api('google',{login:'simultaneo'})
  for(const i of [1,2,3])await api('generate',{...brief,arena:'Mar '+i},cookie)
  const pending=api('generate',{...brief,arena:'Mar 4'},cookie)
  await entered.promise
  try{
    const extra=await api('generate',{...brief,arena:'Mar 5'},cookie,429)
    assert.equal(extra.json.remaining,0)
  }finally{finish.resolve()}
  assert.equal((await pending).json.remaining,0)
  assert.equal(count,4)
})

test('Usos inocentes ou negados não bloqueiam a vaga pelo filtro rápido',()=>{
  const valid={...brief,appearance:'Ninja de sexo masculino',simple1:'Arremessa um coco',
    simple2:'Soco sem conteúdo sexual',bar1:'Tiro que faz pum',bar2:'Faísca sem nudez'}
  assert.deepEqual(content.prepare(valid).blocked,[])
  assert.deepEqual(content.prepare({...valid,bar2:'Sem dano, usa fezes'}).blocked,['bar2'])
})

test('Programa novo passa pela simulação antes de salvar, volta intacto pelo catálogo e mantém o limite da conta',async t=>{
  const expected=authored()
  const spec={op:'program',at:0,duration:1.3,code:'x=ex;y=ey+1;hit=t>.35 && low',shape:'ring',label:'Sensor de altura',
    color:'#dddd00',weight:1,hold:0,lift:0,push:'away',fall:false}
  expected.design.simple1.steps=[spec]
  const api=await local(t,async()=>expected)
  const {cookie}=await api('google',{login:'inventor'})
  const {json:draft}=await api('generate',brief,cookie)
  assert.equal(draft.remaining,3)
  assert.deepEqual(draft.design.simple1.steps,[spec])
  await api('confirm',{token:draft.token},cookie)
  const published=(await api('catalog')).json.fighters[0]
  assert.deepEqual(published.design.simple1.steps,[spec])
  assert.equal(Briga.fromDesign(published).moves[0].programmed,true)
  assert.equal(require('../combat.js').roster.length,6)
})

const {review}=require('../server/review.cjs')
const {prune}=require('../server/history.cjs')
test('O histórico privado compara original, versão filtrada e ficha registrada sem gravar credenciais nem cobrar repetições',async t=>{
  let calls=0
  const api=await local(t,async input=>{
    calls++
    assert.equal(input.simple1,content.label)
    assert.equal(input.password,undefined)
    return {...authored(),usage:{input:23,output:15}}
  })
  const {cookie}=await api('google',{login:'alpha'})
  const b=await api('google',{login:'bravo'})
  const ticket=(await api('catalog',undefined,cookie)).json.ticket
  const data={...brief,simple1:'conteúdo sexual',password:'segredo',uid:'bravo',account:2,ticket}
  await api('generate',data,b.cookie,409)
  await api('generate',{...data,ticket:null},cookie,409)
  const {json:draft}=await api('generate',data,cookie)
  await api('generate',data,cookie,409)
  await api('generate',{...data,name:'Outro'},cookie,409)
  assert.equal(calls,1)
  assert.equal((await api('catalog',undefined,b.cookie)).json.remaining,4)
  const edit=(await api('generate',{...brief,arena:'Praia nova'},cookie)).json
  await api('confirm',{token:edit.token},cookie)
  const first=review(api.db,['1'])
  assert.equal(first.conta,1)
  assert.equal(first.pedido.simple1,data.simple1)
  assert.equal(first.enviado.simple1,content.label)
  assert.deepEqual(first.bloqueados,['simple1'])
  assert.deepEqual(first.ficha,draft.design)
  assert.equal(first.registrado,null)
  assert.equal(first.tokens.output,15)
  assert.equal(first.descontou,true)
  assert.equal(review(api.db,['2']).registrado,6)
  assert.equal(review(api.db,['2']).pedido.arena,'Praia nova')
  const stored=JSON.stringify(api.db.prepare('SELECT * FROM prompt_history').all())
  for(const value of [draft.token,'segredo',ticket,'bravo','briga_session'])assert.ok(!stored.includes(value))
  for(const who of ['',b.cookie,cookie]){
    const state=JSON.stringify((await api('catalog',undefined,who)).json)
    assert.ok(!state.includes(data.simple1)&&!state.includes('Praia nova'))
    await api('history',{},who,404)
  }
  assert.equal(review(api.db,['pendente']).length,2)
  review(api.db,['1','ajustar'])
  assert.equal(review(api.db,['ajustar'])[0].id,1)
  assert.throws(()=>review(api.db,['1','invalido']))
  api.db.exec('UPDATE prompt_history SET created_at=0 WHERE id=1')
  prune(api.db)
  assert.equal(review(api.db,[]).length,1)
  assert.equal((await api('catalog',undefined,cookie)).json.remaining,2)
})
test('Filtro local, recusa da IA e falha técnica ficam separados e sem mensagens internas',async t=>{
  const api=await local(t,async (input,report)=>{
    report({model:'teste',usage:{input:2,output:4}})
    if(input.name==='Falha')throw Error('internal secrets')
    throw Object.assign(Error('Poder indisponível'),{status:422})
  })
  const {cookie}=await api('google',{login:'teste'})
  await api('generate',{...brief,appearance:'nudez'},cookie,422)
  await api('generate',brief,cookie,422)
  await api('generate',{...brief,name:'Falha'},cookie,503)
  const [a,b,c]=[1,2,3].map(id=>review(api.db,[String(id)]))
  assert.deepEqual([a.resultado,b.resultado,c.resultado],['filtered','rejected','failed'])
  assert.deepEqual([a.descontou,b.descontou,c.descontou],[false,true,false])
  assert.equal(a.pedido.appearance,'nudez')
  assert.equal(a.enviado,null)
  assert.equal(b.motivo,'Poder indisponível')
  assert.equal(b.tokens.input,2)
  assert.doesNotMatch(c.motivo,/internal secrets/)
  assert.equal((await api('catalog',undefined,cookie)).json.remaining,3)
})

test('Notas privadas por golpe persistem no registro, sem gastar edições ou contar duas vezes',async t=>{
  const api=await local(t)
  const {cookie}=await api('google',{login:'criadora'})
  const other=(await api('google',{login:'outra'})).cookie
  const {token}= (await api('generate',brief,cookie)).json
  const state=(await api('catalog',undefined,cookie)).json
  const low={score:2,note:'Faltou a explosão no fim'}
  const changes={token,ratings:{simple1:{score:5},bar2:low}}
  await api('ratings',changes,'',401)
  await api('ratings',changes,other,409)
  await api('ratings',{token},other,409)
  assert.deepEqual((await api('ratings',{token},cookie)).json.ratings,{})
  const result=await api('ratings',changes,cookie)
  assert.deepEqual(result.json.ratings,{simple1:{score:5,note:''},bar2:low})
  const fresh=(await api('catalog',undefined,cookie)).json
  assert.equal(fresh.remaining,3)
  assert.equal(fresh.ticket,state.ticket)
  assert.equal(api.db.prepare('SELECT count(*) n FROM prompt_history').get().n,1)
  assert.equal(review(api.db,['1']).avaliacoes[1].comentario,low.note)
  const total=review(api.db,['notas']).at(-1)
  assert.deepEqual({...total},{poder:'Total',notas:2,media:3.5,baixas:1,regulares:0,altas:1})
  assert.equal(review(api.db,['comentarios']).avaliacoes.length,2)
  const character=(await api('confirm',{token},cookie)).json.id
  await api('ratings',{token},cookie,409)
  await api('ratings',{character},other,409)
  await api('ratings',{character,ratings:changes.ratings},other,409)
  assert.deepEqual((await api('ratings',{character},cookie)).json,result.json)
  for(const who of [cookie,other,'']){
    const state=JSON.stringify((await api('catalog',undefined,who)).json)
    assert.ok(!state.includes(low.note)&&!state.includes('"ratings"'))
  }
  assert.deepEqual((await api('ranking')).json,[])
  const edit=await api('ratings',{character,ratings:{bar2:{score:4,note:'  Agora sim  '}}},cookie)
  assert.deepEqual(edit.json.ratings,{simple1:{score:5,note:''},bar2:{score:4,note:'Agora sim'}})
  assert.equal(review(api.db,['notas']).at(-1).media,4.5)
  assert.equal(review(api.db,['1']).avaliacoes.length,2)
  await api('ratings',{character,ratings:{simple1:null}},cookie)
  assert.equal(review(api.db,['1']).avaliacoes.length,1)
  api.db.exec('UPDATE prompt_history SET created_at=0')
  prune(api.db)
  assert.equal(review(api.db,['comentarios']).avaliacoes[0].geracao,null)
  assert.equal((await api('ratings',{character},cookie)).json.ratings.bar2.score,4)
  api.db.exec('UPDATE power_rating SET updated_at=0')
  prune(api.db)
  assert.equal(review(api.db,['notas']).length,0)
  assert.deepEqual((await api('ratings',{character},cookie)).json.ratings,{})
  await api('ratings',{character,ratings:{bar2:low}},cookie)
  assert.equal(review(api.db,['notas'])[0].media,2)
})

test('O servidor valida o lote de avaliações inteiro e rejeita prévias substituídas',async t=>{
  const api=await local(t,async()=>({design:sheet()}))
  const {cookie}=await api('google',{login:'dona'})
  const {token}=(await api('generate',brief,cookie)).json
  for(const invalid of [0,6,1.1,'2',true,{},null]){
    await api('ratings',{token,ratings:{simple1:{score:3},bar2:{score:invalid}}},cookie,400)
  }
  for(const ratings of [[],null,{},false,{bar3:{score:5}},{simple1:{score:3,note:'x'.repeat(281)}},{bar2:{score:4,note:3}}]){
    await api('ratings',{token,ratings},cookie,400)
  }
  await api('ratings',{token,character:6},cookie,400)
  assert.deepEqual((await api('ratings',{token},cookie)).json.ratings,{})
  await api('ratings',{token,ratings:{bar1:{score:1}}},cookie)
  const fresh=(await api('generate',{...brief,bar1:'Raio'},cookie)).json
  await api('ratings',{token,ratings:{bar1:{score:5}}},cookie,409)
  assert.deepEqual((await api('ratings',{token:fresh.token},cookie)).json.ratings,{})
  assert.equal(review(api.db,['1']).avaliacoes[0].nota,1)
  assert.equal(review(api.db,['2']).avaliacoes.length,0)
})

test('Prévias alternativas guardam os pedidos distintos e registram o resultado selecionado',async t=>{
  for(const other of [true,false]){
    const api=await local(t)
    const {cookie}=await api('google',{login:'dupla'})
    const first=(await api('generate',brief,cookie)).json
    const alternate={...first,token:'token da alternativa',brief:{...brief,bar2:'outro final'}}
    api.db.prepare('INSERT INTO revision(account,base,body) VALUES(1,?,?)').run(first.token,JSON.stringify(alternate))
    api.db.exec("INSERT INTO prompt_history(account,created_at,requested,status) SELECT account,created_at,requested,status FROM prompt_history WHERE id=1; INSERT INTO revision_history(account,entry) VALUES(1,2);")
    const state=(await api('catalog',undefined,cookie)).json
    assert.equal(state.draft.brief.bar2,'outro final')
    assert.equal(state.previous.brief.bar2,brief.bar2)
    assert.equal((await api('catalog')).json.previous,undefined)
    await api('ratings',{token:first.token,ratings:{bar2:{score:3}}},cookie)
    await api('ratings',{token:alternate.token,ratings:{bar2:{score:5}}},cookie)
    assert.equal(review(api.db,['1']).avaliacoes[0].nota,3)
    assert.equal(review(api.db,['2']).avaliacoes[0].nota,5)
    const choice=other?state.draft:state.previous
    const {json:original}=await api('generate',{...choice.brief,preview:choice.token},cookie)
    assert.equal(original.unchanged,true)
    assert.equal(original.remaining,3)
    const {json:result}=await api('confirm',{token:choice.token},cookie)
    const row=api.db.prepare('SELECT id FROM prompt_history WHERE character_id=?').get(result.id)
    assert.equal(row.id,other?2:1)
    const saved=(await api('ratings',{character:result.id},cookie)).json
    assert.equal(saved.ratings.bar2.score,other?5:3)
    assert.equal(api.db.prepare('SELECT count(*) n FROM revision_history').get().n,0)
  }
})

const rules=require('../server/library.cjs')
const engine=require('../server/ai.cjs')
const observer={op:'watch',at:0,duration:6,shape:'ring',label:'Pulos do adversário',paramA:'limite',
  paramB:'nenhum',a:0,b:0,code:'fire=foeJumps>=2'}
const afterJump={op:'hit',anchor:'enemy',at:.08,duration:.23,x:0,y:1.21,radius:1.3,
  weight:1,fall:true,hold:0,lift:0,push:'away'}
function technique(gate){
  const gen=authored()
  gen.design.bar2.steps=[gate,{...afterJump}]
  return gen
}
test('A primeira conta pede expansão, a segunda usa a regra validada com um limite diferente',async t=>{
  let creations=0
  const api=await local(t,async (input,report,catalog)=>{
    const run=async (request,note,feedback,defs)=>{
      creations++
      note({usage:{input:3,output:2}})
      if(input.name===brief.name){
        assert.equal(defs.length,0)
        if(!feedback)throw Object.assign(Error('Não há contador'),{status:422,repairable:true})
        assert.equal(feedback.motivo,'Não há contador')
        return technique({...observer})
      }
      const signatures=rules.describe(defs)
      assert.equal(signatures.length,1)
      assert.equal(signatures[0].code,undefined)
      assert.ok(!JSON.stringify(signatures).includes(brief.name))
      assert.deepEqual(signatures[0].signals,['foeJumps'])
      return technique({op:'watchRef',id:signatures[0].id,at:0,duration:7,shape:'star',a:3,b:0})
    }
    return engine.generate(input,report,run,catalog)
  })
  const first=await api('google',{login:'Um'})
  const result=(await api('generate',brief,first.cookie)).json
  assert.equal(result.remaining,3)
  assert.equal(result.mechanics.bar2,'nova')
  assert.equal(result.usage.calls,2)
  assert.equal(result.design.bar2.steps[0].a,2)
  const second=await api('google',{login:'Dois'})
  const copy=(await api('generate',{...brief,name:'Lume',bar2:'Outro efeito no terceiro pulo'},second.cookie)).json
  assert.equal(copy.mechanics.bar2,'reutilizada')
  assert.equal(copy.usage.calls,1)
  assert.equal(creations,3)
  assert.equal(copy.design.bar2.steps[0].a,3)
  assert.equal(copy.design.bar2.steps[0].code,result.design.bar2.steps[0].code)
  assert.equal(api.db.prepare('SELECT count(*) n FROM mechanic').get().n,1)
  assert.equal(api.db.prepare('SELECT uses FROM mechanic').get().uses,2)
  assert.ok(!JSON.stringify((await api('catalog')).json).includes('foeJumps'))
  for(const [preview,threshold] of [[result,2],[copy,3]]){
    const id=Briga.roster.length
    Briga.roster.push(Briga.fromDesign({id,design:preview.design,name:'Verificação',city:'Teste'}))
    try{
      const f=new Briga.Fight(id,0,'training'),[p,b]=f.players
      p.meter=2*Briga.BAR
      f.start(0,Briga.roster[id].moves[3])
      for(let i=1;i<=threshold;i++){
        b.vy=8.2
        for(let j=0;j<105;j++)f.step(Briga.STEP)
        assert.equal(b.hp,i===threshold?115:160)
      }
    }finally{Briga.roster.pop()}
  }
  await api('confirm',{token:copy.token},second.cookie)
  api.db.exec('DELETE FROM mechanic')
  const sheet=(await api('catalog')).json.fighters[0].design
  assert.equal(sheet.bar2.steps[0].a,3)
  require('../server/playtest.cjs')(sheet)
})
test('Uma regra inválida ou recusada não contamina a biblioteca nem aceita uma referência falsa',async t=>{
  const api=await local(t,async()=>technique({...observer,code:'fire=0'}))
  const {cookie}=await api('google',{login:'Negado'})
  await api('generate',brief,cookie,422)
  assert.equal(rules.select(api.db,brief).length,0)
  const missing=technique({op:'watchRef',id:'desconhecida'}).design
  assert.throws(()=>rules.resolve(missing,[]),/desconhecida/)
  const replacement=technique({op:'watchRef',id:'x',code:'fire=1'}).design
  assert.throws(()=>rules.resolve(replacement,[{id:'x',...observer}]),/Redefinição/)
  const moderated=await local(t,async()=>technique({...observer,a:2,code:'fire=foeJumps>=argA'}))
  const session=await moderated('google',{login:'Filtro'})
  const draft=(await moderated('generate',{...brief,bar2:'cocô'},session.cookie)).json
  assert.equal(draft.design.bar2.steps[0].op,'refuse')
  assert.equal(rules.select(moderated.db,brief).length,0)
})
