// Local creator for Briga de Rua. Bind only to loopback. No project-wide file server.
const {DatabaseSync}=require('node:sqlite')
const {createServer}=require('node:http')
const auth=require('./auth.cjs')
const {random,digest,validate,transaction}=auth
const history=require('./history.cjs')
const beta=require('./beta.cjs')
const library=require('./library.cjs')
const {join,resolve}=require('node:path')
const {homedir}=require('node:os')
const {mkdirSync,readFileSync}=require('node:fs')
const ai=require('./ai.cjs')
const playtest=require('./playtest.cjs')
const content=require('./content.cjs')
const photo=require('./photo.cjs')
const slots=require('./slots.cjs')
const maxCalls=4 // First preview, then up to three edits per account.
const originals=require('../combat.js').roster.map(f=>f.name)
const base='/games/briga-de-rua/'
const game=resolve(__dirname,'..')
const types={html:'text/html',js:'text/javascript',css:'text/css',woff2:'font/woff2',png:'image/png',webp:'image/webp'}
const publicFields='id,name,city,design'
function openStore(file){
  const db=new DatabaseSync(file)
  db.exec(`
    PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS account(id INTEGER PRIMARY KEY,login TEXT NOT NULL UNIQUE,salt TEXT NOT NULL,secret BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS session(token TEXT PRIMARY KEY,account INTEGER REFERENCES account(id),expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS run(id TEXT PRIMARY KEY,fighter INTEGER NOT NULL,stage INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS victory(run TEXT REFERENCES run(id),enemy INTEGER NOT NULL,PRIMARY KEY(run,enemy));`)
  auth.setup(db)
  beta.setup(db)
  slots.setup(db)
  history.setup(db)
  library.setup(db)
  return db
}
function clean(data){
  const result={}
  for(const key of ['name','city','appearance','simple1','simple2','bar1','bar2','arena']){
    const s=data[key]?.trim?.().normalize('NFC')
    validate(s&&s.length<=(key==='name'?16:key==='city'?32:480),'Complete todos os campos dentro dos limites.')
    if(key==='name')validate(/^[\p{L}\p{N}][\p{L}\p{M}\p{N} .’'•-]*$/u.test(s),'Use letras, números, espaços ou hífen no nome.')
    if(key==='city')validate(/^[\p{L}\p{N}][\p{L}\p{M}\p{N} .’'•,()/-]*$/u.test(s),'Confira a cidade. Você pode usar Recife/PE, por exemplo.')
    result[key]=s
  }
  return result
}
// Only this public browser setting may leave the server. Never serialize the
// environment. Production uses the service environment, local dev an ignored file.
function firebaseKey(production){
  if(production||process.env.BRIGA_FIREBASE_WEB_KEY)return process.env.BRIGA_FIREBASE_WEB_KEY
  try{
    const env=readFileSync(join(__dirname,'.env.firebase'),'utf8')
    return require('node:util').parseEnv(env).BRIGA_FIREBASE_WEB_KEY
  }catch(error){if(error.code!=='ENOENT')throw error}
}
function create({db,generate,production=false,vision=production?undefined:ai.localCLI,allow=[],cooldown=3000,verifyToken,webKey=firebaseKey(production)}){
  if(!production&&!generate)generate=(input,report,catalog)=>ai.generate(input,report,undefined,catalog)
  const accounts=auth.accounts(db,verifyToken,production)
  const limit=beta.limiter()
  const stmt=sql=>db.prepare(sql)
  const list=()=>stmt('SELECT '+publicFields+' FROM character ORDER BY id').all().map(row=>({...row,design:JSON.parse(row.design)}))
  const stats=()=>stmt('SELECT fighter, count(DISTINCT run.id) AS uses, count(victory.enemy) AS wins FROM run LEFT JOIN victory ON run.id=victory.run GROUP BY fighter').all()
  const owner=(id,position)=>stmt('SELECT id FROM character WHERE owner=? AND slot=?').get(id,position)?.id
  const valid=id=>Number.isSafeInteger(id)&&id>=0&&(id<6||!!stmt('SELECT 1 FROM character WHERE id=?').get(id))
  function requireFreeName(candidate){
    const names=originals.concat(stmt('SELECT name FROM character').all().map(row=>row.name))
    validate(!names.some(name=>name.localeCompare(candidate,'pt-BR',{sensitivity:'base'})===0),'Nome em uso. Escolha outro.',409)
  }
  // A new generator may offer a parallel preview for an existing private draft.
  // Both are tied to its token and discarded on edit or registration.
  function previews(uid,position){
    const row=stmt('SELECT body FROM draft WHERE account=? AND slot=?').get(uid,position)
    if(!row)return {}
    const draft=JSON.parse(row.body)
    const other=stmt('SELECT body FROM revision WHERE account=? AND slot=? AND base=?').get(uid,position,draft.token)
    if(!other)return {draft:{...draft,remaining:remaining(uid,position)}}
    return {draft:{brief:draft.brief,...JSON.parse(other.body),remaining:remaining(uid,position)},previous:{...draft,remaining:remaining(uid,position)}}
  }
  const remaining=(uid,position)=>Math.max(0,maxCalls-(stmt('SELECT calls FROM creator_usage WHERE account=? AND slot=?').get(uid,position)?.calls||0))
  const pending=new Set()
  let lastGeneration=0
  let queue=Promise.resolve()
  function queued(fn){
    const next=queue.then(fn)
    queue=next.catch(()=>{})
    return next
  }
  async function api(req,res,op,input){
    const source=req.headers['x-briga-ip']||req.socket.remoteAddress
    if(production){
      limit('all:'+source,150)
      if(['google','tower','generate','photo','confirm','ratings'].includes(op))limit(op+':'+source,op==='google'?10:40)
      if(['login','link-google','register'].includes(op))validate(false,'Entre com Google.',403)
    }
    if(op==='firebase'){
      validate(/^AIza[\w-]{35}$/.test(webKey||''),'Login Google indisponível.',503)
      return {apiKey:webKey}
    }
    if(op==='suggestion'){
      limit('feedback:'+source,4,600000)
      return beta.suggest(db,input)
    }
    const pattern=production?/(?:^|; *)__Host-briga_session=([a-f0-9]{48})(?:;|$)/:/(?:^|; *)briga_session=([a-f0-9]{48})(?:;|$)/
    const session=digest((req.headers.cookie||'').match(pattern)?.[1]||'')
    const user=accounts.find(session)
    const slotRequest=['catalog','photo','generate','ratings','confirm'].includes(op)
    const total=slotRequest&&user?.verified?slots.capacity(db,user.id):1
    const requested=slotRequest&&user?.verified?req.headers['x-briga-slot']??'1':'1'
    validate(/^[1-6]$/.test(requested)&&Number(requested)<=total,'Essa vaga não está liberada para esta conta.',403)
    // The public ranking polls every 20 seconds, even in an idle tab.
    // Only game visits, creator actions and tower activity renew the login.
    if(user?.verified&&(slotRequest||op==='tower'))accounts.touch(session)
    const position=Number(requested),log=history.history(db,position)
    const ticket=()=>user?.verified?log.ticket(user.id,session):undefined
    if(op==='catalog'){
      if(production)beta.visitor(req,res)
      const access=production?{beta:true,generationOnline:!!generate,creatorEnabled:!!generate&&beta.allowed(db,user,allow)}:{}
      const visual=vision&&user?.verified&&(!production||access.creatorEnabled)?photo.state(db,user.id,position):{}
      const personal=user?{...previews(user.id,position),mine:owner(user.id,position),remaining:remaining(user.id,position),
        ...(total>1?{slot:position,slots:slots.list(db,user.id,total)}:{})}:{}
      return {...access,...visual,...personal,login:user?.login,verified:!!user?.verified,ticket:ticket(),fighters:list(),stats:stats()}
    }
    if(op==='ranking')return stats()
    if(op==='tower'){
      const {run,fighter,enemy}=input
      validate(typeof run==='string'&&/^[a-f0-9-]{36}$/.test(run)&&valid(fighter),'Torre inválida.')
      if(production){
        const ids=[0,1,2,3,4,5,...stmt('SELECT id FROM character').all().map(row=>row.id)]
        beta.record(db,beta.visitor(req,res),input,ids)
        return stats()
      }
      if(enemy===undefined)stmt('INSERT OR IGNORE INTO run(id,fighter) VALUES (?,?)').run(run,fighter)
      else{
        validate(valid(enemy)&&enemy!==fighter&&stmt('SELECT fighter FROM run WHERE id=?').get(run)?.fighter===fighter,'Duelo inválido.')
        stmt('INSERT OR IGNORE INTO victory(run,enemy) VALUES (?,?)').run(run,enemy)
      }
      return stats()
    }
    if(['google','link-google','register','login','logout'].includes(op))return accounts.signIn(op,session,input,res)
    validate(op==='generate'||op==='photo'||op==='confirm'||op==='ratings','Rota não encontrada.',404)
    validate(user?.verified,op==='ratings'?'Entre com Google para avaliar seus poderes.':'Entre com Google para criar seu personagem.',401)
    const uid=user.id
    if(op==='ratings'){
      const {token,character,ratings}=input
      validate((token===undefined)!==(character===undefined),'Indique uma prévia ou um lutador registrado.')
      if(character!==undefined){
        validate(Number.isSafeInteger(character),'Lutador inválido.')
        const saved=stmt('SELECT design FROM character WHERE id=? AND owner=? AND slot=?').get(character,uid,position)
        validate(saved,'Reabra seu personagem para avaliar.',409)
        return log.ratings(uid,{character,design:JSON.parse(saved.design)},ratings)
      }
      const {draft,previous}=previews(uid,position)
      const selected=previous&&token===previous.token?previous:draft
      validate(selected&&token===selected.token,'Prévia desatualizada. Reabra o criador.',409)
      return log.ratings(uid,{token,design:selected.design,alternate:previous&&selected===draft},ratings)
    }
    if(production){
      validate(beta.allowed(db,user,allow),'A criação está restrita às contas convidadas na beta.',403)
      if(op==='generate')validate(generate,'O criador está temporariamente indisponível.',503)
    }
    if(op==='photo'){
      validate(vision&&(!production||generate),'Análise de foto indisponível.',503)
      validate(input.ticket===ticket(),'Reabra o criador e tente novamente.',409)
      validate(!pending.has(uid)&&pending.size<(production?3:1),'O criador está ocupado. Aguarde um instante.',429)
      pending.add(uid)
      try{return await queued(()=>photo.analyze(db,uid,input,vision,position))}finally{pending.delete(uid)}
    }
    validate(owner(uid,position)===undefined,'Esta vaga já tem um lutador.',409)
    if(op==='generate'){
      const {draft:current,previous}=previews(uid,position)
      const prior=previous&&input.preview===previous.token?previous:current
      const selected=photo.resolveLook(db,uid,input,prior,position)
      const requested=clean(input)
      requireFreeName(requested.name)
      validate(input.ticket===ticket(),'Envio desatualizado. Reabra o criador.',409)
      let prepared
      try{prepared=content.prepare(requested,prior)}catch(error){
        if(error.status!==422)throw error
        log.reserve(uid,session,input.ticket,requested,null,maxCalls,error.message)
        throw Object.assign(error,{remaining:remaining(uid,position),ticket:ticket()})
      }
      const {brief,blocked}=prepared
      if(prior&&!selected?.changed&&prior.photoToken===selected?.token&&Object.keys(brief).every(k=>brief[k]===prior.brief[k])){
        return {...prior,remaining:remaining(uid,position),unchanged:true,ticket:ticket()}
      }
      if(!remaining(uid,position))throw Object.assign(Error('Limite de três edições atingido.'),{status:429,remaining:0})
      validate(!pending.has(uid)&&pending.size<(production?3:1)&&(production||Date.now()-lastGeneration>=cooldown),
        'O criador está ocupado. Aguarde um instante.',429)
      const entry=log.reserve(uid,session,input.ticket,requested,brief,maxCalls)
      pending.add(uid);lastGeneration=Date.now()
      const metadata={blocked}
      try{
        const {design,usage,model}=structuredClone(await queued(()=>generate({...brief},info=>Object.assign(metadata,info),library.select(db,brief))))
        Object.assign(metadata,{usage,model})
        ai.check(design)
        content.finish(design,brief,blocked,prior,prior?.photoToken!==selected?.token)
        if(selected)Object.assign(design,selected.look)
        ai.check(design)
        playtest(design)
        validate(!owner(uid,position),'Esta vaga já tem um lutador.',409)
        const draft={token:random(),brief,design,usage,model,...(selected?{photoToken:selected.token}:{})}
        log.save(entry,uid,draft,content.slots.filter(k=>content.refused(design[k])))
        return {...draft,remaining:remaining(uid,position),ticket:ticket()}
      }catch(error){
        log.fail(entry,uid,metadata,error)
        const failure=error.status?error:Object.assign(Error('A geração não terminou. Confira a conexão e tente novamente.'),{status:503})
        throw Object.assign(failure,{remaining:remaining(uid,position),ticket:ticket()})
      }finally{pending.delete(uid)}
    }
    if(op==='confirm'){
      const {draft,previous}=previews(uid,position)
      validate(draft&&!pending.has(uid),'Gere a prévia antes de registrar.',409)
      const {token,brief,design}=previous&&input.token===previous.token?previous:draft
      validate(token===input.token,'Prévia desatualizada. Reabra o criador.',409)
      ai.check(design)
      requireFreeName(brief.name)
      return transaction(db,()=>{
        const result=stmt('INSERT OR IGNORE INTO character(id,owner,slot,name,city,design) SELECT COALESCE(MAX(id),5)+1,?,?,?,?,? FROM character')
          .run(uid,position,brief.name,brief.city,JSON.stringify(design))
        validate(result.changes,'Nome em uso ou personagem já cadastrado.',409)
        log.registered(uid,result.lastInsertRowid,previous&&input.token===draft.token,token)
        return {id:result.lastInsertRowid}
      })
    }
  }
  function originFor(req){
    const trusted=production?req.headers.host===beta.host&&req.headers['x-forwarded-proto']==='https':
      ['127.0.0.1','localhost'].some(host=>req.headers.host===host+':'+req.socket.localPort)
    return trusted?(production?'https://':'http://')+req.headers.host:null
  }
  const server=createServer(async(req,res)=>{
    try{
      const origin=originFor(req)
      validate(origin,'Endereço inválido.',403)
      const pathname=new URL(req.url,'http://127.0.0.1').pathname
      res.setHeader('X-Content-Type-Options','nosniff')
      res.setHeader('Cache-Control','no-store')
      res.setHeader('Cross-Origin-Resource-Policy','same-origin')
      res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' https://www.gstatic.com/firebasejs/12.8.0/ https://apis.google.com; connect-src 'self' "+origin.replace(/^http/,'ws')+" https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com; frame-src https://fir-d4471.firebaseapp.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'")
      if(pathname==='/health'&&req.method==='GET'){
        res.setHeader('Content-Type','application/json')
        return res.end(JSON.stringify({ok:stmt('SELECT 1 ok').get().ok===1,version:beta.version}))
      }
      if(pathname==='/'){res.writeHead(302,{Location:base+new URL(req.url,origin).search});return res.end()}
      if(pathname.startsWith('/api/briga/')){
        const op=pathname.split('/').pop()
        validate(pathname==='/api/briga/'+op,'Rota não encontrada.',404)
        const read=op==='catalog'||op==='ranking'||op==='firebase'
        validate(read?req.method==='GET':req.method==='POST'&&req.headers.origin===origin&&req.headers['content-type']==='application/json','Pedido inválido.',403)
        let body=''
        if(!read){
          req.setEncoding('utf8')
          for await(const chunk of req){body+=chunk;validate(body.length<(op==='photo'?53000:12000),'Pedido muito longo.',413)}
        }
        let data
        try{data=JSON.parse(body||'{}')}catch{validate(false,'Dados inválidos.')}
        validate(data&&typeof data==='object','Dados inválidos.')
        const answer=await api(req,res,op,data)
        res.setHeader('Content-Type','application/json; charset=utf-8')
        return res.end(JSON.stringify(answer))
      }
      const common=['/games/river-raid-3d/vendor/three.min.js']
      const file=pathname===base?'index.html':pathname.slice(base.length)
      const local=pathname.startsWith(base)&&/^(?:index\.html|[a-z-]+\.(?:js|css)|assets\/[a-z0-9-]+\.(?:webp|woff2|png))$/.test(file)
      validate(req.method==='GET'&&(local||common.includes(pathname)),'Não encontrado.',404)
      const content=readFileSync(local?join(game,file):join(game,'../..',pathname))
      res.setHeader('Content-Type',types[pathname===base?'html':pathname.split('.').pop()])
      res.end(content)
    }catch(e){
      res.writeHead(e.status||500,{'Content-Type':'application/json; charset=utf-8'})
      res.end(JSON.stringify({ticket:e.ticket,remaining:e.remaining,photoRemaining:e.photoRemaining,error:e.status?e.message:'Não foi possível processar o pedido.'}))
    }
  })
  require('./online.cjs').attach(server,req=>{
    const host=originFor(req)
    if(production&&host){
      try{limit('duel:'+ (req.headers['x-briga-ip']||req.socket.remoteAddress),30)}
      catch{return null}
    }
    return host
  },id=>{
    const row=stmt('SELECT '+publicFields+' FROM character WHERE id=?').get(id)
    return row&&{...row,design:JSON.parse(row.design)}
  })
  return server
}
if(require.main===module){
  process.umask(0o077)
  const production=process.env.NODE_ENV==='production'
  if(production&&!process.env.BRIGA_STORE)throw Error('Configure BRIGA_STORE para produção.')
  const path=process.env.BRIGA_STORE||join(homedir(),'Library','Application Support','Briga de Rua')
  mkdirSync(path,{recursive:true,mode:0o700})
  const db=openStore(join(path,'local.sqlite'))
  setInterval(()=>history.prune(db),3600000).unref()
  const port=Number(process.env.BRIGA_PORT||5191)
  const allow=(process.env.BRIGA_BETA_UID_HASHES||'').split(',').filter(Boolean)
  const generate=production&&process.env.BRIGA_AI_ENABLED==='1'?require('./provider.cjs').generator(db):undefined
  const vision=generate?require('./provider.cjs').transport(db,process.env.OPENAI_API_KEY):undefined
  create({db,production,allow,generate,vision}).listen(port,'127.0.0.1',()=>console.log('Briga de Rua em 127.0.0.1:'+port))
}
module.exports={create,openStore,clean}
