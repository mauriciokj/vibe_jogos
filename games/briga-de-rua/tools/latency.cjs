// Run manually with Playwright installed. Uses an isolated local server, two
// fresh browser contexts and real keyboard events. No accounts or AI calls.
const assert=require('node:assert/strict')
const {once}=require('node:events')
const {chromium}=require('playwright')
const {openStore,create}=require('../server/start.cjs')

const delay=Number(process.argv[2]??75)
assert.ok(Number.isFinite(delay)&&delay>=0&&delay<=125,'Use um atraso de 0 a 125 ms por sentido.')
const state=p=>p.evaluate(()=>JSON.parse(render_game_to_text()))
function measure(lag){
  if(lag)window.WebSocket=class extends WebSocket{
    send(data){setTimeout(()=>{if(this.readyState===1)super.send(data)},lag)}
    set onmessage(fn){super.onmessage=e=>setTimeout(()=>fn(e),lag)}
  }
  window.attacks=[]
  addEventListener('keydown',e=>{
    if(e.code!=='KeyQ')return
    const start=performance.now()
    function scan(){
      const s=JSON.parse(render_game_to_text())
      if(s.fighters?.[s.online.side]?.attack==='Disparo'){
        attacks.push({ms:performance.now()-start,pending:s.online.pending,rtt:s.online.rtt})
      }else if(performance.now()-start<550)requestAnimationFrame(scan)
    }
    requestAnimationFrame(scan)
  })
}
async function run(){
  const db=openStore(':memory:')
  const server=create({db,webKey:null})
  let browser
  try{
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    const url='http://127.0.0.1:'+server.address().port+'/games/briga-de-rua/'
    browser=await chromium.launch({channel:'chromium',args:[
      '--enable-gpu','--ignore-gpu-blocklist','--disable-background-timer-throttling',
      '--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows',
      ...(process.platform==='darwin'?['--use-angle=metal']:[])
    ]})
    const a=await browser.newPage({viewport:{width:1060,height:610}})
    const b=await browser.newPage({viewport:{width:390,height:844}})
    const pages=[a,b],errors=[]
    await Promise.all(pages.map(async p=>{
      p.on('pageerror',err=>errors.push(err.message))
      await p.addInitScript(measure,delay)
      await p.goto(url)
      await p.click('[data-mode=online]')
    }))
    await a.click('#fighter3')
    await b.click('#fighter4')
    await a.click('#opponent')
    await a.click('#makeRoom')
    const code=await a.innerText('#shareCode')
    await b.click('#opponent')
    await b.fill('#roomCode',code.toLowerCase())
    await b.click('#joinRoom')
    for(let round=1;round<=2;round++){
      await a.waitForFunction(n=>{
        const s=JSON.parse(render_game_to_text())
        return s.mode==='fight'&&s.round===n
      },round)
      await a.waitForTimeout(140)
      for(let i=0;i<22;i++){
        const s=await state(a)
        if(s.mode!=='fight'||s.round!==round)break
        await a.keyboard.press('ArrowDown')
        await a.keyboard.press('ArrowRight')
        await a.keyboard.press('q')
        await a.waitForTimeout(875)
      }
    }
    await Promise.all(pages.map(p=>p.waitForSelector('#againOnline')))
    for(const page of pages){
      const result=await state(page)
      assert.deepEqual(result.score,[2,0])
      assert.equal(result.duelWinner,0)
    }
    const samples=await a.evaluate(()=>attacks)
    assert.ok(samples.length>=26)
    function percentile(key,fraction){
      const sorted=samples.map(v=>v[key]).sort((a,b)=>a-b)
      return Math.round(sorted[Math.ceil(sorted.length*fraction)-1]*10)/10
    }
    console.log({oneWayDelayMs:delay,medianRttMs:percentile('rtt',.5),
      commands:samples.length,beforeAck:samples.filter(v=>v.pending).length,
      medianLocalMs:percentile('ms',.5),p95LocalMs:percentile('ms',.95)})
    await b.click('#againOnline')
    await a.waitForFunction(()=>document.querySelector('#resultNote')?.textContent.includes('pediu'))
    await a.click('#againOnline')
    await a.waitForFunction(()=>JSON.parse(render_game_to_text()).mode==='fight')
    assert.deepEqual((await state(a)).score,[0,0])
    assert.equal(db.prepare('SELECT count(*) n FROM run').get().n,0)
    assert.deepEqual(errors,[])
  }finally{
    await browser?.close()
    server.close()
    db.close()
  }
}
run().catch(error=>{console.error(error);process.exitCode=1})
