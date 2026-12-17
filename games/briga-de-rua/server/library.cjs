// Versioned mechanical rules only. Player identities, prompts, art and attacks
// belong to other tables. Each sheet embeds the exact version it tested.
const {createHash}=require('node:crypto')
const {slots,restricted}=require('./content.cjs')
const version=1
const kinds=['watch','pattern']
function setup(db){
  db.exec(`CREATE TABLE IF NOT EXISTS mechanic(
    id TEXT PRIMARY KEY, version INTEGER NOT NULL, kind TEXT NOT NULL,
    label TEXT NOT NULL, param_a TEXT NOT NULL, param_b TEXT NOT NULL,
    code TEXT NOT NULL, created_at INTEGER NOT NULL, uses INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS mechanic_version ON mechanic(version);`)
}
function key(step){
  const program=step.code.replace(/\s+/g,'').replace(/;+$/,'')
  return createHash('sha256').update([version,step.op,program].join('|')).digest('hex').slice(0,20)
}
// Lift a single numeric threshold into a parameter without changing the first
// user's behavior. Never guess which literal to bind in a complex program.
function parameterize(s){
  if(s.op!=='watch'||typeof s.code!=='string'||typeof s.paramA!=='string'||s.paramB!=='nenhum'||
    s.a!==0||s.b!==0||/\barg[AB]\b/.test(s.code))return
  const statements=s.code.split(';')
  const outputs=statements.filter(line=>/^\s*fire\s*=(?!=)/.test(line))
  if(outputs.length!==1)return
  const expression=outputs[0]
  const tests=[...expression.matchAll(/\b([a-zA-Z][a-zA-Z0-9]*)\s*(>=|<=|==|>|<)\s*(\d+(?:\.\d+)?)(?=\s*(?:&&|\|\||\)|$))/g)]
    .filter(match=>Number(match[3])>0&&Number(match[3])<=10)
  if(tests.length!==1)return
  const [match]=tests
  const label=expression.slice(0,match.index+match[0].length-match[3].length)
  s.a=Number(match[3])
  if(s.paramA==='nenhum')s.paramA='limite'
  statements[statements.indexOf(expression)]=label+'argA'+expression.slice(label.length+match[3].length)
  s.code=statements.join(';')
}
function testParameters(s,rule){
  for(const id of ['A','B']){
    const name='arg'+id
    const declared=s['param'+id]!=='nenhum'
    if(!declared&&!new RegExp('\\b'+name+'\\b').test(s.code))continue
    if(!declared)throw Error('Parâmetro sem nome')
    // Run the same signal sequence with different argument values, with
    // separate registers. A declaration that never changes an output is unsafe to reuse.
    let changed=false
    const initial={argA:s.a,argB:s.b}
    const samples=[initial[name],0,1,3,6,10,-1].map(value=>({value,mem:Object.create(null)}))
    for(let n=0;n<=120&&!changed;n++){
      const count=n%11,u=n/120
      const v={...initial,t:s.duration*u,dt:1/120,u,sx:.3,sy:0,ex:1.6+u,ey:0,tx:1.6,ty:0,
        distance:1+7*u,leftEdge:-4.85,rightEdge:4.85,health:160-n,enemyHealth:120,
        selfAir:n%2,selfGuard:n%2,selfLow:n%2,selfAttack:n%2,guarding:n%2,low:n%2,jumping:n%2,attacking:n%2,
        taken:count,dealt:count,blocks:count,foeBlocks:count,jumps:count,foeJumps:count,hits:count,totalHits:count}
      const results=samples.map(({value,mem})=>JSON.stringify(rule.tick({...v,[name]:value},mem,(_,seconds)=>seconds)))
      changed=results.some(result=>result!==results[0])
    }
    if(!changed)throw Error('Parâmetro sem efeito')
  }
}
function validate(step){
  if(!/^[\p{L}][\p{L} 0-9-]{1,27}$/u.test(step.label)||[step.label,step.paramA,step.paramB].some(restricted))
    throw Error('Descrição inválida para a biblioteca')
}
// Resolve only server-selected IDs. Never let a reference redefine its rule.
function resolve(design,definitions){
  const allowed=new Map(definitions.map(d=>[d.id,d]))
  for(const slot of slots){
    const steps=design[slot]?.steps
    if(!Array.isArray(steps))continue
    for(const [i,s] of steps.entries()){
      if(s.op!=='watchRef'&&s.op!=='patternRef'){parameterize(s);continue}
      const def=allowed.get(s.id)
      if(!def||s.op!==def.op+'Ref')throw Error('Mecânica desconhecida')
      const {id,op,...params}=s
      if(['label','paramA','paramB','code'].some(k=>Object.hasOwn(params,k)))throw Error('Redefinição inválida')
      steps[i]={...params,op:def.op,label:def.label,paramA:def.paramA,paramB:def.paramB,code:def.code}
    }
  }
}
function terms(text){
  return new Set(text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().match(/[a-z]{3,}/g)?.map(w=>w.slice(0,5))||[])
}
function select(db,brief){
  const query=terms(slots.map(k=>brief[k]).join(' '))
  const candidates=db.prepare(`SELECT id,kind AS op,label,param_a AS paramA,param_b AS paramB,uses
    FROM mechanic WHERE version=? ORDER BY created_at DESC`).all(version)
  const ranked=candidates.map((row,i)=>{
    const tokens=terms([row.label,row.paramA,row.paramB].join(' '))
    const overlap=[...tokens].filter(w=>query.has(w)).length
    return {id:row.id,score:10*overlap+Math.min(4,Math.log2(Math.max(1,row.uses)))+1/(i+1)}
  }).sort((a,b)=>b.score-a.score).slice(0,16)
  const lookup=db.prepare('SELECT id,kind AS op,label,param_a AS paramA,param_b AS paramB,code FROM mechanic WHERE id=?')
  return ranked.map(r=>lookup.get(r.id)).filter(s=>s.id===key(s))
}
function describe(definitions){
  return definitions.map(({id,op,label,paramA,paramB,code})=>({
    id,op:op+'Ref',label,paramA,paramB,
    signals:[...new Set(code.match(/\b(?:selfGuard|selfLow|selfAir|selfAttack|jumps|foeJumps|dealt|taken|blocks|foeBlocks|guarding|jumping|attacking|low|distance|health|enemyHealth)\b/g)||[])]
  }))
}
// Called inside the same transaction that saves the final, moderated preview.
function publish(db,design){
  const badges={}
  const insert=db.prepare(`INSERT INTO mechanic(id,version,kind,label,param_a,param_b,code,created_at,uses)
    VALUES(?,?,?,?,?,?,?,?,1) ON CONFLICT(id) DO NOTHING`)
  const bump=db.prepare('UPDATE mechanic SET uses=uses+1 WHERE id=?')
  for(const slot of slots)for(const s of design[slot].steps||[]){
    if(!kinds.includes(s.op))continue
    validate(s)
    const id=key(s)
    const fresh=insert.run(id,version,s.op,s.label,s.paramA,s.paramB,s.code,Date.now()).changes
    if(!fresh)bump.run(id)
    badges[slot]=fresh?'nova':'reutilizada'
  }
  return badges
}
module.exports={setup,validate,testParameters,select,describe,resolve,publish,key}
