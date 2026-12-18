const test=require('node:test')
const assert=require('node:assert/strict')
const {once}=require('node:events')
const http=require('node:http')
const {randomUUID}=require('node:crypto')
const {create,openStore}=require('../server/start.cjs')
const {review}=require('../server/review.cjs')
const {prune}=require('../server/history.cjs')
const {host}=require('../server/beta.cjs')
const {digest}=require('../server/auth.cjs')
const {generator,receipt,ceiling,hold}=require('../server/provider.cjs')

async function site(t,generate,webKey=null,vision){
  const db=openStore(':memory:')
  const app=create({db,webKey,vision,production:true,allow:[digest('owner')],generate,verifyToken:async token=>{
    const uid=token.split(':')[0]
    const now=Math.floor(Date.now()/1000)
    return {uid,auth_time:now,exp:now+3600,email_verified:true,
      firebase:{sign_in_provider:'google.com',identities:{'google.com':[uid]}}}
  }})
  app.listen(0,'127.0.0.1')
  await once(app,'listening')
  t.after(()=>{app.close();db.close()})
  const call=(op,body,status=200,headers={})=>new Promise((resolve,reject)=>{
    const req=http.request({hostname:'127.0.0.1',port:app.address().port,path:op.startsWith('/')?op:'/api/briga/'+op,
      method:body?'POST':'GET',headers:{Host:host,'x-forwarded-proto':'https',origin:'https://'+host,'Content-Type':'application/json',...headers}},res=>{
      let raw=''
      res.on('data',b=>raw+=b)
      res.on('end',()=>{
        try{
          assert.equal(res.statusCode,status,op+' '+raw.slice(0,80))
          const cookie=res.headers['set-cookie']?.[0]
          resolve({json:JSON.parse(raw||'{}'),cookie,session:{cookie:cookie?.split(';')[0]}})
        }catch(e){reject(e)}
      })
    })
    req.on('error',reject)
    req.end(body?JSON.stringify(body):undefined)
  })
  return {db,call}
}
test('A configuração web do Firebase expõe somente a chave pública do jogo',async t=>{
  const key='AIza'+'x'.repeat(35)
  const {call}=await site(t,undefined,key)
  assert.deepEqual((await call('firebase')).json,{apiKey:key})
  await call('firebase',{},403)
  await call('/games/briga-de-rua/server/.env.firebase',null,404)
  for(const invalid of [null,'chave-de-outro-serviço']){
    const bad=await site(t,undefined,invalid)
    const msg=await bad.call('firebase',null,503)
    assert.deepEqual(msg.json,{error:'Login Google indisponível.'})
  }
})
test('Beta HTTPS recusa outras origens e só aceita criadores convidados com o serviço ativo',async t=>{
  const {call}=await site(t,async()=>{throw Error('never')})
  await call('catalog',null,403,{host:'example.org'})
  await call('catalog',null,403,{'x-forwarded-proto':'http'})
  await call('suggestion',{},403,{origin:'https://example.org'})
  await call('/games/briga-de-rua/server/start.cjs',null,404)
  await call('generate',{},401)
  const guest=await call('google',{idToken:'guest'})
  assert.match(guest.cookie,/__Host-briga_session=.*; Secure; Path=\/; HttpOnly; SameSite=Strict/)
  await call('generate',{},403,guest.session)
  const owner=await call('google',{idToken:'owner'})
  assert.equal((await call('catalog',null,200,owner.session)).json.creatorEnabled,true)
  const disabled=await site(t)
  const auth=await disabled.call('google',{idToken:'owner'})
  await disabled.call('generate',{},503,auth.session)
  assert.equal((await disabled.call('catalog',null,200,auth.session)).json.creatorEnabled,false)
})
test('Sugestão de visitante é privada, limitada e expira',async t=>{
  const {call,db}=await site(t)
  const input={category:'ideia',message:'  Trocar a cor da luva  '}
  await call('suggestion',{...input,message:'oi'},400)
  await call('suggestion',{...input,category:'outro'},400)
  await call('suggestion',input)
  const row=review(db,['sugestoes']).sugestoes[0]
  assert.equal(row.mensagem,input.message.trim())
  assert.equal(row.assunto,'ideia')
  assert.doesNotMatch(JSON.stringify((await call('catalog')).json),/luva/)
  await call('sugestoes',{},404)
  await call('suggestion',input)
  await call('suggestion',input,429)
  db.exec('UPDATE suggestion SET created_at=0')
  prune(db)
  assert.equal(review(db,['sugestoes']).sugestoes.length,0)
})
test('A torre exige o navegador que iniciou a partida e etapas em ordem',async t=>{
  const {call,db}=await site(t)
  const {session}=await call('catalog')
  const run={run:randomUUID(),fighter:0,ladder:[1,2,3,4,5]}
  await call('tower',run,200,session)
  await call('tower',{...run,enemy:1},409)
  await call('tower',{...run,enemy:1},400,session)
  db.exec('UPDATE tower_progress SET last_at=last_at-3500')
  await call('tower',{...run,enemy:2},400,session)
  await call('tower',{...run,enemy:1},200,session)
  await call('tower',{...run,enemy:1},200,session)
  assert.deepEqual((await call('ranking')).json,[{fighter:0,uses:1,wins:1}])
})
test('Ranking geral soma entradas e duelos de visitantes e contas em navegadores distintos',async t=>{
  const {call,db}=await site(t)
  const first=(await call('catalog')).session
  const second=(await call('catalog')).session
  const login=(await call('google',{idToken:'guest'})).session
  assert.notEqual(first.cookie,second.cookie)
  const logged={cookie:second.cookie+'; '+login.cookie}
  const entries=[
    {run:randomUUID(),fighter:3,ladder:[0,1,2,4,5]},
    {run:randomUUID(),fighter:3,ladder:[1,0,2,4,5]},
    {run:randomUUID(),fighter:0,ladder:[3,1,2,4,5]}
  ]
  for(const [i,session] of [first,logged,second].entries()){
    const entry=entries[i]
    await call('tower',entry,200,session)
    await call('tower',entry,200,session)
    if(i===2)continue
    for(const enemy of entry.ladder.slice(0,i+1)){
      db.prepare('UPDATE tower_progress SET last_at=last_at-3500 WHERE run=?').run(entry.run)
      const result={run:entry.run,fighter:entry.fighter,enemy}
      await call('tower',result,200,session)
      await call('tower',result,200,session)
    }
  }
  const expected=[{fighter:0,uses:1,wins:0},{fighter:3,uses:2,wins:3}]
  for(const session of [first,logged,{}]){
    assert.deepEqual((await call('catalog',null,200,session)).json.stats,expected)
    assert.deepEqual((await call('ranking',null,200,session)).json,expected)
  }
})
test('Custo inclui leitura e gravação de cache e a correção automática. Trava persiste sem retorno',async t=>{
  const db=openStore(':memory:')
  t.after(()=>db.close())
  const usage={input_tokens:1000,output_tokens:200,input_tokens_details:{cached_tokens:200,cache_write_tokens:200,
    cache_write_tokens_details:{ttl_30m_tokens:150,ttl_12h_tokens:50}}}
  assert.equal(receipt(usage).nanoUSD,193250)
  assert.throws(()=>receipt({}))
  let calls=0
  const generate=generator(db,'mock',async(url,options)=>{
    calls++
    const request=JSON.parse(options.body)
    assert.equal(request.store,false)
    assert.equal(request.text.format.strict,true)
    assert.equal(request.model,'gpt-6-luna')
    return Response.json({model:request.model,status:'completed',usage,output:[{type:'message',content:[{type:'output_text',text:'{}'}]}]})
  })
  await assert.rejects(generate({},()=>{},[]),{status:422})
  assert.equal(calls,2)
  const sum=()=>db.prepare('SELECT SUM(nano_usd) AS used FROM beta_spending').get().used
  assert.equal(sum(),386500)
  const failed=generator(db,'mock',async()=>{throw Error('indisponível')})
  await assert.rejects(failed({},()=>{},[]))
  assert.equal(sum(),hold+386500)
  db.prepare('UPDATE beta_spending SET nano_usd=? WHERE id=1').run(ceiling-hold-193250)
  prune(db)
  await assert.rejects(generate({},()=>{},[]),{status:429})
  assert.equal(calls,2)
  assert.equal(sum(),ceiling)
})

