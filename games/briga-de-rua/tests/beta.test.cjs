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

async function site(t,generate,webKey=null){
  const db=openStore(':memory:')
  const app=create({db,webKey,production:true,allow:[digest('owner')],generate,verifyToken:async uid=>{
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
