const test=require('node:test')
const assert=require('node:assert/strict')
const {scryptSync}=require('node:crypto')
const {once}=require('node:events')
const {create,openStore}=require('../server/start.cjs')
async function setup(t){
  const db=openStore(':memory:')
  const verifyToken=async token=>{
    if(token==='invalid')throw Object.assign(Error('not signed'),{code:'auth/invalid-id-token'})
    const uid=token.split(':')[0],now=Math.floor(Date.now()/1000)
    return {uid,auth_time:now-(uid==='stale'?500:0),exp:uid==='expired'?now-10:now+3600,email_verified:uid!=='unverified',
      firebase:{sign_in_provider:uid==='other'?'password':'google.com',identities:{'google.com':[uid==='duplicate'?'alpha':uid]}}}
  }
  const app=create({db,verifyToken,generate:async()=>{throw Error('Unexpected AI request')}})
  app.listen(0,'127.0.0.1')
  await once(app,'listening')
  t.after(()=>{app.close();db.close()})
  const origin='http://127.0.0.1:'+app.address().port
  async function api(op,body,cookie='',status=200,from=origin){
    const r=await fetch(origin+'/api/briga/'+op,{method:body?'POST':'GET',
      headers:{origin:from,cookie,'Content-Type':'application/json'},body:JSON.stringify(body)})
    const json=await r.json(),header=r.headers.get('set-cookie')
    assert.equal(r.status,status,op+' '+JSON.stringify(json))
    return {json,header,cookie:header?.split(';')[0]}
  }
  return {api,db}
}
test('Só um token Google verificado e recente estabelece a sessão, sem aceitar reenvio ou UID declarado',async t=>{
  const {api,db}=await setup(t)
  await api('register',{login:'teste',password:'senha de teste'},'',403)
  await api('google',{uid:'alpha',email_verified:true},'',401)
  await api('google',{idToken:'alpha'},'',403,'https://outro.example')
  for(const idToken of ['invalid','other','expired','stale','unverified'])await api('google',{idToken},'',401)
  assert.equal(db.prepare('SELECT count(*) n FROM account').get().n,0)
  const {cookie,header}=await api('google',{idToken:'alpha',uid:'beta'})
  assert.match(header,/HttpOnly; SameSite=Strict; Max-Age=3\d{3}/)
  await api('google',{idToken:'alpha'},'',401)
  await api('google',{idToken:'duplicate'},'',403)
  const {json}=await api('catalog',undefined,cookie)
  assert.equal(json.verified,true)
  assert.ok(json.ticket)
  assert.equal(db.prepare('SELECT uid FROM google_identity').get().uid,'alpha')
  assert.equal((await api('catalog')).json.ticket,undefined)
  db.prepare('UPDATE session SET expires=0').run()
  await api('generate',{uid:'alpha',ticket:json.ticket},cookie,401)
})
test('Vincular a conta local preserva os dados e a cota, encerra sessões antigas e desativa a senha',async t=>{
  const {api,db}=await setup(t)
  const login={login:'legado',password:'exemplo descartável'}
  db.prepare('INSERT INTO account VALUES(1,?,?,?)').run(login.login,'salt',scryptSync(login.password,'salt',64))
  db.exec("INSERT INTO creator_usage(account,calls) VALUES(1,3); INSERT INTO character(id,owner,name,city,design) VALUES(6,1,'Teste','Recife','{}')")
  await api('link-google',{idToken:'alpha'},'',401)
  const a=await api('login',login)
  const b=await api('login',login)
  await api('generate',{},a.cookie,401)
  await api('confirm',{},a.cookie,401)
  const linked=await api('link-google',{idToken:'alpha'},a.cookie)
  for(const {cookie} of [a,b])assert.equal((await api('catalog',undefined,cookie)).json.login,undefined)
  const {json}=await api('catalog',undefined,linked.cookie)
  assert.equal(json.verified,true)
  assert.equal(json.mine,6)
  assert.equal(json.remaining,1)
  await api('login',login,'',401)
  await api('logout',{},linked.cookie)
  const back=await api('google',{idToken:'alpha:again'})
  assert.equal((await api('catalog',undefined,back.cookie)).json.mine,6)
})

test('Abrir o Google antes da vinculação não impede recuperar a conta local, mas duas contas em uso não se misturam',async t=>{
  const {api,db}=await setup(t)
  const login={login:'pampa',password:'senha de teste'}
  db.prepare('INSERT INTO account VALUES(1,?,?,?)').run(login.login,'salt',scryptSync(login.password,'salt',64))
  const fresh=await api('google',{idToken:'alpha:1'})
  const active=await api('google',{idToken:'beta:1'})
  db.exec('INSERT INTO creator_usage(account,calls) VALUES(3,1)')
  const old=await api('login',login)
  await api('link-google',{idToken:'beta:2'},old.cookie,409)
  assert.equal((await api('catalog',undefined,active.cookie)).json.remaining,3)
  const linked=await api('link-google',{idToken:'alpha:2'},old.cookie)
  assert.equal((await api('catalog',undefined,linked.cookie)).json.login,'pampa')
  assert.equal((await api('catalog',undefined,fresh.cookie)).json.verified,false)
})
