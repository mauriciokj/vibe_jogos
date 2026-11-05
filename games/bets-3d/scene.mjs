import * as T from './vendor/three.module.js';
import { BASES } from './model.mjs';
import { CameraDirector } from './camera.mjs';
export function createStreet(host) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6)); renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap; renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  host.appendChild(renderer.domElement);
  const scene = new T.Scene(); scene.background = new T.Color('#d9e5da'); scene.fog = new T.Fog('#d9e5da', 60, 110);
  const camera = new T.PerspectiveCamera(43, 1, 0.1, 140);
  const director=new CameraDirector(),cameraOccluders=[],occluderBox=new T.Box3();scene.add(camera);
  const sun = new T.DirectionalLight('#fff0cc', 3.5); sun.position.set(-18, 32, 16); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 26, bottom: -26, near: 0.1, far: 85 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.045;
  scene.add(sun, new T.HemisphereLight('#e0f3f6', '#9a836c', 2.1));
  const materials = new Map(), unitBox = new T.BoxGeometry(1, 1, 1);
  function mat(color) { if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.88 })); return materials.get(color); }
  function box(parent, color, x,y,z, sx,sy,sz) { const m = new T.Mesh(unitBox, mat(color)); m.position.set(x,y,z); m.scale.set(sx,sy,sz); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; }
  function mesh(parent, geo, color, x=0,y=0,z=0) { const m = new T.Mesh(geo, typeof color === 'string' ? mat(color) : color); m.position.set(x,y,z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; }
  function cylinder(parent, color, radius, height, x,y,z, sides=16) { return mesh(parent, new T.CylinderGeometry(radius,radius,height,sides),color,x,y,z); }
  function ring(parent, radius, color, x,y,z, thickness=.04) { const m = mesh(parent,new T.TorusGeometry(radius,thickness,5,64),color,x,y,z); m.rotation.x = -Math.PI/2; m.castShadow=false; return m; }
  function label(text, color='#183f43', bg='#f8f4e8', width=256) {
    const c=document.createElement('canvas'); c.width=width;c.height=64;const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,width,64);ctx.font='bold 25px Arial';ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(text,width/2,41);
    const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;const sp=new T.Sprite(new T.SpriteMaterial({map:tx,depthTest:false}));sp.scale.set(width/95,64/95,1);sp.renderOrder=10;return sp;
  }
  box(scene,'#d7ccaf',0,-.3,0,180,.5,150);
  box(scene,'#d9b68e',0,-.03,0,49,.12,31);
  // A narrow paved strip, bordered by warm dust and hand-drawn chalk.
  box(scene,'#b8b5a0',0,.01,-.4,44,.06,7.5);
  box(scene,'#e9d5ae',0,.07,-16.3,54,.25,2.4);box(scene,'#e9d5ae',0,.07,16.3,54,.25,2.4);
  let rnd=17;const rand=()=>{rnd=(Math.imul(rnd,1664525)+1013904223)>>>0;return rnd/4294967296;};
  const chipGeo=new T.BoxGeometry(.15,.015,.09),chips=new T.InstancedMesh(chipGeo,mat('#c4ad8b'),160),dummy=new T.Object3D();
  for(let i=0;i<160;i++){dummy.position.set((rand()-.5)*48,.055,(rand()-.5)*30);dummy.rotation.y=rand()*6.28;dummy.updateMatrix();chips.setMatrixAt(i,dummy.matrix);}scene.add(chips);
  for(let x=-23;x<24;x+=2.1){box(scene,'#c5b392',x,.11,-15.25,1.9,.22,.22);box(scene,'#c5b392',x,.11,15.25,1.9,.22,.22);}
  for(let x=-8;x<9;x+=1.3) box(scene,'#ebe4cc',x,.057,0,.68,.012,.065);
  const canMeshes=[],circleMeshes=[],safeDiscs=[];
  BASES.forEach((x,i)=>{
    ring(scene,1.36,'#f9efcf',x,.065,.4,.065);ring(scene,1.44,'#e6dfc7',x,.066,.4,.015);
    const disc=mesh(scene,new T.CircleGeometry(1.27,48),new T.MeshBasicMaterial({color:'#52a998',transparent:true,opacity:.16,depthWrite:false}),x,.061,.4);disc.rotation.x=-Math.PI/2;safeDiscs.push(disc);
    const c=new T.Group();c.position.set(x+(i?.75:-.75),.05,0);scene.add(c);
    const metal=new T.MeshStandardMaterial({color:'#c6d3cb',metalness:.65,roughness:.4});
    mesh(c,new T.CylinderGeometry(.31,.32,.78,24),metal,0,.41,0);
    cylinder(c,i?'#d65e43':'#1d7481',.324,.31,0,.44,0,24);
    cylinder(c,'#d9dfd3',.332,.045,0,.81,0,24);cylinder(c,'#d9dfd3',.332,.045,0,.035,0,24);
    for(const y of [.15,.2,.63,.68])ring(c,.32,'#87968d',0,y,0,.014).rotation.x=Math.PI/2;
    canMeshes.push(c);circleMeshes.push(label(`BASE ${i+1}`,'#365e5c','#efe9d4',160));circleMeshes[i].position.set(x,.2,-1.8);circleMeshes[i].scale.multiplyScalar(.75);scene.add(circleMeshes[i]);
  });
  // Pastel houses and local shop, all original procedural geometry.
  const houseColors=['#e4ac78','#82b7a9','#e0c885','#dca29a','#a7bba9','#dfbc8d'];
  function house(x,z,index) {
    const h=4.5+rand()*3,w=7.5,group=new T.Group();scene.add(group);group.position.set(x,0,z);
    box(group,houseColors[index%6],0,h/2,0,w,h,6);
    box(group,'#f0d7af',0,.3,0,w+.15,.6,6.1);
    box(group,'#b36f50',0,h+.2,0,w+.6,.4,6.7);
    box(group,'#eee2bc',0,h-.25,-3.05,w,.16,.1);
    const front=z<0?3.07:-3.07;
    box(group,'#526a5e',-1.8,1.35,front,1.4,2.7,.12);
    for(const wx of [.5,2.4]){box(group,'#f2e5c2',wx,2.8,front,1.4,1.6,.12);box(group,'#476f70',wx,2.8,front+(z<0?.08:-.08),1.15,1.3,.12);box(group,'#d4c9a4',wx,2.8,front+(z<0?.16:-.16),.06,1.3,.07);}
    if(h>6){for(const wx of [-2,1.5])box(group,'#79958d',wx,5.1,front,1.3,1.3,.15);}
    if(index===1){const sign=label('MERCEARIA DO ZÉ','#f8edcc','#276861',512);sign.scale.set(5.5,.69,1);sign.position.set(0,4.7,3.3);group.add(sign);box(group,'#f1cd68',0,3.8,3.8,7,.2,1.5);}
    box(group,'#a99a76',w/2+.4,1.0,0,.55,2,6);
  }
  [-22,-13,-4,5,14,23].forEach((x,i)=>house(x,-21,i));
  [-21,-12,13,22].forEach((x,i)=>house(x,22,i+2));
  function tree(x,z) {
    const g=new T.Group();g.position.set(x,0,z);scene.add(g);cameraOccluders.push(g);cylinder(g,'#896b4f',.26,3.7,0,1.7,0,8);
    for(const [a,b,c,s] of [[0,4,0,2],[1.1,3.6,0,1.5],[-.8,4.1,.6,1.6]]){const crown=mesh(g,new T.IcosahedronGeometry(s,1),'#648e67',a,b,c);crown.scale.y=1.2;}
    box(g,'#ba9e73',0,.18,0,2.2,.36,2.2);
  }
  tree(-24,-11);tree(21,-11);tree(-21,12);tree(22,11);tree(2,-17);
  for(const x of [-17,17]){box(scene,'#8f7356',x,.65,-13.8,3,.14,.75);box(scene,'#8f7356',x,1.13,-14.1,3,.75,.12);for(const dx of [-1,1])box(scene,'#4c675b',x+dx,.3,-13.8,.12,.6,.65);}
  const bannerMat=['#f3ce57','#d8795c','#6d9b91'];
  for(const z of [-12.5,13.5]){
    const pts=[];for(let i=0;i<=32;i++){const t=i/32;pts.push(new T.Vector3(-26+t*52,7.4-Math.sin(t*Math.PI)*1.6,z));}
    scene.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:'#626951'})));
    for(let i=0;i<24;i++){const t=(i+.5)/24,x=-26+t*52,y=7.4-Math.sin(t*Math.PI)*1.6;const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([-.45,0,0,.45,0,0,0,-.75,0],3));geo.computeVertexNormals();const f=mesh(scene,geo,new T.MeshStandardMaterial({color:bannerMat[i%3],side:T.DoubleSide,roughness:1}),x,y,z);f.rotation.y=-.2;}
    for(const x of [-26,26])cylinder(scene,'#69735f',.1,8,x,4,z,8);
  }
  const actors=[];const colors=['#287e8b','#287e8b','#d96548','#d96548'];const skin=['#b87850','#e0a475','#804f38','#c58c61'];
  for(let i=0;i<4;i++){
    const g=new T.Group();scene.add(g);
    const torso=mesh(g,new T.CylinderGeometry(.32,.37,.65,8),colors[i],0,1.23,0);
    const head=mesh(g,new T.SphereGeometry(.26,12,8),skin[i],0,1.91,0);
    mesh(g,new T.SphereGeometry(.27,12,8),'#423d31',0,2.04,-.05).scale.set(1,.55,1);
    box(g,colors[i],0,2.09,.04,.59,.09,.42);box(g,i%2?'#e5c76c':'#f1dfb0',0,1.43,.305,.38,.07,.05);
    const legs=[],arms=[];for(const s of [-1,1]){
      const l=new T.Group();l.position.set(s*.19,.94,0);g.add(l);box(l,'#364d50',0,-.25,0,.23,.5,.26);box(l,skin[i],0,-.57,0,.15,.24,.17);box(l,'#f0debd',0,-.73,.1,.24,.16,.4);legs.push(l);
      const a=new T.Group();a.position.set(s*.4,1.5,0);g.add(a);box(a,colors[i],0,-.11,0,.19,.25,.22);box(a,skin[i],0,-.4,0,.13,.4,.14);arms.push(a);
    }
    const batPivot=new T.Group();batPivot.position.set(.45,.8,.14);g.add(batPivot);
    const bat=box(batPivot,'#d8ac67',0,-.22,.02,.15,.91,.09);box(batPivot,'#75533b',0,.3,.02,.09,.25,.1);
    const select=ring(scene,.65,'#f4cc49',0,.075,0,.055);
    const title=label(['BIA','DAVI','LÉO','NINA'][i]);title.position.y=2.75;g.add(title);title.scale.multiplyScalar(.65);
    actors.push({group:g,torso,head,legs,arms,batPivot,bat,select,title,prev:new T.Vector2()});
  }
  const ball=mesh(scene,new T.SphereGeometry(.24,16,12),new T.MeshStandardMaterial({color:'#ffdf3b',emissive:'#a47000',emissiveIntensity:.35}));
  const ballShadow=mesh(scene,new T.CircleGeometry(.32,20),new T.MeshBasicMaterial({color:'#224d47',transparent:true,opacity:.3,depthWrite:false}));ballShadow.rotation.x=-Math.PI/2;
  const landing=ring(scene,.55,'#f8e178',0,.08,0,.045);const ballLabel=label('BOLA','#183f43','#ffdf55',128);ballLabel.scale.multiplyScalar(.75);scene.add(ballLabel);
  const spark=new T.Group();scene.add(spark);for(let i=0;i<8;i++){const m=box(spark,'#f6ca46',Math.cos(i/8*Math.PI*2)*.9,0,Math.sin(i/8*Math.PI*2)*.9,.15,.15,.3);m.rotation.y=-i/8*Math.PI*2;}
  // Camera-local hands and bat replace the hidden avatar in first person.
  const hands=new T.Group();camera.add(hands);
  const handMaterial=new T.MeshStandardMaterial({color:skin[0],roughness:.85});
  const hand=mesh(hands,new T.SphereGeometry(.095,12,8),handMaterial,0,0,0);hand.scale.set(1,1.1,1.4);
  const fpBatPivot=new T.Group();hands.add(fpBatPivot);
  box(fpBatPivot,'#d8ac67',0,.24,0,.13,.78,.085);box(fpBatPivot,'#75533b',0,-.2,0,.08,.25,.08);
  const heldBall=mesh(hands,new T.SphereGeometry(.13,16,12),'#ffdf3b',-.04,.03,-.07);
  hands.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});
  let viewState=null;
  function updateCamera(match){
    const pose=director.update(match,innerWidth,innerHeight);
    camera.position.set(pose.position.x,pose.position.y,pose.position.z);
    if(camera.fov!==pose.fov||camera.near!==pose.near){camera.fov=pose.fov;camera.near=pose.near;camera.updateProjectionMatrix();}
    camera.lookAt(pose.target.x,pose.target.y,pose.target.z);camera.updateMatrixWorld(true);
    return pose;
  }
  function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
  function spriteSize(sprite,px,d,maxWidth){const w=Math.min(maxWidth,d*2*Math.tan(camera.fov*Math.PI/360)*px/innerHeight);sprite.scale.set(w,w*.25,1);}
  addEventListener('resize',resize);resize();
  return { renderer, updateCamera, setCameraMode(mode){director.setMode(mode);}, getViewState(){return viewState?{...structuredClone(viewState),...director.snapshot()}:director.snapshot();}, render(match) {
    const pose=updateCamera(match),firstPerson=pose.effective==='first-person',menu=match.mode==='menu';
    const active=match.controlled;
    hands.visible=firstPerson;
    hands.position.set(innerWidth/innerHeight<.85?.2:.53,-.48,-.84);
    const swing=active.swing>0?Math.sin((.58-active.swing)/.58*Math.PI):0;
    hands.rotation.set(0,-swing*.7,firstPerson&&active.lifted?-.7:-swing*.8);
    fpBatPivot.visible=active.team===match.battingTeam;
    fpBatPivot.rotation.z=active.lifted?-.15:-.32;
    heldBall.visible=match.ball.holder===active.id&&active.team!==match.battingTeam;
    handMaterial.color.set(skin[active.id]);
    match.players.forEach((p,i)=>{
      const a=actors[i];a.group.position.set(p.x,0,p.z);const isBat=p.team===match.battingTeam;
      const walking=p.moving?Math.sin(match.time*14)*.6:0;a.legs[0].rotation.x=walking;a.legs[1].rotation.x=-walking;
      const facing=isBat?(p.home?-.5*Math.PI:.5*Math.PI):Math.atan2(match.ball.x-p.x,match.ball.z-p.z);
      a.group.rotation.y=facing;
      a.group.visible=!firstPerson||(p.id!==match.active&&Math.hypot(p.x-active.x,p.z-active.z)>.95);
      a.arms[0].rotation.x=walking*.5;a.arms[1].rotation.x=-walking*.5;
      a.batPivot.visible=isBat;
      if(p.swing>0){a.batPivot.rotation.set(0,(.58-p.swing)*11,-1.3);a.batPivot.position.y=1.15;}
      else if(match.run){a.batPivot.rotation.set(-.8,0,-.6);a.batPivot.position.y=1.1;}
      else if(p.lifted){a.batPivot.rotation.set(0,0,-1.5);a.batPivot.position.y=1.3;}
      else{a.batPivot.rotation.set(-.12,0,.12);a.batPivot.position.y=.7;}
      a.select.position.set(p.x,.078,p.z);a.select.visible=!firstPerson&&match.active===i;
      a.title.material.color.set(match.active===i?'#fff0a3':'#ffffff');
      a.title.visible=!menu;
      if(firstPerson)spriteSize(a.title,62,Math.hypot(p.x-camera.position.x,2.75-camera.position.y,p.z-camera.position.z),256/95*.65);else a.title.scale.set(256/95*.65,64/95*.65,1);
    });
    canMeshes.forEach((c,i)=>{c.rotation.z=match.canDown===i?Math.min(1.55,match.phaseTime*4):0;safeDiscs[i].material.color.set(match.safe(i)?'#3aa18e':'#db6747');safeDiscs[i].material.opacity=match.safe(i)?.18:.3;});
    const b=match.ball;ball.visible=!firstPerson||b.holder!==match.active;ball.position.set(b.x,b.y,b.z);ball.rotation.x=match.time*4;ballShadow.position.set(b.x,.085,b.z);ballShadow.scale.setScalar(1+b.y*.12);
    landing.position.set(b.x,.087,b.z);landing.visible=b.y>1.5;ballLabel.position.set(b.x,b.y+1.15,b.z);ballLabel.visible=!menu&&b.holder===null&&b.kind!=='dead';
    if(firstPerson){const d=camera.position.distanceTo(ballLabel.position),w=d*2*Math.tan(camera.fov*Math.PI/360)*54/innerHeight;ballLabel.scale.set(w,w*.5,1);}else ballLabel.scale.set(128/95*.75,64/95*.75,1);
    circleMeshes.forEach(label=>{if(firstPerson)spriteSize(label,48,camera.position.distanceTo(label.position),160/95*.75);else label.scale.set(160/95*.75,64/95*.75,1);});
    for(const obstacle of cameraOccluders){obstacle.visible=true;occluderBox.setFromObject(obstacle);obstacle.visible=!firstPerson||!occluderBox.expandByScalar(.12).containsPoint(camera.position);}
    spark.visible=!firstPerson&&!!match.run&&match.run.scored&&match.run.progress<.66;spark.position.set(0,1.6,.9);spark.rotation.y=match.time*4;
    const delta=new T.Vector3(b.x-camera.position.x,b.y-camera.position.y,b.z-camera.position.z),projected=new T.Vector3(b.x,b.y,b.z).project(camera);
    const bearing=Math.atan2(-delta.x*pose.forward.z+delta.z*pose.forward.x,delta.x*pose.forward.x+delta.z*pose.forward.z);
    viewState={...pose,ballDistance:Math.hypot(delta.x,delta.z),ballBearing:bearing,ballOnScreen:projected.z<1&&projected.z>-1&&Math.abs(projected.x)<.9&&Math.abs(projected.y)<.75,hiddenActors:actors.filter(a=>!a.group.visible).map((a)=>actors.indexOf(a)),ownBodyVisible:actors[match.active].group.visible,viewModelVisible:hands.visible,heldBallVisible:firstPerson&&heldBall.visible,worldBallVisible:ball.visible,hiddenObstacles:cameraOccluders.filter(o=>!o.visible).length};
    renderer.render(scene,camera);
  }, resize, dispose(){renderer.dispose();} };
}
