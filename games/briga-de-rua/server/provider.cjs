// The spending ledger is outside prompt retention. Each attempt (including a
// repair) reserves its own upper bound BEFORE a request leaves the server.
const {transaction,validate}=require('./auth.cjs')
const ai=require('./ai.cjs')
const {slots}=require('./content.cjs')
const model='gpt-6-luna'
const ceiling=10_000_000_000 // nano-USD, entire beta, no automatic reset
const hold=100_000_000
const maxOutput=16000
// Standard, short context. https://developers.openai.com/api/docs/pricing
function receipt(usage){
  const input=usage?.input_tokens,output=usage?.output_tokens
  const details=usage?.input_tokens_details||{}
  const cached=details.cached_tokens??0,writes=details.cache_write_tokens??0
  const split=details.cache_write_tokens_details
  const write12=split?.ttl_12h_tokens??0,write30=split?.ttl_30m_tokens??writes
  if(![input,output,cached,writes,write12,write30].every(n=>Number.isSafeInteger(n)&&n>=0)||
     input>272000||output>maxOutput||input<cached+writes||writes!==write12+write30||
     (writes&&!split))throw Error('Conferir consumo da API')
  const nanoUSD=(input-cached-writes)*100+cached*10+write30*125+write12*250+output*500
  return {input,output,cached,write30,write12,nanoUSD}
}
function prepare(db){
  db.exec(`CREATE TABLE IF NOT EXISTS beta_spending(
    id INTEGER PRIMARY KEY, created INTEGER NOT NULL, model TEXT NOT NULL,
    nano_usd INTEGER NOT NULL CHECK(nano_usd>=0), status TEXT NOT NULL, usage TEXT);`)
}
function reserve(db){
  return transaction(db,()=>{
    const sum=db.prepare("SELECT COALESCE(sum(nano_usd),0) AS used FROM beta_spending").get()
    validate(sum.used+hold<=ceiling,'A verba da beta para criar lutadores está esgotada.',429)
    return db.prepare("INSERT INTO beta_spending(created,model,nano_usd,status) VALUES (?,?,?,'reserved')")
      .run(Date.now(),model,hold).lastInsertRowid
  })
}
function transport(db,key,request=fetch){
  if(!key)throw Error('Chave indisponível. Mantenha o criador desativado.')
  prepare(db)
  return async (prompt,schema,report,image)=>{
    report({model})
    // Reuse the common power definition so the strict schema stays compact.
    if(!image){
      const moves=schema.properties.design.properties
      schema.$defs={power:moves.simple1}
      for(const k of slots)moves[k]={$ref:'#/$defs/power'}
    }
    const input=image?[{role:'user',content:[
      {type:'input_text',text:prompt},{type:'input_image',image_url:image,detail:'high'}
    ]}]:prompt
    const body=JSON.stringify({model,store:false,service_tier:'default',input,
      max_output_tokens:image?3500:maxOutput,text:{format:{type:'json_schema',name:'briga',strict:true,schema}}})
    validate(Buffer.byteLength(body)<=150000,'Simplifique as descrições para esta tentativa.',400)
    const id=reserve(db)
    const response=await request('https://api.openai.com/v1/responses',{
      method:'POST',redirect:'error',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
      body,signal:AbortSignal.timeout(120000)
    })
    if(!response.ok){
      // A rejected request has no completion. Keep the hold on ambiguous failures.
      if([400,401,403,404,413,422,429].includes(response.status)){
        db.prepare("UPDATE beta_spending SET status='declined',nano_usd=0 WHERE id=?").run(id)
      }
      throw Error('Serviço indisponível ('+response.status+')')
    }
    const data=await response.json()
    if(data.service_tier&&data.service_tier!=='default'||!(data.model===model||data.model?.startsWith(model+'-')))throw Error('Verificar a tarifa')
    const tokens=receipt(data.usage)
    db.prepare("UPDATE beta_spending SET status='measured',nano_usd=?,usage=? WHERE id=?")
      .run(tokens.nanoUSD,JSON.stringify(tokens),id)
    report({usage:tokens})
    if(data.status!=='completed')throw Error('Resposta incompleta')
    const answer=data.output.find(item=>item.type==='message')?.content.find(c=>c.type==='output_text')?.text
    return {answer,tokens,model}
  }
}
function generator(db,key=process.env.OPENAI_API_KEY,request=fetch){
  const call=transport(db,key,request)
  const run=(input,report,feedback,catalog)=>ai.generateOnce(input,report,feedback,catalog,call)
  return (input,report,catalog)=>ai.generate(input,report,run,catalog)
}
module.exports={generator,receipt,prepare,ceiling,hold,transport}
