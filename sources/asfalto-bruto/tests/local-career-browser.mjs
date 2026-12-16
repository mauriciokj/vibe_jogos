import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const base=process.env.ASFALTO_CHECK_URL??'http://127.0.0.1:4317/', dir='output/carreira-local/';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--disk-cache-size=1048576']});
const page=await browser.newPage({viewport:{width:1280,height:760}});
page.setDefaultTimeout(7000);
const errors=[],shots={};
page.on('pageerror',e=>errors.push(e.message));
await page.route('**/api/**',r=>{
  const path=r.request().url();
  if(!path.includes('session')&&!path.includes('presence')&&!path.includes('visitors'))errors.push(path);
  return r.fulfill({json:{account:null,visitors:0}});
});
const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
const snap=()=>page.evaluate(()=>JSON.parse(window.__game.snapshot()));
const save=()=>page.evaluate(()=>JSON.parse(window.__game.save()));
const advance=ms=>page.evaluate(n=>window.advanceTime(n),ms);
const shot=async n=>{const st=await state();shots[n]={screen:st.screen,track:st.track,condition:st.condition,practice:st.practice,goose:st.goose,salt:st.salt,save:st.save};await page.screenshot({path:dir+n+'.jpg',quality:83})};
const choose=async t=>{await page.click('[data-shortcut="'+t+'"]');await advance(100);assert.equal((await state()).track,t)};
const place=async(z,x,speed=42)=>{
 const s=await snap();Object.assign(s,{mode:'racing',countdown:0,traffic:[],obstacles:[]});
 Object.assign(s.riders[0],{z,x,speed,immune:3});
 await page.evaluate(s=>window.__game.restore(JSON.stringify(s)),s);
};
const finish=async()=>{await place((await state()).length-2,-2);await advance(300);if((await state()).screen==='finish')await page.click('#finish-skip');await page.waitForSelector('#result-modal[open]')};
const menu=async()=>{await page.click('#pause-btn');await page.click('#menu-btn')};
try{
 await page.goto(base+'?test');await page.waitForFunction(()=>!!window.__game);
 await page.evaluate(()=>sessionStorage.setItem('asfalto-instructions','1'));
 await page.evaluate(()=>document.fonts.ready);await advance(50);
 assert.equal(await page.locator('#routes .route').count(),32);
 assert.equal(await page.locator('#online-track option').count(),24);
 await shot('menu');await page.click('#championship-btn');assert.equal(await page.locator('.champ-stages li').count(),8);
 await shot('etapas');await page.click('#champ-close');const initial=await save();
 await choose('farol');await shot('farol-menu');await page.click('#start-btn');assert.ok((await state()).practice);
 await place(1210,1,42);await page.keyboard.down('b');await advance(180);await page.keyboard.down('b');await advance(100);await page.keyboard.up('b');assert.equal((await state()).goose.calls,1);
 await page.click('#road-hint');await advance(120);assert.equal((await state()).goose.calls,2);
 await page.keyboard.press('b');await advance(400);assert.equal((await state()).goose.phase,'chase');await shot('galeria');
 await page.keyboard.down('s');await advance(2100);await page.keyboard.up('s');assert.equal((await state()).goose.phase,'caught');await shot('ganso');
 await page.click('#pause-btn');await page.click('#restart-btn');assert.equal((await state()).goose.calls,0);
 await place(1230,-2,50);await page.keyboard.down('w');
 for(let i=0;i<3;i++){await page.keyboard.press('b');await advance(150)}
 await advance(7500);await page.keyboard.up('w');assert.equal((await state()).goose.phase,'escaped');
 await finish();await shot('treino');assert.deepEqual(await save(),initial);
 await page.click('#result-menu-btn');await choose('salinas');await page.click('#start-btn');
 for(const [z,x] of [[390,-3],[1320,3],[2160,-3]]){await place(z,x);await advance(300);await place(z+195,x);await advance(100)}
 assert.deepEqual((await state()).salt.clean,[true,true,true]);await advance(2900);await shot('salinas');await menu();assert.deepEqual(await save(),initial);
 await page.setViewportSize({width:390,height:844});await advance(50);await shot('celular');await page.click('#championship-btn');await shot('etapas-celular');await page.click('#champ-close');
 await page.setViewportSize({width:1280,height:760});
 const legacy={...initial,unlocked:5,records:{'mata:night':{time:134,place:5}},races:7,cash:9200,owned:['ferro','falcao'],bikeId:'falcao',nitro:{falcao:2}};
 await page.evaluate(s=>localStorage.setItem('asfalto-bruto:v1',JSON.stringify(s)),legacy);
 await page.reload();await page.waitForFunction(()=>!!window.__game);assert.equal((await save()).unlocked,6);
 await choose('farol');await page.click('#start-btn');assert.equal((await state()).practice,false);assert.equal((await state()).player.bikeId,'falcao');
 await finish();assert.equal((await save()).unlocked,7);assert.ok((await save()).cash>legacy.cash);await shot('premio');
 await page.click('#result-menu-btn');await choose('salinas');await page.click('#start-btn');await place(430,2);await advance(160);await shot('agua');
 await finish();await page.reload();await page.waitForFunction(()=>!!window.__game);const updated=await save();
 assert.ok(updated.records.farol && updated.records.salinas);assert.equal(updated.races,9);assert.equal(updated.raceTrackId,'salinas');
 await page.click('#championship-btn');await page.click('#champ-start');assert.equal((await save()).championship.stages,8);
 const guest=await save();
 const c=guest.championship;
 const heats=Array.from({length:4},()=>({reason:'finish',finishes:c.checkpoint.riders.map((r,i)=>({id:r.id,place:i+1,time:110+i}))}));
 Object.assign(c,{status:'complete',stages:6,stage:5,heats,history:Array.from({length:6},(_,stage)=>({stage,place:1,heats}))});
 delete c.checkpoint;
 // The active championship saves on pagehide. End it before seeding an older edition.
 await page.goto(base+'privacidade.html');
 await page.evaluate(s=>localStorage.setItem('asfalto-bruto:v1',JSON.stringify(s)),guest);
 await page.goto(base+'?test');await page.waitForFunction(()=>!!window.__game);
 await page.click('#championship-btn');assert.equal((await save()).championship.status,'complete');await shot('titulo');await page.click('dialog[open] #champ-extend');
 await shot('continuar');await page.click('dialog[open] #champ-start');
 for(const track of ['farol','salinas'])for(const condition of ['day','sunset','night','rain']){
   const s=await snap();assert.equal(s.trackId,track);assert.equal(s.condition,condition);
   assert.equal((await state()).practice,false);
   if(condition==='night'){await advance(6500);await shot(track+'-noite')}
   const end=(await state()).length;
   Object.assign(s,{mode:'racing',countdown:0,time:110,tick:6600,traffic:[],obstacles:[]});
   s.riders.forEach((r,i)=>Object.assign(r,{speed:40,z:end-4-i*15,x:i%2?-3:3,immune:10,cooldown:50}));
   await page.evaluate(s=>window.__game.restore(JSON.stringify(s)),s);await advance(350);
   await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).championship.status!=='racing');
   if((await state()).screen==='finish')await page.click('#finish-skip');
   await page.waitForSelector('#result-modal[open]');
   if(track==='salinas' && condition==='rain')break;
   await page.click('dialog[open] #champ-start');
 }
 const final=await save();assert.equal(final.championship.history.length,8);assert.equal(final.championship.status,'complete');assert.ok(final.achievements.unlocked.includes('champion'));
 await shot('final');await page.reload();await page.waitForFunction(()=>!!window.__game);assert.equal((await save()).championship.status,'complete');console.log('32 heats OK');
 assert.deepEqual(errors,[]);console.log('PASS',browser.version(),updated.records,updated.cash);
 await writeFile(dir+'qa.json',JSON.stringify({browser:browser.version(),shots,updated,history:final.championship.history.length,errors},null,2));
} catch(e){console.log('failed',errors,Object.keys(shots),await page.title());await page.screenshot({path:dir+'diagnostico.jpg'});throw e}
finally{await browser.close()}