const photo=require('../server/photo.cjs')
const giro=require('../guests.js').find(g=>g.key==='giro').design
const look=Object.fromEntries(Object.keys(photo.schema.properties.look.properties).map(k=>[k,giro[k]]))
// Only exercise the bounded JPEG header here. No real images or paid services.
function frame(width=128){
  const data=Buffer.alloc(180)
  Buffer.from('ffd8ffc00011080080008003012200021101031101ffda0008','hex').copy(data)
  data.writeUInt16BE(width,9)
  data.writeUInt16BE(0xffd9,178)
  return 'data:image/jpeg;base64,'+data.toString('base64')
}
test('Foto privada exige convite, valida o tamanho e usa cota separada da ficha',async t=>{
  let calls=0
  const image=frame()
  const {call,db}=await site(t,async()=>({design:giro,model:'test'}),null,async(prompt,schema,report,url)=>{
    calls++
    assert.equal(url,image)
    assert.equal(schema,photo.schema)
    assert.ok(!prompt.includes(image))
    const {framing}=JSON.parse(prompt.split('\n').at(-1))
    return {model:'test',answer:JSON.stringify({framing:framing==='auto'?'inteiro':framing,look})}
  })
  await call('photo',{image},401)
  const guest=await call('google',{idToken:'guest'})
  await call('photo',{image},403,guest.session)
  const {session}=await call('google',{idToken:'owner'})
  const state=async()=>(await call('catalog',null,200,session)).json
  const {ticket,remaining}=await state()
  const req=(body,status=200)=>call('photo',{image,ticket,...body},status,session)
  await req({ticket:'invalid'},409)
  await req({framing:'invalida'},400)
  await req({image:'https://example.org/pic.jpg'},400)
  await req({image:frame(9000)},400)
  await req({image:'x'.repeat(53500)},413)
  assert.equal(calls,0)
  for(const framing of ['auto','rosto','meio','inteiro']){
    const {json}=await req({framing,notes:'uniforme turquesa de teste'})
    assert.equal(json.photoStyle.framing,framing==='auto'?'inteiro':framing)
    assert.equal(json.photoRemaining,4-calls)
    assert.deepEqual(json.photoStyle.look,look)
    assert.ok(!JSON.stringify(json).includes(image))
  }
  await req({},429)
  assert.equal(calls,4)
  assert.equal((await state()).remaining,remaining)
  const saved=db.prepare('SELECT preview FROM photo_style').get().preview
  assert.doesNotMatch(saved,/data:image|uniforme turquesa/)
  for(const headers of [{},guest.session]){
    const other=(await call('catalog',null,200,headers)).json
    assert.ok(!('photoStyle' in other))
  }
})
test('Ajustes da prévia entram na ficha, treinar outro visual preserva o registro',async t=>{
  const brief={name:'Volta',city:'Salvador',appearance:'Luta livre',arena:'Barra',
    simple1:'Disco',simple2:'Dois chutes',bar1:'Teleporte',bar2:'Onda'}
  const {call}=await site(t,async input=>{
    assert.deepEqual(input,brief)
    return {design:require('../guests.js').find(g=>g.key==='rendeira').design,model:'test'}
  },null,async()=>({model:'test',answer:JSON.stringify({framing:'rosto',look})}))
  const {session}=await call('google',{idToken:'owner'})
  const {ticket}=(await call('catalog',null,200,session)).json
  const take=async ticket=>(await call('photo',{image:frame(),ticket},200,session)).json.photoStyle.token
  const expired=await take(ticket),photoToken=await take(ticket)
  await call('generate',{...brief,ticket,photoToken:expired},409,session)
  await call('generate',{...brief,ticket,photoToken,adjust:{shape:'invalid'}},400,session)
  const input={...brief,ticket,photoToken,adjust:{shape:'quadrado',glasses:'retangular'}}
  const {json}=await call('generate',input,200,session)
  assert.deepEqual(json.design.details,{...look.details,...input.adjust})
  assert.equal(json.design.shirt,look.shirt)
  const duplicate=await call('generate',{...input,ticket:json.ticket},200,session)
  assert.equal(duplicate.json.unchanged,true)
  await call('confirm',{token:json.token},200,session)
  const previous=(await call('catalog')).json
  assert.equal(previous.fighters.length,1)
  assert.deepEqual(previous.fighters[0].design,json.design)
  assert.ok(!JSON.stringify(previous).includes(photoToken))
  await take((await call('catalog',null,200,session)).json.ticket)
  await call('generate',input,409,session)
  const next=(await call('catalog')).json
  assert.deepEqual(previous.fighters,next.fighters)
  assert.deepEqual(previous.stats,next.stats)
})
test('Falha técnica devolve a análise, recusa preserva a prévia aprovada',async t=>{
  let mode='rosto'
  const {call}=await site(t,async()=>{},null,async()=>{
    if(mode==='erro')throw Error('falha interna')
    return {model:'test',answer:JSON.stringify({framing:mode,look})}
  })
  const {session}=await call('google',{idToken:'owner'})
  const state=async()=>(await call('catalog',null,200,session)).json
  const {ticket}=await state()
  const send=async status=>(await call('photo',{ticket,image:frame()},status,session)).json
  const {photoStyle}=await send(200)
  mode='erro'
  assert.equal((await send(503)).photoRemaining,3)
  mode='invalida'
  assert.equal((await send(422)).photoRemaining,2)
  assert.deepEqual((await state()).photoStyle,photoStyle)
})
test('A visão usa o mesmo teto do jogo e não grava a imagem no extrato',async t=>{
  const db=openStore(':memory:')
  t.after(()=>db.close())
  let calls=0
  const vision=require('../server/provider.cjs').transport(db,'mock',async(url,opts)=>{
    calls++
    const body=JSON.parse(opts.body)
    assert.equal(body.store,false)
    assert.equal(body.input[0].content[1].image_url,frame())
    assert.equal(body.input[0].content[1].type,'input_image')
    return Response.json({model:body.model,status:'completed',usage:{input_tokens:200,output_tokens:100},
      output:[{type:'message',content:[{type:'output_text',text:'{}'}]}]})
  })
  const run=()=>vision('Visual',photo.schema,()=>{},frame())
  await run()
  const row=db.prepare('SELECT * FROM beta_spending').get()
  assert.equal(row.nano_usd,70000)
  assert.doesNotMatch(row.usage,/data:image/)
  db.prepare('UPDATE beta_spending SET nano_usd=?').run(ceiling)
  await assert.rejects(run(),{status:429})
  assert.equal(calls,1)
})

