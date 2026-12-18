// Slot 1 is included with the account. Extra slots require a server-side grant.
// Keep the public character ID stable for tower results and power ratings.
const {transaction,validate}=require('./auth.cjs')
const slotColumn='slot INTEGER NOT NULL DEFAULT 1 CHECK(slot BETWEEN 1 AND 6)'
const child=(table,fields)=>`account INTEGER NOT NULL,${fields},${slotColumn},PRIMARY KEY(account,slot),
  FOREIGN KEY(account,slot) REFERENCES ${table}(account,slot) ON DELETE CASCADE`
const own=fields=>`account INTEGER NOT NULL REFERENCES account(id),${fields},${slotColumn},PRIMARY KEY(account,slot)`
const entry='entry INTEGER NOT NULL REFERENCES prompt_history(id) ON DELETE CASCADE'
const tables={
  character:`id INTEGER PRIMARY KEY,owner INTEGER REFERENCES account(id),name TEXT COLLATE NOCASE UNIQUE,city TEXT,design TEXT,${slotColumn},UNIQUE(owner,slot)`,
  draft:own('body TEXT NOT NULL'),
  creator_usage:own('calls INTEGER NOT NULL CHECK(calls>=0)'),
  photo_style:own('calls INTEGER NOT NULL DEFAULT 0,preview TEXT'),
  revision:child('draft','base TEXT NOT NULL,body TEXT NOT NULL'),
  draft_history:child('draft',entry),
  revision_history:child('revision',entry)
}
function setup(db){
  const columns=table=>db.prepare('PRAGMA table_info('+table+')').all().map(c=>c.name)
  // Rebuild the single-key tables once, inside a transaction. Older records
  // inherit slot 1, including draft links to their private review entries.
  const migrate=columns('character').length&&!columns('character').includes('slot')
  if(migrate)db.exec('PRAGMA foreign_keys=OFF')
  try{
    transaction(db,()=>{
      for(const [table,def] of Object.entries(tables)){
        const fields=columns(table)
        if(!fields.length)db.exec('CREATE TABLE '+table+'('+def+')')
        else if(!fields.includes('slot')){
          if(!migrate)throw Error('Banco de vagas incompleto')
          const names=fields.join(',')
          db.exec(`CREATE TABLE next_${table}(${def});
            INSERT INTO next_${table}(${names}) SELECT ${names} FROM ${table};
            DROP TABLE ${table};
            ALTER TABLE next_${table} RENAME TO ${table};`)
        }
      }
      db.exec(`CREATE TABLE IF NOT EXISTS fighter_grant(
        account INTEGER PRIMARY KEY REFERENCES account(id),extra INTEGER NOT NULL CHECK(extra BETWEEN 1 AND 5),
        source TEXT NOT NULL CHECK(source='courtesy'),created_at INTEGER NOT NULL);
        INSERT OR IGNORE INTO creator_usage(account,slot,calls) SELECT account,slot,1 FROM draft;`)
      if(migrate&&db.prepare('PRAGMA foreign_key_check').get())throw Error('Referências inconsistentes na migração de vagas')
    })
  }finally{if(migrate)db.exec('PRAGMA foreign_keys=ON')}
}
function capacity(db,account){
  return 1+(db.prepare('SELECT extra FROM fighter_grant WHERE account=?').get(account)?.extra??0)
}
// Administrative only. A repeat of the same grant cannot add another pack.
function courtesy(db,account,extra){
  validate(Number.isInteger(extra)&&extra>=1&&extra<=5,'Pacote de vagas inválido.')
  validate(db.prepare('SELECT 1 FROM google_identity WHERE account=?').get(account),'Conta sem Google verificado.')
  db.prepare(`INSERT INTO fighter_grant(account,extra,source,created_at) VALUES(?,?,'courtesy',?)
    ON CONFLICT(account) DO UPDATE SET extra=excluded.extra,created_at=excluded.created_at
    WHERE fighter_grant.extra<excluded.extra`).run(account,extra,Date.now())
  return capacity(db,account)
}
function list(db,id,total){
  const fighter=db.prepare('SELECT id FROM character WHERE owner=? AND slot=?')
  const preview=db.prepare('SELECT body FROM draft WHERE account=? AND slot=?')
  return Array.from({length:total},(_,i)=>{
    const number=i+1,character=fighter.get(id,number)?.id
    const draft=!character&&preview.get(id,number)
    return {number,character,...(draft?{draft:JSON.parse(draft.body).brief.name}:{})}
  })
}
module.exports={setup,capacity,courtesy,list}
