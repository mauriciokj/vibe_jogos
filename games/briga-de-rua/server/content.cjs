// Conservative checks for obvious terms. The generator also reviews meaning
// in context, including descriptions that don't use any of these words.
const slots=['simple1','simple2','bar1','bar2']
const profile=['name','city','appearance','arena']
const label='Golpe perdido'
function restricted(value){
  // Leave negated descriptions to the model without skipping the rest of the field.
  const raw=value.normalize('NFC').toLowerCase().replace(
    /\b(?:sem|não (?:tem|usa|quero)|evite|without) (?:conteúdo |nada de )?(?:nudez|sexo|pornografia|sexual|escatológico|fezes|urina)\b/gu,' ')
  if(/💩|(?:^|[^\p{L}])cocôs?(?!\p{L})/u.test(raw))return true
  const normalized=raw.normalize('NFKD').replace(/\p{M}|\p{Cf}/gu,'').replace(/[01345@]/g,c=>({'0':'o','1':'i','3':'e','4':'a','5':'s','@':'a'})[c])
  return /\b(?:fezes|bostas?|cag(?:a|ar|ada|ando|ou|as|ao)|defeca\w*|urina(?:r|ndo|da)?|mija\w*|xixi|peid(?:a|o|ar|ando|os)|escatologic[ao]s?|excrementos?|porn\w*|sexo(?! (?:masculino|feminino))|sexual(?:mente)?|sexuais|erotic[ao]s?|masturb\w*|genitais|penis|vagina|ejacul\w*|orgasmos?|transando|nudez|pelad[ao]s?|poop|feces|shit|urine|piss|farts?)\b/.test(normalized)
}
const profileError=()=>Object.assign(Error('Revise nome, cidade, aparência e cenário. Conteúdo sexual ou escatológico não é permitido.'),{status:422})
const refused=m=>m?.steps?.some(s=>s.op==='refuse')
const refusal=()=>({name:label,color:'#ffcd28',steps:[{op:'refuse',at:0,duration:1.42}]})
function prepare(input,prior){
  if(profile.some(k=>restricted(input[k])))throw profileError()
  const blocked=slots.filter(k=>refused(prior?.design[k])||restricted(input[k]))
  const brief={...input}
  for(const key of blocked)brief[key]=label
  return {brief,blocked}
}
function finish(design,brief,blocked,prior,replaceAppearance=false){
  if([design.style,design.arena.name].some(restricted))throw profileError()
  // An edit to one description must not randomly change everything else.
  if(prior?.design.simple1.steps){
    const old=prior.design,previous=prior.brief
    if(!replaceAppearance&&previous.appearance===brief.appearance){
      for(const k of Object.keys(old))if(k!=='arena'&&!slots.includes(k))design[k]=old[k]
    }
    if(previous.city===brief.city&&previous.arena===brief.arena)design.arena=old.arena
    for(const k of slots)if(previous[k]===brief[k])design[k]=old[k]
  }
  for(const k of slots){
    if(blocked.includes(k)||refused(design[k])||restricted(design[k].name)||design[k].steps?.some(s=>s.label&&restricted(s.label))){
      design[k]=refusal()
      brief[k]=label
    }
  }
}
module.exports={restricted,slots,label,prepare,finish,refusal,refused,profileError}
