// Only available to the person with file access to the Mac. No web endpoint.
const {DatabaseSync}=require('node:sqlite')
const {join}=require('node:path')
const {homedir}=require('node:os')
const {existsSync}=require('node:fs')
const {days}=require('./history.cjs')

function review(db,args){
  const [key,decision]=args
  const after=Date.now()-days*86400000
  const options=['pendente','ok','ajustar']
  if(key==='sugestoes'&&args.length===1){
    return {sugestoes:db.prepare(`SELECT id,category AS assunto,body AS mensagem,version AS versao,
      datetime(created_at/1000,'unixepoch','localtime') AS data FROM suggestion
      WHERE created_at>=? ORDER BY id DESC LIMIT 100`).all(after)}
  }
  if(key==='notas'&&args.length===1){
    return db.prepare(`WITH scores AS (
        SELECT slot,score FROM power_rating WHERE updated_at>=?
      ), groups AS (
        SELECT slot,score FROM scores UNION ALL SELECT 'Total',score FROM scores
      )
      SELECT slot AS poder,count(*) AS notas,round(avg(score),2) AS media,
        sum(score<=2) AS baixas,sum(score=3) AS regulares,sum(score>=4) AS altas
      FROM groups GROUP BY slot ORDER BY slot='Total',slot LIKE 'bar%',slot`).all(after)
  }
  if(key==='comentarios'&&args.length===1){
    return {avaliacoes:db.prepare(`SELECT entry AS geracao,slot AS poder,move_name AS golpe,score AS nota,
      note AS comentario,datetime(updated_at/1000,'unixepoch','localtime') AS data
      FROM power_rating WHERE updated_at>=? ORDER BY updated_at DESC LIMIT 100`).all(after)}
  }
  if(!key||options.includes(key)){
    if(args.length>1)throw Error('Use o número da geração para marcar a revisão.')
    return db.prepare(`SELECT id, datetime(created_at/1000,'unixepoch','localtime') AS data, account AS conta,
      json_extract(requested,'$.name') AS lutador, status AS resultado, blocked AS bloqueios,
      review AS revisao, character_id AS registrado
      FROM prompt_history WHERE created_at>=? AND (? IS NULL OR review=?) ORDER BY id DESC LIMIT 100`)
      .all(after,key??null,key??null)
  }
  if(!/^[1-9][0-9]*$/.test(key)||args.length>2||decision&&!options.includes(decision))
    throw Error('Use um número de geração e, se quiser, ok, ajustar ou pendente.')
  const row=db.prepare('SELECT * FROM prompt_history WHERE id=? AND created_at>=?').get(key,after)
  if(!row)throw Error('Geração não encontrada.')
  if(decision){
    db.prepare('UPDATE prompt_history SET review=?,reviewed_at=? WHERE id=?').run(decision,Date.now(),row.id)
    return {id:row.id,revisao:decision}
  }
  return {id:row.id,conta:row.account,quando:new Date(row.created_at).toISOString(),resultado:row.status,
    registrado:row.character_id,revisao:row.review,motivo:row.reason,descontou:!!row.charged,
    modelo:row.model,tokens:JSON.parse(row.usage),bloqueados:JSON.parse(row.blocked),
    avaliacoes:db.prepare(`SELECT slot AS poder,move_name AS golpe,score AS nota,note AS comentario
      FROM power_rating WHERE entry=? AND updated_at>=? ORDER BY slot LIKE 'bar%',slot`).all(row.id,after),
    pedido:JSON.parse(row.requested),enviado:JSON.parse(row.sent),ficha:JSON.parse(row.result)}
}
if(require.main===module){
  const file=join(process.env.BRIGA_STORE||join(homedir(),'Library','Application Support','Briga de Rua'),'local.sqlite')
  let db
  try{
    if(!existsSync(file))throw Error('Inicie o servidor do jogo antes de consultar o histórico.')
    const args=process.argv.slice(2)
    db=new DatabaseSync(file,{readOnly:args.length<2})
    const result=review(db,args)
    if(Array.isArray(result)){
      if(result.length)console.table(result)
      else console.log(args[0]==='notas'?'Nenhum poder avaliado ainda.':'Nenhuma geração para revisar.')
    }else console.log(JSON.stringify(result,null,2))
  }catch(e){console.error(e.message);process.exitCode=1}
  finally{db?.close()}
}
module.exports={review}
