// Private review log. No HTTP read route. Retention never resets an account's quota.
const {createHmac}=require('node:crypto')
const {validate,transaction,digest}=require('./auth.cjs')
const {slots}=require('./content.cjs')
const days=90
function prune(db){
  const cutoff=Date.now()-days*86400000
  db.prepare('DELETE FROM suggestion WHERE created_at<?').run(cutoff)
  db.prepare('DELETE FROM tower_progress WHERE last_at<?').run(Date.now()-86400000)
  db.prepare('DELETE FROM power_rating WHERE updated_at<?').run(cutoff)
  db.prepare('DELETE FROM prompt_history WHERE created_at<?').run(cutoff)
}
function setup(db){
  db.exec(`
    CREATE TABLE IF NOT EXISTS prompt_history(
      id INTEGER PRIMARY KEY AUTOINCREMENT, account INTEGER NOT NULL REFERENCES account(id),
      created_at INTEGER NOT NULL, finished_at INTEGER, requested TEXT NOT NULL, sent TEXT,
      status TEXT NOT NULL CHECK(status IN ('pending','filtered','rejected','failed','ready')),
      blocked TEXT NOT NULL DEFAULT '[]', reason TEXT, model TEXT, usage TEXT, result TEXT,
      charged INTEGER NOT NULL DEFAULT 0, character_id INTEGER REFERENCES character(id),
      review TEXT NOT NULL DEFAULT 'pendente' CHECK(review IN ('pendente','ok','ajustar')), reviewed_at INTEGER);
    CREATE INDEX IF NOT EXISTS prompt_time ON prompt_history(created_at);
    CREATE INDEX IF NOT EXISTS prompt_account ON prompt_history(account,created_at);
    CREATE TABLE IF NOT EXISTS revision_history(account INTEGER PRIMARY KEY REFERENCES revision(account) ON DELETE CASCADE,
      entry INTEGER NOT NULL REFERENCES prompt_history(id) ON DELETE CASCADE);
    CREATE TABLE IF NOT EXISTS draft_history(account INTEGER PRIMARY KEY REFERENCES draft(account) ON DELETE CASCADE,
      entry INTEGER NOT NULL REFERENCES prompt_history(id) ON DELETE CASCADE);
    CREATE TABLE IF NOT EXISTS power_rating(
      account INTEGER NOT NULL REFERENCES account(id), version TEXT NOT NULL,
      slot TEXT NOT NULL CHECK(slot IN ('simple1','simple2','bar1','bar2')), move_name TEXT NOT NULL,
      entry INTEGER REFERENCES prompt_history(id) ON DELETE SET NULL,
      score INTEGER NOT NULL CHECK(score BETWEEN 1 AND 5), note TEXT NOT NULL CHECK(length(note)<=280),
      updated_at INTEGER NOT NULL, PRIMARY KEY(account,version,slot));
    CREATE INDEX IF NOT EXISTS rating_entry ON power_rating(entry);`)
  prune(db)
}
function history(db){
  const stmt=sql=>db.prepare(sql)
  function ticket(account,session){
    const {revision}=stmt('SELECT revision FROM google_identity WHERE account=?').get(account)
    return createHmac('sha256',session).update(account+'-'+revision).digest('hex')
  }
  function reserve(account,session,provided,requested,sent,limit,reason){
    return transaction(db,()=>{
      validate(provided===ticket(account,session),'Envio desatualizado. Reabra o criador.',409)
      const now=Date.now()
      const recent=stmt('SELECT count(*) AS n FROM prompt_history WHERE account=? AND created_at>?').get(account,now-60000)
      validate(recent.n<10,'Muitas tentativas. Aguarde um minuto.',429)
      if(sent){
        const reserved=stmt(`INSERT INTO creator_usage(account,calls) VALUES (?,1)
          ON CONFLICT(account) DO UPDATE SET calls=calls+1 WHERE calls<? RETURNING calls`).get(account,limit)
        validate(reserved,'Limite de três edições atingido.',429)
      }
      const entry=stmt(`INSERT INTO prompt_history(account,created_at,requested,sent,status,reason,finished_at,charged)
        VALUES (?,?,?,?,?,?,?,?)`).run(account,now,JSON.stringify(requested),sent?JSON.stringify(sent):null,
          sent?'pending':'filtered',reason??null,sent?null:now,sent?1:0).lastInsertRowid
      stmt('UPDATE google_identity SET revision=revision+1 WHERE account=?').run(account)
      return entry
    })
  }
  function finish(entry,{status,blocked=[],model,usage,design,reason}){
    stmt(`UPDATE prompt_history SET status=?,finished_at=?,blocked=?,model=?,usage=?,result=?,reason=?,charged=? WHERE id=?`)
      .run(status,Date.now(),JSON.stringify(blocked),model??null,usage?JSON.stringify(usage):null,
        design?JSON.stringify(design):null,reason??null,status==='failed'?0:1,entry)
  }
  function save(entry,account,draft,blocked){
    transaction(db,()=>{
      const badges=require('./library.cjs').publish(db,draft.design)
      if(Object.keys(badges).length)draft.mechanics=badges
      stmt('INSERT OR REPLACE INTO draft VALUES (?,?)').run(account,JSON.stringify(draft))
      stmt('INSERT INTO draft_history VALUES (?,?)').run(account,entry)
      finish(entry,{...draft,status:'ready',blocked})
    })
  }
  function fail(entry,account,metadata,error){
    const charged=error.status===422
    transaction(db,()=>{
      if(!charged)stmt('UPDATE creator_usage SET calls=calls-1 WHERE account=?').run(account)
      finish(entry,{...metadata,status:charged?'rejected':'failed',reason:charged?error.message:'Falha técnica'})
    })
  }
  function draftEntry(account,alternate){
    const source=alternate?'revision_history':'draft_history'
    return stmt('SELECT entry FROM '+source+' WHERE account=?').get(account)?.entry??null
  }
  // A parallel preview can have a different prompt even when the move names match.
  // Keep its identity independent of the review log, which expires after 90 days.
  function ratings(account,{token,character,design,alternate},changes){
    const version=token?'d:'+digest(token):'c:'+character
    if(changes!==undefined){
      validate(changes&&typeof changes==='object'&&!Array.isArray(changes)&&Object.keys(changes).length,'Escolha um poder para avaliar.')
      transaction(db,()=>{
        const entry=token?draftEntry(account,alternate):
          stmt('SELECT id FROM prompt_history WHERE account=? AND character_id=?').get(account,character)?.id??null
        const save=stmt(`INSERT INTO power_rating(account,version,slot,move_name,entry,score,note,updated_at)
          VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(account,version,slot) DO UPDATE SET
          score=excluded.score,note=excluded.note,updated_at=excluded.updated_at`)
        for(const [slot,value] of Object.entries(changes)){
          validate(slots.includes(slot),'Poder inválido.')
          if(value===null){
            stmt('DELETE FROM power_rating WHERE account=? AND version=? AND slot=?').run(account,version,slot)
            continue
          }
          const {score,note=''}=value
          validate(Number.isInteger(score)&&score>=1&&score<=5,'Escolha de 1 a 5 estrelas.')
          validate(typeof note==='string'&&note.length<=280,'Use até 280 caracteres por comentário.')
          save.run(account,version,slot,design[slot].name,entry,score,note.trim(),Date.now())
        }
      })
    }
    const rows=stmt('SELECT slot,score,note FROM power_rating WHERE account=? AND version=? AND updated_at>=?')
      .all(account,version,Date.now()-days*86400000)
    return {ratings:Object.fromEntries(rows.map(({slot,score,note})=>[slot,{score,note}]))}
  }
  function registered(account,id,alternate,token){
    stmt('UPDATE prompt_history SET character_id=? WHERE id=?').run(id,draftEntry(account,alternate))
    stmt('UPDATE power_rating SET version=? WHERE account=? AND version=?').run('c:'+id,account,'d:'+digest(token))
    stmt('DELETE FROM draft WHERE account=?').run(account)
  }
  return {ticket,reserve,save,fail,registered,ratings}
}
module.exports={setup,history,prune,days}