test('Conta convidada com lutador e sem edições mantém o treino por foto ao trocar de Google',async t=>{
  const vision=async()=>({model:'test',answer:JSON.stringify({framing:'inteiro',look})})
  const {db,call}=await site(t,async()=>{throw Error('Geração indevida')},null,vision)
  const first=await call('google',{idToken:'owner'})
  const uid=db.prepare('SELECT account FROM google_identity WHERE uid=?').get('owner').account
  db.prepare('INSERT INTO character(id,owner,name,city,design) VALUES(6,?,?,?,?)').run(uid,'Titular','Salvador',JSON.stringify(giro))
  db.prepare('INSERT INTO creator_usage(account,calls) VALUES(?,4)').run(uid)
  const catalog=async s=>(await call('catalog',null,200,s)).json
  const guest=await call('google',{idToken:'guest'},200,first.session)
  const other=await catalog(guest.session)
  assert.equal(other.creatorEnabled,false)
  assert.equal(other.photoRemaining,undefined)
  await call('photo',{ticket:other.ticket,image:frame()},403,guest.session)
  const {session}=await call('google',{idToken:'owner:second-login'},200,guest.session)
  const before=await catalog(session)
  assert.equal(before.mine,6)
  assert.equal(before.remaining,0)
  assert.equal(before.photoRemaining,4)
  await call('photo',{ticket:before.ticket,image:frame()},200,session)
  const after=await catalog(session)
  assert.equal(after.photoRemaining,3)
  assert.equal(after.remaining,0)
  assert.deepEqual(after.fighters,before.fighters)
  assert.deepEqual(after.stats,before.stats)
  assert.equal((await catalog(guest.session)).photoStyle,undefined)
})

