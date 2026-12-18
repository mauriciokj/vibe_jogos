const {randomBytes,createHash,scrypt,timingSafeEqual}=require('node:crypto')
const {promisify}=require('node:util')
const hash=promisify(scrypt)
const projectId='fir-d4471'
const daySeconds=24*60*60
const rememberSeconds=90*daySeconds
const idleMs=30*daySeconds*1000
const random=()=>randomBytes(24).toString('hex')
const digest=value=>createHash('sha256').update(value).digest('hex')
const validate=(pass,message,status=400)=>{if(!pass)throw Object.assign(Error(message),{status})}
function transaction(db,fn){
  db.exec('BEGIN IMMEDIATE')
  try{
    const value=fn()
    db.exec('COMMIT')
    return value
  }catch(error){db.exec('ROLLBACK');throw error}
}
function setup(db){
  db.exec(`
    CREATE TABLE IF NOT EXISTS google_identity(
      account INTEGER PRIMARY KEY REFERENCES account(id), uid TEXT NOT NULL UNIQUE, subject_hash TEXT NOT NULL UNIQUE, revision INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS google_redeemed(token_hash TEXT PRIMARY KEY,expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS google_session(token TEXT PRIMARY KEY REFERENCES session(token) ON DELETE CASCADE);
    CREATE TABLE IF NOT EXISTS remembered_session(
      token TEXT PRIMARY KEY REFERENCES google_session(token) ON DELETE CASCADE,
      valid_until INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS session_account ON session(account);`)
}
let auth
async function verify(idToken){
  if(process.env.FIREBASE_AUTH_EMULATOR_HOST)throw Error('Emulador de login desativado')
  if(!auth){
    const {initializeApp}=require('firebase-admin/app')
    const {getAuth}=require('firebase-admin/auth')
    auth=getAuth(initializeApp({projectId},'briga-de-rua'))
  }
  return auth.verifyIdToken(idToken)
}
function accounts(db,verifyToken=verify,production=false){
  const stmt=sql=>db.prepare(sql)
  const attempts=[]
  const find=session=>stmt(`SELECT account.id,login, google_session.token IS NOT NULL AS verified
    FROM session JOIN account ON account.id=session.account LEFT JOIN google_session USING(token)
    WHERE session.token=? AND expires>?`).get(session,Date.now())
  // Only explicitly persistent game sessions slide. Keep the same opaque ID
  // so an open creator's ticket stays valid. Never extend the absolute limit.
  function touch(session){
    const now=Date.now()
    stmt(`UPDATE session AS s SET expires=min(r.valid_until,?)
      FROM remembered_session AS r
      WHERE s.token=? AND s.token=r.token AND s.expires>? AND s.expires<r.valid_until
        AND s.expires<?`).run(now+idleMs,session,now,now+idleMs-60000)
  }
  function openSession(session,account,verified,expires,validUntil){
    const token=random()
    stmt('DELETE FROM session WHERE expires<=? OR token=?').run(Date.now(),session)
    const key=digest(token)
    stmt('INSERT INTO session VALUES (?,?,?)').run(key,account,expires)
    if(verified)stmt('INSERT INTO google_session VALUES (?)').run(key)
    if(validUntil)stmt('INSERT INTO remembered_session(token,valid_until) VALUES (?,?)').run(key,validUntil)
    return token
  }
  const cookie=(res,token,ttl)=>res.setHeader('Set-Cookie',(production?'__Host-briga_session='+token+'; Secure; Path=/':'briga_session='+token+'; Path=/api/briga')+'; HttpOnly; SameSite=Strict'+(ttl==null?'':'; Max-Age='+ttl))
  async function signIn(op,session,input,res){
    if(op==='logout'){
      stmt('DELETE FROM session WHERE token=?').run(session)
      cookie(res,'',0)
      return {ok:true}
    }
    validate(op!=='register','Use o Google para criar uma conta.',403)
    while(attempts.length&&attempts[0]<Date.now()-60000)attempts.shift()
    validate(attempts.length<15,'Muitas tentativas. Aguarde um minuto.',429)
    attempts.push(Date.now())
    if(op==='login'){
      // Existing local accounts can only view their data or opt into linking.
      const login=String(input.login||'').trim().toLowerCase()
      validate(/^[a-z0-9_.-]{3,24}$/.test(login),'Confira o apelido da conta local.')
      validate(typeof input.password==='string'&&input.password.length>=8&&input.password.length<=128,'Confira a senha da conta local.')
      const account=stmt('SELECT * FROM account WHERE login=?').get(login)
      const secret=await hash(input.password,account?.salt??random(),64)
      const token=transaction(db,()=>{
        validate(account&&account.secret.length===secret.length&&timingSafeEqual(account.secret,secret)&&!stmt('SELECT 1 FROM google_identity WHERE account=?').get(account.id),
          'Confira o apelido e a senha. Se já vinculou sua conta, entre com Google.',401)
        return openSession(session,account.id,false,Date.now()+900000)
      })
      cookie(res,token,900)
      return {ok:true}
    }
    const {idToken,remember=true}=input
    validate(typeof remember==='boolean','Escolha se deseja manter a sessão.')
    const invalid='Entre novamente com uma conta Google verificada.'
    validate(typeof idToken==='string'&&idToken.length>0&&idToken.length<=10000,invalid,401)
    let claims
    try{claims=await verifyToken(idToken)}catch(e){
      if(e.code?.startsWith('auth/')||e.code==='app/invalid-credential')validate(false,invalid,401)
      validate(false,'Não foi possível validar o login Google agora. Tente de novo.',503)
    }
    const now=Date.now()
    const subject=claims?.firebase?.identities?.['google.com']?.[0]
    validate(claims?.firebase?.sign_in_provider==='google.com'&&claims.email_verified===true&&
      typeof claims.uid==='string'&&claims.uid&&typeof subject==='string'&&subject&&
      Number.isSafeInteger(claims.auth_time)&&Math.abs(claims.auth_time*1000-now)<=300000&&
      Number.isSafeInteger(claims.exp)&&claims.exp*1000>now,invalid,401)
    const subjectHash=digest(subject)
    // A fresh Firebase ID token authenticates the exchange only. The browser
    // gets a server-revocable game cookie, never a persistent Firebase token.
    const shortTTL=Math.min(3600,Math.floor((claims.exp*1000-now)/1000))
    validate(shortTTL>0,invalid,401)
    const ttl=remember?rememberSeconds:shortTTL
    const token=transaction(db,()=>{
      stmt('DELETE FROM google_redeemed WHERE expires<=?').run(now)
      validate(stmt('INSERT OR IGNORE INTO google_redeemed VALUES (?,?)').run(digest(idToken),claims.exp*1000).changes,invalid,401)
      const existing=stmt('SELECT * FROM google_identity WHERE uid=? OR subject_hash=?').get(claims.uid,subjectHash)
      if(existing)validate(existing.uid===claims.uid&&existing.subject_hash===subjectHash,'Não foi possível validar esta identidade.',403)
      const local=find(session)
      let id
      if(op==='link-google'){
        validate(local&&!local.verified,'Entre primeiro na sua conta local.',401)
        id=local.id
        if(existing){
          // A player may have opened Google first. Only an unused account created
          // by that login can be replaced. Never merge two histories or quotas.
          const empty=stmt(`SELECT 1 FROM account WHERE id=? AND login LIKE 'google:%'
            AND NOT EXISTS(SELECT 1 FROM character WHERE owner=account.id)
            AND NOT EXISTS(SELECT 1 FROM creator_usage WHERE creator_usage.account=account.id)
            AND NOT EXISTS(SELECT 1 FROM fighter_grant WHERE fighter_grant.account=account.id)
            AND NOT EXISTS(SELECT 1 FROM photo_style WHERE photo_style.account=account.id)
            AND NOT EXISTS(SELECT 1 FROM draft WHERE draft.account=account.id)`).get(existing.account)
          validate(empty&&!existing.revision,'Este Google já tem uma conta em uso no jogo.',409)
          stmt('DELETE FROM session WHERE account=?').run(existing.account)
          stmt('UPDATE google_identity SET account=? WHERE account=?').run(id,existing.account)
          stmt('DELETE FROM account WHERE id=?').run(existing.account)
        }
        stmt('DELETE FROM session WHERE account=?').run(id)
        stmt("UPDATE account SET secret=X'',salt='' WHERE id=?").run(id)
      }else if(existing){
        id=existing.account
      }else{
        id=stmt("INSERT INTO account(login,salt,secret) VALUES (?,'',X'')").run('google:'+random().slice(0,10)).lastInsertRowid
      }
      if(!existing)stmt('INSERT INTO google_identity(account,uid,subject_hash) VALUES (?,?,?)').run(id,claims.uid,subjectHash)
      const limit=now+ttl*1000
      return openSession(session,id,true,remember?now+idleMs:limit,remember?limit:null)
    })
    cookie(res,token,remember?ttl:null)
    return {ok:true}
  }
  return {find,signIn,touch}
}
module.exports={setup,accounts,transaction,random,digest,validate}
