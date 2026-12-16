import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base=process.env.ASFALTO_CHECK_URL??'http://127.0.0.1:4317/', dir='output/farol-visual/';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--disk-cache-size=1048576']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
page.setDefaultTimeout(7000);
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
await page.route('**/api/**',r=>{
  const path=r.request().url();
  if(!path.includes('session')&&!path.includes('presence')&&!path.includes('visitors'))errors.push(path);
  return r.fulfill({json:{account:null,visitors:0}});
});
const snap=()=>page.evaluate(()=>JSON.parse(window.__game.snapshot()));
const prefix='depois';
try{
 await page.goto(base+'?test');await page.waitForFunction(()=>!!window.__game);
 await page.evaluate(()=>sessionStorage.setItem('asfalto-instructions','1'));
 await page.click('[data-shortcut="farol"]');await page.click('#start-btn');
 await page.evaluate(()=>document.fonts.ready);
 const s=await snap();assert.equal(s.trackId,'farol');
 s.riders=s.riders.slice(0,1);s.obstacles=[];s.traffic=[];s.mode='racing';s.countdown=0;
 const frame=async(z,x,condition='day',speed=50,reply=false)=>{
   Object.assign(s,{condition,time:z/47+6,tick:Math.floor(z/47*60+360)});
   Object.assign(s.riders[0],{z,x,speed});s.farolSignalAt=reply?s.time-1.6:undefined;
   await page.evaluate(obj=>window.__game.restore(JSON.stringify(obj)),s);
 };
 const shot=async name=>page.screenshot({path:dir+prefix+'-'+name+'.jpg',quality:88});
 for(const z of [70,505,950,1380,1920,2450,3460,4250]){
   await frame(z,-9);await shot(String(z));
 }
 // At the lookout, the old sea rectangle ended at 62% of the frame.
 await frame(1920,-9);
 const metrics=await page.evaluate(()=>{
   const canvas=document.querySelector('#game'), {width:w,height:h}=canvas;
   const ctx=canvas.getContext('2d');
   const line=ctx.getImageData(Math.floor(.62*w)-2,Math.round(.445*h),5,22).data;
   let seamRows=0,redPixels=0;
   for(let i=0;i<line.length;i+=20){
     if(Math.abs(line[i]-line[i+16])+Math.abs(line[i+2]-line[i+18])>35)seamRows++;
   }
   // Check for visible red stripes high on the left, outside the road.
   const area=ctx.getImageData(.14*w,.12*h,.18*w,.26*h).data;
   for(let i=0;i<area.length;i+=4)if(area[i]>145 && area[i]>area[i+1]*1.7)redPixels++;
   return {seamRows,redPixels};
 });
 console.log(metrics);
 assert.ok(metrics.seamRows<6,'visible vertical seam in the bay');
 assert.ok(metrics.redPixels>1200,'tower missing or too small');
 await frame(1940,0,'sunset',47,true);await shot('mirante');
 await frame(1940,0,'night');await shot('noite');
 await frame(505,0,'rain');await shot('chuva');
 await page.setViewportSize({width:390,height:844});await frame(1950,0);await shot('celular');
 await page.setViewportSize({width:2304,height:1296});await frame(1920,-9);await shot('amplo');
 await page.setViewportSize({width:844,height:390});await frame(1920,0);await shot('horizontal');
 await page.setViewportSize({width:1440,height:900});
 await page.goto(base+'?test');await page.waitForFunction(()=>!!window.__game);
 await page.click('[data-track="costa"][data-condition="day"]');await page.click('#start-btn');
 assert.equal((await snap()).trackId,'costa');await shot('costa');
 assert.deepEqual(errors,[]);
 console.log(prefix,await page.title());
}finally{await browser.close()}
