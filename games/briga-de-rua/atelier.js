// The generator returns a finite palette and parts. All geometry lives here.
const Atelier=(()=>{
  const {T,PI,TAU,box,ball,rod,tube,torus,group,texture}=Art
  const ink=0x161322,ivory=0xffebc7
  const shade=(color,k)=>new T.Color(color).multiplyScalar(k).getHex()

  function hood(o,d,{loft,lock}){
    const c=d.shirt,rim=shade(c,.66),edge=shade(c,.39)
    loft(o,c,[[-.266,.16,.154],[-.19,.214,.21],[-.07,.237,.238],[.066,.238,.225],[.192,.218,.215],[.277,.159,.15],[.321,.074,.084],[.328,.01,.01]],28,.87)
    // Inset eye strip, angled eyes, wrapped lower mask and layers of cloth.
    loft(o,ink,[[-.075,.223,.208,.04],[.019,.242,.226,.04],[.102,.223,.214,.035]],30)
    for(const s of [-1,1]){
      const eye=group(o,s*.092,.008,.253)
      eye.rotation.y=s*.41
      eye.rotation.z=s*.23
      ball(eye,ivory,0,0,.005,.069,.024,.009)
      ball(eye,ink,-s*.014,0,.012,.021,.023,.008)
      ball(eye,d.accent,-s*.014,0,.019,.011,.013,.003)
      ball(eye,ivory,-.007,.006,.022,.005)
      lock(o,edge,[[0,.056,.269],[s*.10,.074,.241],[s*.19,.098,.168],[s*.244,.062,.063]],.014,.005)
      lock(o,c,[[0,.071,.267],[s*.098,.091,.246],[s*.19,.119,.175],[s*.24,.115,.04]],.025,.011)
      lock(o,rim,[[0,-.039,.272],[s*.084,-.059,.251],[s*.18,-.071,.189],[s*.224,-.078,.074]],.012,.005)
      lock(o,ink,[[0,.082,-.211],[s*.088,.015,-.325],[s*.119,-.065,-.466],[s*.214,-.056,-.669]],.045,.025)
    }
    loft(o,c,[[-.286,.14,.122,.03],[-.243,.208,.225,.02],[-.16,.241,.241,.022],[-.084,.234,.23,.035],[-.047,.193,.184,.085],[-.016,.045,.042,.235]],26)
    loft(o,rim,[[-.233,.229,.225,.027],[-.21,.241,.236,.023],[-.193,.239,.241,.021]],26)
    loft(o,c,[[.119,.245,.241],[.159,.24,.239],[.186,.229,.227]],26)
    ball(o,ink,0,.145,-.246,.078,.057,.064)
  }

  function heavyBody(o,d,{loft,lock}){
    const main=d.outfit==='semCamisa'?d.skin:d.shirt
    const a=d.accent,trim=shade(main,.58)
    loft(o,main,[[-.185,.249,.199,.046],[-.112,.421,.354,.075],[.016,.53,.466,.103],
      [.188,.583,.54,.127],[.338,.578,.535,.127],[.492,.545,.489,.097],[.641,.49,.381,.059],
      [.739,.416,.288,.022],[.851,.262,.215],[.886,.171,.16]],32)
    loft(o,d.headgear==='capuz'?main:d.skin,[[.736,.243,.218],[.841,.229,.217],[1.041,.177,.166]],24)
    if(['kimono','ninja','colete'].includes(d.outfit)){
      for(const s of [-1,1]){
        const lapel=[[s*.20,.841,.162],[s*.226,.74,.269],[s*.154,.575,.512],[.019,.46,.61],[-s*.188,.317,.637],[-s*.356,.19,.547],[-s*.421,.099,.402]]
        lock(o,ink,lapel,.057,.036)
        lock(o,trim,lapel.map(([x,y,z])=>[x+s*.028,y+.024,z+.009]),.044,.023)
      }
    }
    if(d.cape)loft(o,shade(a,.62),[[-.57,.58,.06,-.61],[.2,.59,.094,-.43],[.641,.53,.04,-.24],[.836,.245,.059,-.145]])
    if(d.outfit==='semCamisa')return
    loft(o,ink,[[-.05,.523,.477,.109],[.031,.561,.502,.116],[.118,.586,.538,.119]],32)
    loft(o,a,[[-.012,.55,.495,.119],[.026,.568,.509,.118]],32)
    for(const s of [-1,1]){
      lock(o,ink,[[.145,.048,.611],[.169+s*.1,-.069,.615],[.151+s*.126,-.196,.55],[.22+s*.21,-.283,.476]],.062,.043)
    }
    ball(o,a,.15,.053,.639,.108,.066,.054)
    if(d.headgear==='capuz'){
      loft(o,ink,[[.736,.323,.307,.042],[.829,.305,.299,.023],[.893,.267,.257]],26)
      loft(o,main,[[.781,.33,.304,.031],[.827,.321,.315,.035],[.854,.299,.306,.018]],26)
    }
  }

  function head(o,d,{loft,lock,patch}){
    if(d.headgear==='capuz'&&d.mask)return hood(o,d,{loft,lock})
    const {hair:c,accent:a,hairstyle:h,headgear:hat}=d
    const bright=shade(c,1.82)
    if(h!=='careca'){
      loft(o,c,[[.117,.19,.201],[.18,.19,.208],[.25,.144,.17],[.3,.08,.093],[.31,.01,.02]],22)
      ball(o,c,0,.084,-.109,.192,.178,.137)
    }
    if(h==='afro'){
      ball(o,c,0,.223,-.048,.304,.239,.284)
      for(let i=0;i<72;i++){
        const y=i/72*1.35-.36,r=Math.sqrt(1-y*y),x=Math.cos(i*2.4)*r,z=Math.sin(i*2.4)*r
        ball(o,i%4?c:bright,.286*x,.234+.211*y,-.062+.256*z,.073+.009*Math.cos(i))
      }
    }
    if(d.details?.curls&&['curto','topete'].includes(h)){
      for(let i=0;i<58;i++){
        const y=(i+.5)/58,r=Math.sqrt(1-y*y),a=i*2.4
        ball(o,i%5?c:bright,.158*r*Math.cos(a),.144+y*(h==='topete'?.209:.148),.181*r*Math.sin(a)-.009,.052,.05,.055)
      }
    }else if(['curto','espetado','topete','moicano'].includes(h)){
      for(let i=-5;i<=5;i++){
        const x=h==='moicano'?0:i*.031,z=h==='moicano'?i*.035:.091
        const height=h==='curto'?.31:h==='topete'?.38:.42
        lock(o,i%2?c:bright,[[x,.145,z],[x,.238,z+.033],[x*1.25+(h==='topete'?.08:0),height-.013*Math.abs(i),z+(h==='espetado'?-.165:.049)]],.08)
      }
    }
    if(['longo','tranças','rabo'].includes(h)){
      const tail=h==='rabo'
      for(let i=-5;i<=5;i++){
        const x=i*(tail?.009:.04),z=-.214+.005*i*i*(tail?0:1)
        if(h==='tranças'){
          for(let j=0;j<11;j++)ball(o,j===9?a:c,x*(1+j*.028),.177-j*.057,z-.038*j,.043,.053,.041)
        }else lock(o,i%3?c:bright,[[x,.198,z+.074],[x,.121,z-.031],[x*1.2,-.154,z-.138],[x*1.4,-.401,z-.253]],tail?.079:.067,.016)
      }
      if(tail)ball(o,a,0,.203,-.209,.091,.067,.071)
    }
    if(d.beard){
      loft(o,c,[[-.283,.047,.054,.099],[-.223,.146,.124,.079],[-.158,.179,.165,.036]],22)
      for(const s of [-1,1]){
        lock(o,c,[[s*.181,.026,.065],[s*.163,-.125,.13],[s*.046,-.195,.19]],.036)
        lock(o,c,[[0,-.102,.213],[s*.057,-.108,.211],[s*.127,-.156,.155]],.021)
      }
    }
    if(hat==='faixa'||hat==='coroa'){
      const r=h==='afro'?.257:.211
      loft(o,a,[[.069,r,r+.004],[.133,r+.005,r+.005]],26)
      if(hat==='faixa')for(const s of [-1,1])lock(o,a,[[0,.096,-.181],[s*.049,.082,-.31],[s*.113,.015,-.57]],.031,.019)
      else for(let i=0;i<9;i++)rod(o,a,[.18*Math.sin(i*.698),.125,.18*Math.cos(i*.698)],[.216*Math.sin(i*.698),.28,.216*Math.cos(i*.698)],.077,.004,6)
    }
    if(hat==='capuz')loft(o,d.shirt,[[.082,.235,.234],[.179,.226,.239],[.278,.186,.164],[.335,.035,.049]],26)
    if(hat==='bone'||hat==='chapeu'){
      const cap=hat==='bone',r=cap?.224:.255
      loft(o,d.shirt,[[.106,r,r],[.155,r+.01,r+.01],[.29,.205,.21],[.352,cap?.052:.198,cap?.052:.198]],32)
      ball(o,d.shirt,0,.125,cap?.179:0,cap?.216:.448,.027,cap?.23:.409)
      loft(o,a,[[.15,r+.014,r+.014],[.19,r+.005,r+.005]],30)
    }
    for(const s of [-1,1]){
      if(hat==='chifres')lock(o,a,[[s*.133,.18,.005],[s*.24,.27,.034],[s*.25,.419,.076]],.074)
      if(hat==='fones')ball(o,a,s*.211,.012,0,.061,.105,.099)
      if(d.eyes==='oculos'&&d.details&&d.details.glasses!=='escuro'){
        const g=group(o,s*.091,.02,.221);g.rotation.y=s*.32
        if(d.details.glasses==='redondo')torus(g,ink,0,0,0,.073,.009)
        else{
          for(const v of [-1,1]){
            box(g,ink,0,v*.048,0,.164,.014,.014)
            box(g,ink,v*.077,0,0,.014,.1,.014)
          }
        }
        rod(g,ink,[s*.072,.018,0],[s*.165,.012,-.156],.007,.008)
        if(s===1)box(o,ink,0,.028,.242,.052,.014,.013)
      }else if(d.eyes==='oculos'||d.eyes==='visor'){
        const g=group(o,s*.086,.011,.205);g.rotation.y=s*.26
        box(g,ink,0,0,0,.176,.084,.025)
        box(g,d.eyes==='visor'?a:0x352443,0,0,.017,.147,.059,.012)
        box(g,ivory,-.032,.008,.025,.014,.043,.006).rotation.z=-.41
      }
      if(d.eyes==='pintura'||s===1&&d.eyes==='cicatriz')
        patch(o,d.eyes==='pintura'?a:0x94271c,[[s*.13,-.023,.168],[s*.096,-.031,.196],[s*.055,-.106,.202]])
    }
    if(d.mask)loft(o,d.pants,[[-.249,.082,.119,.069],[-.166,.172,.2,.024],[-.042,.196,.228,.022]],22,.82)
  }

  function body(o,d,{loft,patch,lock}){
    if(d.build==='volumoso')return heavyBody(o,d,{loft,lock})
    const a=d.accent,main=d.shirt,nude=d.outfit==='semCamisa',armor=d.outfit==='armadura'
    const w={leve:.308,medio:.355,pesado:.409}[d.build]
    loft(o,nude?d.skin:main,[[-.04,.236,.168],[.18,.256,.19],[.27,.24,.178],[.4,w*.79,.195],[.56,w,.241],[.661,w,.236],[.728,w*.95,.191],[.812,.207,.147],[.852,.149,.12]],24,.83)
    loft(o,d.skin,[[.77,.141,.138],[.91,.123,.108],[1.035,.118,.114]],18)
    loft(o,ink,[[.028,.272,.201],[.132,.269,.205]],26)
    loft(o,a,[[.052,.277,.21],[.09,.276,.21]],26)
    box(o,ink,0,.087,.215,.129,.082,.02)
    box(o,a,0,.087,.227,.048,.048,.017).rotation.z=PI/4
    if(d.cape){
      loft(o,shade(a,.57),[[-.36,.473,.079,-.39],[.29,.378,.03,-.351],[.67,.377,.085,-.187],[.81,.221,.091,-.081]],22)
      loft(o,a,[[.765,.235,.186],[.862,.202,.161]],22)
    }
    if(d.outfit==='jaqueta'||d.outfit==='uniforme'){
      tube(o,ink,[[0,.142,.206],[0,.382,.21],[0,.57,.245],[0,.707,.22],[0,.79,.161]],.014)
      loft(o,main,[[.747,.221,.175],[.891,.188,.159]],20)
    }
    for(const s of [-1,1]){
      if(armor)ball(o,shade(a,.82),s*w,.691,.006,.201,.177,.214)
      if(d.outfit==='colete'||d.outfit==='kimono'){
        tube(o,ink,[[s*.14,.815,.144],[s*.098,.683,.235],[0,.52,.245],[-s*.124,.242,.158]],.038)
      }
      if(!nude)tube(o,a,[[s*.188,.168,.14],[s*w*.73,.45,.16],[s*w*.86,.635,.139],[s*.175,.787,.114]],.023)
      if(nude||armor){
        ball(o,armor?main:d.skin,s*.147,.592,.146,.182,.122,.115)
        for(let j=0;j<3;j++)ball(o,armor?shade(main,.71):d.skin,s*.072,.232+.094*j,.155,.082,.066,.063)
      }
    }
    if(d.badge==='nenhum')return
    const g=group(o,0,.586,armor||nude?.272:.256)
    if(d.badge==='estrela'||d.badge==='sol'){
      const n=d.badge==='estrela'?5:9
      for(let i=0;i<n;i++){
        const point=(j,r)=>[r*Math.sin(TAU*j/n),r*Math.cos(TAU*j/n),.008]
        patch(g,a,[[0,0,.008],point(i-.5,.065),point(i,.14),point(i+.5,.065)])
      }
    }else if(d.badge==='cruz'){
      box(g,a,0,0,0,.066,.232,.024);box(g,a,0,0,0,.192,.059,.027)
    }else if(d.badge==='raio'){
      for(const s of [-1,1])patch(g,a,[[s*-.044,s*.011,.006],[s*.082,s*.145,.006],[s*.033,s*-.014,.006]])
    }else if(d.badge==='lua'){
      ball(g,a,0,0,0,.108,.108,.012);ball(g,main,.043,.031,.009,.083,.088,.01)
    }else box(g,a,0,0,.006,.149,.149,.022).rotation.z=PI/4
  }

  function dojo(d){
    return texture(1600,900,(c,w,h)=>{
      const rect=(col,...p)=>{c.fillStyle=col;c.fillRect(...p)}
      const disc=(col,x,y,r)=>{c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=col;c.fill()}
      const beam=(x,y,length,thickness)=>{
        rect('#180f20',x,y,length,thickness)
        rect('#89402f',x,y+3,length,3)
        rect('#3e1b23',x,y+6,length,thickness*.43)
        rect('#d88a53',x,y+thickness-5,length,1)
      }
      const glow=(x,y,r,color)=>{
        const g=c.createRadialGradient(x,y,0,x,y,r)
        g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
        rect(g,x-r,y-r,2*r,2*r)
      }
      const sky=c.createLinearGradient(0,55,0,654)
      sky.addColorStop(0,d.sky);sky.addColorStop(.6,d.time==='noite'?'#475e93':d.horizon);sky.addColorStop(1,'#e3a47c')
      rect(sky,0,0,w,h)
      glow(800,295,256,'#b8faffbd');disc('#ffefd3',800,295,107)
      for(let j=0;j<4;j++)for(let i=340;i<1270;i+=4){
        const y=425+43*j+57*Math.sin(i*.011+j)+20*Math.cos(i*.024+j*4)-12*Math.sin(i*123)
        rect(['#7a73a4','#504574','#30274b','#18152f'][j],i,y,4,450)
      }
      // Pagoda in the distance, framed by a round window.
      for(let j=0;j<4;j++){
        const y=491-46*j,k=87-j*14
        rect('#231d3a',918-k*.48,y,k,48)
        for(let i=-2;i<=2;i++)rect('#ffad56',918+i*7,y+6,3,9)
        c.fillStyle='#18172d';c.beginPath()
        c.moveTo(918-k,y-6);c.quadraticCurveTo(918,y-4,918,y-44)
        c.quadraticCurveTo(919,y-4,918+k,y-6);c.lineTo(918+k*.58,y+5);c.lineTo(918-k*.58,y+5);c.fill()
      }
      rect('#221931',916,252,4,72)
      c.beginPath();c.rect(0,0,w,h);c.arc(800,375,266,0,TAU)
      c.fillStyle='#39202b';c.fill('evenodd')
      for(const [r,col,l] of [[270,'#c9794e',22],[268,'#170e21',17],[253,'#e49b61',3]]){
        c.beginPath();c.arc(800,375,r,0,TAU);c.strokeStyle=col;c.lineWidth=l;c.stroke()
      }
      for(const side of [-1,1]){
        c.save()
        if(side===1){c.translate(w,0);c.scale(-1,1)}
        const paper=c.createLinearGradient(0,80,0,620)
        paper.addColorStop(0,'#432030');paper.addColorStop(.35,'#fba865');paper.addColorStop(1,'#974544')
        rect(paper,0,106,465,510)
        for(let x=0;x<465;x+=37)rect('#492438',x,106,5,520)
        for(let y=102;y<620;y+=38)rect('#53242a',0,y,465,5)
        for(const x of [12,206,451]){
          rect('#221121',x,51,49,711);rect('#6d302d',x+5,81,26,617);rect('#ae5938',x+10,88,4,583)
          for(const y of [147,585])rect('#211525',x-7,y,62,24)
        }
        for(const x of [115,388,561]){
          const y=x===561?178:225
          glow(x,y,161,'#ff5522be')
          rect('#240e1e',x-2,0,4,y);rect('#792222',x-3,y+48,6,38)
          rect('#ed5425',x-6,y+76,12,29)
          for(let j=-6;j<=6;j++){
            const k=Math.sqrt(1-(j/7)**2)*36
            rect(j%2?'#ff953e':'#ff773b',x-k,y+j*8,k*2,7.8)
          }
          glow(x,y,46,'#ffe27ad9')
          for(const i of [-1,1])rect('#231425',x-21,y+i*53,42,9)
        }
        // Crossed practice swords and a floor rack.
        for(const x of [307]){
          for(const s of [-1,1]){
            c.save();c.translate(x,458);c.rotate(.57*s)
            rect('#24192e',-7,-115,14,252);rect('#ffd397',3,-101,2,184)
            rect('#26162c',-24,59,48,9);rect('#a34b32',-6,72,12,60)
            for(let j=0;j<5;j++)rect('#2b1830',-6,77+10*j,12,4)
            c.restore()
          }
        }
        c.restore()
      }
      for(const y of [0,37,82,611,653,701])beam(0,y,w,y===82?44:37)
      rect('#221728',0,738,w,162)
      rect('#140d2555',0,0,w,h)
    })
  }
  const floors={dojo:'dojo',metropole:'cais',praia:'igarape',floresta:'igarape',sertao:'pampa',montanha:'jardim',porto:'cais',templo:'jardim',favela:'pelourinho'}
  function venue(f){
    const art=f.design.arena
    return {id:'casa-'+f.id,name:art.name,art,base:floors[art.landscape]}
  }
  // Paint a deterministic stage card and use it as the actual background.
  function landscape(v){
    const d=v.art
    if(d.landscape==='dojo')return dojo(d)
    let seed=Array.from(d.name).reduce((n,c)=>n*31+c.charCodeAt(0)|0,1)
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
    return texture(1600,900,(c,w,h)=>{
      const rect=(col,...args)=>{c.fillStyle=col;c.fillRect(...args)}
      const path=(col,points)=>{
        c.fillStyle=col;c.beginPath()
        for(const p of points)c.lineTo(...p)
        c.closePath();c.fill()
      }
      const line=(col,x,y,X,Y,width=2)=>{
        c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=width;c.stroke()
      }
      const circle=(col,x,y,r)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
      const sky=c.createLinearGradient(0,0,0,650)
      sky.addColorStop(0,d.sky);sky.addColorStop(.82,d.horizon);sky.addColorStop(1,d.accent)
      rect(sky,0,0,w,h)
      if(d.time==='noite'||d.weather==='estrelas')for(let j=0;j<215;j++)circle('#fff7',rand()*w,rand()*361,rand()*2)
      const x=1100+rand()*160,y=d.time==='entardecer'?333:175
      const glow=c.createRadialGradient(x,y,45,x,y,328)
      glow.addColorStop(0,d.horizon);glow.addColorStop(1,'#ffda9200')
      rect(glow,0,0,w,660)
      circle(d.time==='noite'||d.landmark==='lua'?'#fffaff':'#fff2b7',x,y,82)
      for(let j=0;j<75;j++){
        const l=rand()*190+55,X=rand()*w,Y=rand()*370
        path(j%2?'#ffeab02b':'#29203d1c',[[X,Y],[X+l*.46,Y-l*.05],[X+l,Y+l*.016],[X+l*.27,Y+l*.026]])
      }
      const urban=['metropole','porto','favela'].includes(d.landscape)
      for(let j=0;j<4;j++){
        const col=['#40325155','#38295280','#282344c9','#1c1930'][j]
        const ridge=t=>353+54*j+Math.sin(t*.007+j)*54+Math.cos(t*.012+4*j)*24
        const pts=[[0,680]]
        for(let i=0;i<=w;i+=20)pts.push([i,ridge(i)-rand()*35])
        path(col,[...pts,[w,680]])
        if(urban&&j>0)for(let i=-10;i<w;){
          const bw=22+Math.floor(rand()*66),Y=(d.landscape==='favela'?ridge(i):492+31*j)-rand()*(d.landscape==='favela'?86:224)
          rect(col,i,Y,bw,665-Y);rect('#03081b44',i,Y,bw*.3,665-Y)
          rect(d.accent+'a6',i,Y,bw,3)
          if(rand()>.73)line(col,i+15,Y,i+15,Y-24,3)
          for(let a=8;a<bw-10;a+=13)for(let b=13;b<625-Y;b+=16)
            if(rand()>.48)rect(rand()>.4?'#ffde8eac':d.accent,i+a,Y+b,6,5)
          i+=bw+rand()*6
        }
      }
      function feature(kind,x,y,s){
        c.save();c.translate(x,y);c.scale(s,s)
        const dark='#121225',edge=d.accent
        if(kind==='ponte'){
          rect(dark,-700,-20,2100,17);rect(edge,-700,-6,2100,5)
          for(const k of [0,565]){
            for(let j=-7;j<=7;j++)line('#fff3bdad',k,-268,k+j*40,-20,2)
            rect(dark,k-8,-288,16,335);rect(edge,k+5,-288,3,261);circle('#ff6344',k,-291,5)
          }
        }else if(kind==='torre'||kind==='pagode'||kind==='templo'){
          rect(dark,-33,-320,66,320)
          for(let j=0;j<5;j++){
            const l=112-15*j,b=-62-j*59
            path(dark,[[-l,b-23],[-l*.89,b],[l*.89,b],[l,b-23],[0,b-64]])
            rect(edge,-l*.89,b,1.78*l,4)
            for(let i=-2;i<=2;i++)rect('#ffcf78',i*11,b+7,5,13)
          }
          line(dark,0,-368,0,-435,8)
        }else if(kind==='palmeira'){
          line(dark,0,0,38,-330,21)
          for(let i=0;i<9;i++){
            const X=Math.sin(i*TAU/9)*195,Y=Math.cos(i*TAU/9)*127-305
            path(dark,[[38,-330],[X*.62+23,Y-68],[X,Y],[X*.67,Y-28]])
          }
        }else if(kind==='cacto'){
          for(const sign of [-1,1]){
            line(dark,0,-93,sign*51,-113,28);line(dark,sign*51,-106,sign*51,-174+sign*14,28)
          }
          line(dark,0,0,0,-244,36);circle(dark,0,-244,18)
        }else if(kind==='cachoeira'){
          for(let i=-31;i<=31;i++)rect(i%2?edge:'#e2ffffa8',i*3,-260+rand()*36,4,300)
        }else if(kind==='navio'){
          path(dark,[[-220,-35],[227,-35],[177,23],[-160,23]])
          for(let j=0;j<4;j++)rect(dark,-131+j*25,-64-j*24,173-j*22,40)
        }else if(kind==='vulcao'){
          path(dark,[[-328,10],[-32,-275],[41,-275],[383,0]])
          path('#ff6330',[[-32,-275],[-123,-164],[0,-246],[79,-119],[41,-275]])
        }
        c.restore()
      }
      if(d.landscape==='templo')feature('pagode',331,612,1)
      if(['praia','floresta','sertao'].includes(d.landscape))for(const n of [110,254,1352,1532])feature(d.landscape==='sertao'?'cacto':'palmeira',n,638,rand()*.6+.7)
      feature(d.landmark,455,598,1.14)
      const water=['porto','metropole','praia','floresta'].includes(d.landscape)
      if(water){
        c.save();c.translate(0,840);c.scale(1,-.58)
        c.drawImage(c.canvas,0,141,1600,469,0,0,1600,409);c.restore()
        rect('#1324556e',0,603,w,245)
        for(let i=0;i<2500;i++)rect(i%2?'#ffe69845':d.accent+'55',rand()*w,603+rand()*193,rand()*40,rand()*3)
      }
      if(['neve','chuva','brasas'].includes(d.weather))for(let i=0;i<620;i++){
        const x=rand()*w,y=rand()*740
        if(d.weather==='chuva')line('#cee5ff69',x,y,x-7,y+22,1.4)
        else circle(d.weather==='neve'?'#ffffffba':'#ff9748',x,y,rand()*3)
      }
      for(let i=0;i<30000;i++)rect('#fff1',rand()*w,rand()*h,rand()*4,1)
    })
  }

  // Render the actual articulated model into the preview and roster portrait.
  let renderer
  function render(info,portrait=false,turn=0){
    renderer??=new T.WebGLRenderer({antialias:true,alpha:true})
    const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,20)
    const model=Fighters.build(scene,info.id,info)
    Fighters.pose(model,{x:0,y:0,walk:0,stun:0,face:1,flash:0},1.3,{menu:true})
    model.root.rotation.y=turn
    const scale=info.size*(portrait?.635:1.61)
    camera.left=-scale;camera.right=scale;camera.top=scale;camera.bottom=-scale
    camera.position.set(.11,info.size*(portrait?2.13:1.37),7)
    camera.updateProjectionMatrix()
    const dim=portrait?256:600
    renderer.setSize(dim,dim,false)
    renderer.render(scene,camera)
    const url=renderer.domElement.toDataURL()
    model.root.traverse(o=>{if(o.isMesh)o.geometry.dispose()})
    model.toon.dispose()
    return url
  }
  return {head,body,venue,landscape,render}
})()
