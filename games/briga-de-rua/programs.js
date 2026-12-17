// Expressions for user-authored moves. Both the server and the game parse
// the same grammar. Never interpret a program as JavaScript or as markup.
const MovePrograms=(()=>{
  const clamp=(x,min,max)=>Math.min(max,Math.max(min,x))
  const finite=x=>Number.isFinite(x)?clamp(x,-10000,10000):0
  const functions=new Map(Object.entries({
    abs:Math.abs,sin:Math.sin,cos:Math.cos,floor:Math.floor,sqrt:Math.sqrt,
    min:(a,b)=>Math.min(a,b),max:(a,b)=>Math.max(a,b),sign:Math.sign,
    lerp:(a,b,t)=>a+(b-a)*t,clamp,if:(condition,a,b)=>condition?a:b,
    smooth:t=>{t=clamp(t,0,1);return t*t*(3-2*t)}
  }))
  const history=new Set(['agoX','agoY','foeAgoX','foeAgoY'])
  const inputs=new Set('pi t u dt sx sy ex ey tx ty distance guarding low attacking jumping hits totalHits health enemyHealth leftEdge rightEdge'.split(' '))
  const outputs=new Set('x y radius angle visible hit bodyX bodyY pass z punch size'.split(' '))
  const memory=/^m[0-7]$/
  const operators=new Map([
    ['||',[1,(a,b)=>+(!!a||!!b)]],['&&',[2,(a,b)=>+(!!a&&!!b)]],
    ['==',[3,(a,b)=>+(a===b)]],['!=',[3,(a,b)=>+(a!==b)]],
    ['<',[4,(a,b)=>+(a<b)]],['>',[4,(a,b)=>+(a>b)]],
    ['<=',[4,(a,b)=>+(a<=b)]],['>=',[4,(a,b)=>+(a>=b)]],
    ['+',[5,(a,b)=>a+b]],['-',[5,(a,b)=>a-b]],
    ['*',[6,(a,b)=>a*b]],['/',[6,(a,b)=>b?a/b:0]],['%',[6,(a,b)=>b?a%b:0]]
  ])
  // Additional inputs are scoped to the extension ABI. Old programs can
  // still use those names as local variables.
  const signals='selfGuard selfLow selfAir selfAttack dealt taken blocks foeBlocks jumps foeJumps'.split(' ')
  function compile(source,group=false,kind=''){
    const watch=kind==='watch'
    const names=kind?new Set([...inputs,'argA','argB',...(watch?signals:[])]):
      group?new Set([...inputs,'idx','count','rounds']):inputs
    const invalid=()=>{throw Error('Programa de golpe inválido')}
    if(typeof source!=='string'||source.length>980)invalid()
    const words=source.match(/[a-zA-Z][a-zA-Z0-9]*|(?:\d+\.?\d*|\.\d+)|&&|\|\||==|!=|<=|>=|[^\s]/g)
    if(!words||words.length>320)invalid()
    const assigned=new Set(),lines=[]
    let i=0
    const take=token=>{if(words[i++]!==token)invalid()}
    // Each clause is a bounded expression tree. No strings, member access,
    // indirect calls, jumps or loops. Only m0..m7 persist into the next tick.
    function expression(level=1,depth=0){
      if(depth>18||i>=words.length)invalid()
      const token=words[i++]
      let left
      if(token==='('){
        left=expression(1,depth+1)
        take(')')
      }else if(token==='-'||token==='!'){
        const v=expression(7,depth+1)
        left=token==='-'?ctx=>-v(ctx):ctx=>+!v(ctx)
      }else if(/^[.\d]/.test(token)){
        const n=Number(token)
        if(!Number.isFinite(n)||n>10000)invalid()
        left=()=>n
      }else if(words[i]==='('){
        const fn=functions.get(token),past=history.has(token)
        if(!fn&&!past)invalid()
        take('(')
        const args=[expression(1,depth+1)]
        while(words[i]===','){i++;args.push(expression(1,depth+1))}
        take(')')
        if(args.length!==(past?1:fn.length))invalid()
        left=past?ctx=>ctx.past(token,args[0](ctx)):ctx=>finite(fn(...args.map(f=>f(ctx))))
      }else if(memory.test(token))left=ctx=>ctx.mem[token]??0
      else if(names.has(token)||assigned.has(token))left=ctx=>ctx[token]
      else invalid()
      for(;;){
        const op=operators.get(words[i])
        if(!op||op[0]<level)break
        i++
        const prev=left,right=expression(op[0]+1,depth+1)
        left=ctx=>finite(op[1](prev(ctx),right(ctx)))
      }
      return left
    }
    while(i<words.length){
      const dest=words[i++]
      if(!/^[a-zA-Z][a-zA-Z0-9]{0,19}$/.test(dest)||names.has(dest)||functions.has(dest)||history.has(dest)||
        ['mem','past','constructor','prototype'].includes(dest)||lines.length>=28)invalid()
      take('=')
      const value=expression()
      if(i<words.length)take(';')
      assigned.add(dest)
      lines.push({dest,value,save:memory.test(dest)})
    }
    const moves=assigned.has('bodyX')||assigned.has('bodyY')
    const draws=assigned.has('x')&&assigned.has('y')
    if(watch){
      if(!assigned.has('fire')||moves||assigned.has('hit')||assigned.has('pass')||assigned.has('x')!==assigned.has('y'))invalid()
    }else if(!moves&&!draws||!draws&&assigned.has('hit')||assigned.has('pass')&&!moves)invalid()
    return {moves,draws,contact:assigned.has('hit'),tick(input,mem,past){
      const ctx=Object.assign(Object.create(null),input,{mem,past,pi:Math.PI})
      for(const {dest,value,save} of lines)(save?mem:ctx)[dest]=finite(value(ctx))
      const result={}
      for(const key of outputs)if(assigned.has(key))result[key]=ctx[key]
      if(watch)result.fire=ctx.fire
      return result
    }}
  }
  return {compile}
})()
if(typeof module!=='undefined')module.exports=MovePrograms
