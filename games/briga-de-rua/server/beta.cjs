const {validate,digest,random,transaction}=require('./auth.cjs')
const host='brigaderua.flowofdevelopment.com'
const version='2.12.2'
const categories=['ideia','problema','equilibrio','criador']

function setup(db){
  db.exec(`CREATE TABLE IF NOT EXISTS suggestion(
    id INTEGER PRIMARY KEY AUTOINCREMENT, created_at INTEGER NOT NULL, category TEXT NOT NULL,
    body TEXT NOT NULL, version TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS suggestion_time ON suggestion(created_at);
    CREATE TABLE IF NOT EXISTS tower_progress(
      run TEXT PRIMARY KEY REFERENCES run(id), owner_hash TEXT NOT NULL, ladder TEXT NOT NULL, last_at INTEGER NOT NULL);`)
}
function suggest(db,{category,message}){
  validate(categories.includes(category),'Selecione o assunto.')
  validate(typeof message==='string'&&message.trim().length>=5&&message.length<=900&&!message.includes('\0'),
    'Escreva de 5 a 900 caracteres.')
  const body=message.trim().normalize('NFC')
  const now=Date.now()
  const recent=db.prepare('SELECT count(*) AS n FROM suggestion WHERE created_at>?').get(now-3600000)
  validate(recent.n<180,'Muitas sugestões nesta hora. Tente novamente mais tarde.',429)
  db.prepare('INSERT INTO suggestion(created_at,category,body,version) VALUES(?,?,?,?)').run(now,category,body,version)
  return {ok:true}
}
// One process behind Caddy. Only Caddy sets the client address. Never persist it.
function limiter(){
  const clients=new Map()
  return (key,limit,ttl=60000)=>{
    const now=Date.now()
    let current=clients.get(key)
    if(!current||current.until<=now){
      if(clients.size>=8192){
        for(const [k,v] of clients)if(v.until<=now)clients.delete(k)
        validate(clients.size<8192,'Aguarde e tente novamente.',429)
      }
      current={until:now+ttl,count:0}
      clients.set(key,current)
    }
    validate(++current.count<=limit,'Muitos envios. Aguarde um pouco antes de tentar novamente.',429)
  }
}
function allowed(db,user,allow){
  if(!user?.verified)return false
  const identity=db.prepare('SELECT uid FROM google_identity WHERE account=?').get(user.id)
  return !!identity&&allow.includes(digest(identity.uid))
}
function visitor(req,res){
  let token=req.headers.cookie?.match(/(?:^|; *)__Host-briga_tower=([a-f0-9]{48})(?:;|$)/)?.[1]
  if(!token){
    token=random()
    res.setHeader('Set-Cookie','__Host-briga_tower='+token+'; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400')
  }
  return digest(token)
}
// Require the same browser and ladder throughout a tower. Results are still
// simulated on the client, so this is not a substitute for authoritative combat.
function record(db,owner,{run,fighter,enemy,ladder},ids){
  const now=Date.now()
  transaction(db,()=>{
    const prev=db.prepare('SELECT p.*,r.fighter,r.stage FROM tower_progress p JOIN run r ON r.id=p.run WHERE p.run=?').get(run)
    if(!prev){
      const opponents=ids.filter(id=>id!==fighter)
      validate(enemy===undefined&&Array.isArray(ladder)&&ladder.length===opponents.length&&
        new Set(ladder).size===ladder.length&&ladder.every(id=>opponents.includes(id)),'Atualize a seleção da torre.')
      validate(db.prepare('INSERT OR IGNORE INTO run(id,fighter) VALUES(?,?)').run(run,fighter).changes,'Torre expirada.')
      db.prepare('INSERT INTO tower_progress VALUES(?,?,?,?)').run(run,owner,JSON.stringify(ladder),now)
      return
    }
    validate(prev.owner_hash===owner&&prev.fighter===fighter&&now-prev.last_at<86400000,'Torre expirada.',409)
    if(enemy===undefined||db.prepare('SELECT 1 FROM victory WHERE run=? AND enemy=?').get(run,enemy))return
    validate(JSON.parse(prev.ladder)[prev.stage]===enemy&&now-prev.last_at>=3000,'Etapa da torre inválida.')
    db.prepare('INSERT INTO victory VALUES(?,?)').run(run,enemy)
    db.prepare('UPDATE run SET stage=stage+1 WHERE id=?').run(run)
    db.prepare('UPDATE tower_progress SET last_at=? WHERE run=?').run(now,run)
  })
}
module.exports={host,version,setup,suggest,allowed,limiter,visitor,record}