test('Cortesia libera cinco vagas extras só ao titular, com limites e prévias independentes',async t=>{
  const slots=require('../server/slots.cjs')
  const {call,db}=await site(t,async()=>({design:giro,model:'test'}),null,
    async()=>({model:'test',answer:JSON.stringify({framing:'inteiro',look})}))
  const {session}=await call('google',{idToken:'owner'})
  const other=(await call('google',{idToken:'other'})).session
  const uid=db.prepare("SELECT account FROM google_identity WHERE uid='owner'").get().account
  const headers=(n,cookie=session)=>({...cookie,'x-briga-slot':String(n)})
  const catalog=async n=>(await call('catalog',null,200,headers(n))).json
  const brief={city:'Salvador',appearance:'Luta livre',arena:'Barra',simple1:'Disco',simple2:'Dois chutes',bar1:'Teleporte',bar2:'Onda'}
  const create=async(n,name,opts={})=>(await call('generate',{...brief,name,ticket:(await catalog(n)).ticket,...opts},200,headers(n))).json
  const save=async(n,draft)=>(await call('confirm',{token:draft.token},200,headers(n))).json.id
  const original=await save(1,await create(1,'Original'))
  assert.equal((await catalog(1)).slots,undefined)
  await call('catalog',null,403,headers(2))
  await call('generate',{...brief,name:'Fora',extra:5,ticket:(await catalog(1)).ticket},403,headers(2))
  for(let i=0;i<2;i++)assert.equal(slots.courtesy(db,uid,5),6)
  for(const n of [0,7,'1.5','-2','2e0'])await call('catalog',null,403,headers(n))
  await call('catalog',null,403,headers(2,other))
  const second=await catalog(2)
  assert.equal(second.remaining,4)
  assert.equal(second.photoRemaining,4)
  assert.equal(second.slots.length,6)
  assert.equal(second.slots[0].character,original)
  await call('generate',{...brief,name:'Troca',ticket:second.ticket},409,headers(3))
  const {photoStyle}= (await call('photo',{ticket:second.ticket,image:frame()},200,headers(2))).json
  const {token:photoToken}=photoStyle
  await call('generate',{...brief,name:'Teste',ticket:(await catalog(3)).ticket,photoToken},409,headers(3))
  const a=await create(2,'Dois',{photoToken})
  const b=await create(3,'Três')
  assert.equal((await catalog(2)).draft.token,a.token)
  assert.equal((await catalog(3)).photoRemaining,4)
  assert.equal((await catalog(2)).photoRemaining,3)
  await call('confirm',{token:a.token},409,headers(3))
  await call('ratings',{token:a.token},409,headers(3))
  const ratings={simple1:{score:5,note:'Teste'}}
  await call('ratings',{token:a.token,ratings},200,headers(2))
  const id=await save(2,a)
  assert.equal((await catalog(3)).draft.token,b.token)
  assert.deepEqual((await call('ratings',{character:id},200,headers(2))).json.ratings,ratings)
  await call('ratings',{character:id},409,headers(1))
  await save(3,b)
  for(let n=4;n<=6;n++)await save(n,await create(n,'Lutador '+n))
  const final=await catalog(1)
  assert.equal(final.mine,original)
  assert.equal(final.fighters.length,6)
  assert.equal(new Set(final.slots.map(s=>s.character)).size,6)
  assert.equal(final.slots.filter(s=>s.draft).length,0)
  const shared=(await call('catalog')).json
  assert.deepEqual(shared.fighters,final.fighters)
  assert.ok(!('slots' in shared))
  assert.equal(shared.fighters.some(f=>'owner' in f||'slot' in f),false)
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[])
})
test('A migração preserva IDs, saldo, vínculos de prévia e histórico da torre',t=>{
  const {DatabaseSync}=require('node:sqlite')
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  db.exec(`
    PRAGMA foreign_keys=ON;
    CREATE TABLE account(id INTEGER PRIMARY KEY);
    CREATE TABLE character(id INTEGER PRIMARY KEY,owner INTEGER UNIQUE REFERENCES account(id),name TEXT,city TEXT,design TEXT);
    CREATE TABLE photo_style(account INTEGER PRIMARY KEY,calls INTEGER,preview TEXT);
    CREATE TABLE creator_usage(account INTEGER PRIMARY KEY,calls INTEGER);
    CREATE TABLE draft(account INTEGER PRIMARY KEY,body TEXT);
    CREATE TABLE revision(account INTEGER PRIMARY KEY REFERENCES draft(account),base TEXT,body TEXT);
    CREATE TABLE prompt_history(id INTEGER PRIMARY KEY,character_id INTEGER REFERENCES character(id));
    CREATE TABLE draft_history(account INTEGER PRIMARY KEY REFERENCES draft(account),entry INTEGER REFERENCES prompt_history(id));
    CREATE TABLE revision_history(account INTEGER PRIMARY KEY REFERENCES revision(account),entry INTEGER REFERENCES prompt_history(id));
    CREATE TABLE run(id TEXT PRIMARY KEY,fighter INTEGER,stage INTEGER);
    INSERT INTO account VALUES(1),(2);
    INSERT INTO character VALUES(6,1,'Original','Recife','{}');
    INSERT INTO run VALUES('abc',6,2);
    INSERT INTO photo_style VALUES(1,2,'{}');
    INSERT INTO creator_usage VALUES(1,3),(2,2);
    INSERT INTO prompt_history VALUES(1,6),(2,NULL),(3,NULL);
    INSERT INTO draft VALUES(2,'{}');
    INSERT INTO revision VALUES(2,'base','{}');
    INSERT INTO draft_history VALUES(2,2);
    INSERT INTO revision_history VALUES(2,3);`)
  const slots=require('../server/slots.cjs')
  slots.setup(db)
  slots.setup(db)
  assert.equal(db.prepare('PRAGMA foreign_keys').get().foreign_keys,1)
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[])
  assert.deepEqual({...db.prepare('SELECT c.slot,c.name,r.stage FROM character c JOIN run r ON c.id=r.fighter').get()},{slot:1,name:'Original',stage:2})
  assert.equal(db.prepare('SELECT calls FROM creator_usage WHERE account=2 AND slot=1').get().calls,2)
  assert.equal(photo.state(db,1,1).photoRemaining,2)
  assert.equal(photo.state(db,1,2).photoRemaining,4)
  assert.equal(db.prepare('SELECT entry FROM revision_history WHERE slot=1').get().entry,3)
  db.exec("INSERT INTO draft(account,slot,body) VALUES(2,2,'{}'); DELETE FROM draft WHERE slot=2")
  assert.equal(db.prepare('SELECT entry FROM draft_history WHERE slot=1').get().entry,2)
  assert.throws(()=>db.exec("INSERT INTO character(id,owner,slot,name) VALUES(7,1,1,'Duplicado')"))
})
