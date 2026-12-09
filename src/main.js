import {T,M,Batch,mat,canvas,poolMat,environment} from './model.js';
import {OrbitControls} from '../public/vendor/OrbitControls.js';
import {createStation} from './station.js';
import {createPlatformDisplays} from './platform-displays.js';
import {stationStructure} from './station-structure.js';
import {Traffic,fleet,railX,pathX,side,clamp,status,displayTime,rear,ease,stopZ} from './traffic.js';
import {createTrain,createTram,lightCabins} from './vehicles.js';
import {LiveBoard,compileBoard,liveActors,localClock,displayed,eventStatus,formatPlatform,trackLiveDepartures} from './live.js';
import {renderTrainCard} from './itinerary.js';
import {livePanel} from './live-panel.js';
import {passengers} from './life.js';
const $=q=>document.querySelector(q);
const icons={book:'M3 4q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1zM12 5v15',board:'M3 4h18v15H3zM6 8h4m3 0h5M6 12h4m3 0h5M7 20v1m10-1v1',sun:'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',cycle:'M5 10a7 7 0 0 1 12-4l2 2m0-4v4h-4M19 14a7 7 0 0 1-12 4l-2-2m0 4v-4h4',overview:'m2 10 10-6 10 6-10 6zM2 14l10 6 10-6',train:'M6 17V6q0-3 3-3h6q3 0 3 3v11q0 2-2 2H8q-2 0-2-2zM7 10h10M9 15h1m4 0h1M9 19l-3 3m9-3 3 3',hall:'M2 9l10-6 10 6zM4 20h16M6 10v7m6-7v7m6-7v7',layers:'m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',roof:'M2 12l10-6 10 6-10 6zM4 16v3l8 3 8-3v-3M12 2v5',camera:'M3 6h12v13H3zM15 10l6-3v11l-6-3',mouse:'M7 8a5 5 0 0 1 10 0v8a5 5 0 1 1-10 0zM12 4v5',pause:'M8 5v14m8-14v14',play:'m8 4 11 8-11 8z',close:'m5 5 14 14m0-14L5 19',moon:'M19 15A8 8 0 0 1 9 4a8 8 0 1 0 10 11'};
function drawIcons(el=document){el.querySelectorAll('i[data-icon]').forEach(i=>i.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[i.dataset.icon]+'"/></svg>')}
drawIcons();
const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.09,2200),view=$('#scene');
let renderer;
try{renderer=new T.WebGLRenderer({canvas:view,alpha:true,antialias:true,logarithmicDepthBuffer:true,powerPreference:'high-performance'})}catch(e){$('#loading').textContent='This diorama needs WebGL 2. Enable hardware acceleration and reload.';throw e}
renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.65));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.localClippingEnabled=true;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.19;
const env=await environment(renderer);scene.environment=env.texture;
const hemi=new T.HemisphereLight('#d9e8fc','#938375',1.18);scene.add(hemi);
const sun=new T.DirectionalLight('#ffd29c',3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-215,right:215,top:232,bottom:-232,near:1,far:720});sun.shadow.normalBias=.1;sun.shadow.bias=-.00015;sun.target.position.set(0,0,-59);scene.add(sun,sun.target);
const soft=new T.DirectionalLight('#c2d1e5',.6);soft.position.set(80,100,-120);scene.add(soft);
const structure=await stationStructure().catch(error=>{console.warn(error);return null});
const beforeStation=new Set(scene.children),station=createStation(scene,structure);
const architecture=scene.children.filter(m=>!beforeStation.has(m));
const sim=new Traffic(),trains=sim.trains.map(s=>createTrain(scene,s)),tram=createTram(scene),crowd=passengers(scene,sim);
const feed=new LiveBoard(),extraModels=new Map(),departures=new Map();
let liveMode=false,boardKind='departure',liveData={calls:[],conditions:[]},actors=[],catalogKey='',callsById=new Map(),actorByType=new Map();
const hideModel=(model,template)=>model.update({...template,state:'away',z:rear-14,doors:0,reverse:false});
function playLive(now){
 feed.poll();
 const stamp=feed.revision+'/'+Math.floor(now/10);
 if(stamp!==catalogKey){
  catalogKey=stamp;liveData=feed.index?compileBoard(feed.index,feed.feeds,now):{calls:[],conditions:[]};
  callsById=new Map(liveData.calls.map(call=>[call.id,call]));
 }
 actors=trackLiveDepartures(callsById,liveActors(liveData.calls,now,fleet,stopZ,rear),actors,departures,now,rear);
 actorByType.clear();
 const used=new Set(),counts=new Map();
 for(const actor of actors){
  const first=!actorByType.has(actor.type),i=fleet.findIndex(s=>s.type===actor.type);
  if(first){actorByType.set(actor.type,actor);trains[i].update(actor)}
  else{
   const slot=(counts.get(actor.type)??0)+1;counts.set(actor.type,slot);
   const key=actor.type+'/'+slot;used.add(key);
   if(!extraModels.has(key))extraModels.set(key,{model:createTrain(scene,actor),template:actor});
   extraModels.get(key).model.update(actor);
  }
 }
 for(const [i,t] of fleet.entries())if(!actorByType.has(t.type))hideModel(trains[i],t);
 for(const [key,item] of extraModels)if(!used.has(key))hideModel(item.model,item.template);
}
const hallLight=new T.PointLight('#ffdba3',120,40,1.45);hallLight.position.set(-14,6,74);scene.add(hallLight);
const gLight=new T.PointLight('#ffdfaa',55,32,1.3);gLight.position.set(29,-1.7,140.8);scene.add(gLight);
const shadowTex=canvas(128,128,(g)=>{const a=g.createRadialGradient(64,64,1,64,64,63);a.addColorStop(0,'rgba(0,0,0,.70)');a.addColorStop(.58,'rgba(0,0,0,.43)');a.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=a;g.fillRect(0,0,128,128)});
const groundShadow=new T.Mesh(new T.PlaneGeometry(375,670),new T.MeshBasicMaterial({map:shadowTex,transparent:true,opacity:.73,depthWrite:false}));groundShadow.rotation.x=-Math.PI/2;groundShadow.position.set(10,-20,-62);scene.add(groundShadow);
const ctrl=new OrbitControls(camera,view);ctrl.enableDamping=true;ctrl.dampingFactor=.18;ctrl.minDistance=1.1;ctrl.maxDistance=1250;ctrl.maxPolarAngle=Math.PI*.94;ctrl.zoomToCursor=false;ctrl.panSpeed=.9;ctrl.rotateSpeed=.55;
const amber=mat('#d36a43',.4,0,{emissive:'#ff3b18',emissiveIntensity:2}),green=mat('#89d8a2',.4,0,{emissive:'#4eff7b',emissiveIntensity:1.75});
function routeDevices(){
 const b=new Batch(),devices=[],inbound=[];
 for(const [route,x] of [['west',-48],['central',-17],['east',22]]){
  b.cyl(M.iron,x-2.05,2,-291,.18,4);b.box(M.black,x-2.05,4.14,-291,.73,1.12,.34);
  const lens=new T.Mesh(new T.SphereGeometry(.21,12,8),amber);lens.position.set(x-2.05,4.25,-291.18);scene.add(lens);inbound.push({route,lens})
 }
 for(const s of sim.trains){
 const x=railX(s.track)-side(s.track)*1.85,z=-161;
 b.cyl(M.iron,x,2.1,z,.17,4.2);b.box(M.black,x,4.29,z,.77,1.22,.36);
 const lamp=new T.Mesh(new T.SphereGeometry(.21,12,8),amber);lamp.position.set(x,4.43,z+.19);scene.add(lamp);
 const blades=[-1,1].map(k=>{const mesh=new T.Mesh(new T.BoxGeometry(.102,.12,7.8),M.steel);scene.add(mesh);return {k,mesh}});
 const xx=pathX(s.track,-269);b.box(M.iron,xx-2,.21,-269,.69,.29,.88);b.box(M.steel,xx,.22,-269,3.8,.07,.085);devices.push({s,lamp,blades});
 }b.finish(scene);return ()=>{for(let {route,lens} of inbound)lens.material=!liveMode&&sim.locks.get(route)?.state==='arrival'?green:amber;for(let {s,lamp,blades} of devices){
 const active=!liveMode&&sim.locks.get(s.route)===s;lamp.material=active&&s.state==='departure'?green:amber;
 const z=-266,a=pathX(s.track,z-4),c=pathX(s.track,z+4);for(const {k,mesh} of blades){const throwDist=(active===(k===1))?.02:.24;
 mesh.position.set((a+c)/2+k*(.715-throwDist/2),.315,z);mesh.rotation.y=Math.atan2(c-a+k*throwDist,8)}
 }}
}const devices=routeDevices();
// Same timetable drives the canvas departure board in the head concourse and the HTML panel.
const platformDisplays=createPlatformDisplays(scene);
const boardCanvas=document.createElement('canvas');boardCanvas.width=1024;boardCanvas.height=384;const boardCtx=boardCanvas.getContext('2d'),boardTexture=new T.CanvasTexture(boardCanvas);boardTexture.colorSpace=T.SRGBColorSpace;
const boardM=mat('#ffffff',.54,.02,{map:boardTexture,emissive:'#ffffff',emissiveMap:boardTexture,emissiveIntensity:.7});
for(let z of [59.22,59.42]){const display=new T.Mesh(new T.PlaneGeometry(7.5,2.4),boardM);display.position.set(-12,5.25,z);if(z<59.3)display.rotation.y=Math.PI;scene.add(display)}
// The inset station clock displays hours above minutes, as in the façade reference.
const clockFace=document.createElement('canvas');clockFace.width=96;clockFace.height=160;
const clockPaint=clockFace.getContext('2d'),clockMap=new T.CanvasTexture(clockFace);clockMap.colorSpace=T.SRGBColorSpace;
const clockMesh=new T.Mesh(new T.PlaneGeometry(1.38,2.32),mat('#d6d5bd',.64,.06,{map:clockMap,emissive:'#d6cdb9',emissiveMap:clockMap,emissiveIntensity:.23}));
clockMesh.position.set(1.2,6.65,structure?90.1:88.62);scene.add(clockMesh);let clockKey='';
const boardSupport=new Batch();boardSupport.box(M.black,-12,5.25,59.32,7.76,2.65,.16);for(let xx of [-14.7,-9.3])boardSupport.box(M.iron,xx,8.25,59.32,.11,2,.12);boardSupport.finish(scene);
let paused=false,speed=1,lightingOffset=0,lightPhase=0,viewId='overview',tour=true,manualUntil=0,interacting=false,roofCut=false,autoCut=false,tourAge=0,drawer=null;
const V=(x,y,z)=>new T.Vector3(x,y,z),openingTarget=V(0,2,-47),openVector=V(277,202,391);
function overview(){
 const aspect=camera.aspect;if(aspect<.78)return [openingTarget.clone().addScaledVector(V(86,259,351),1.12/aspect),openingTarget.clone()];
 const factor=aspect<1.6?1.29/aspect+.19:1.02;
 return [openingTarget.clone().addScaledVector(openVector,factor),openingTarget.clone()]
}
let subject=null,selectedTrain=null,following=false;
function activeAtThroat(){
 return (liveMode?actors:sim.trains).find(s=>{
  if(s.state==='arrival')return s.z>rear&&s.z<-176;
  if(s.state==='departure'){let lead=s.z-s.length;return lead<-168&&lead>rear}
  return false
 })
}
function pickService(){
 const list=liveMode?actors:sim.trains;
 if(selectedTrain){const found=list.find(s=>liveMode?s.id===selectedTrain.id:s===selectedTrain);if(found)return found}
 return list.find(s=>s.state==='dwell'&&s.doors>.5)||list.find(s=>s.state==='arrival'&&s.z>-140)||list[0];
}
function shot(name,drift=0){
 if(name==='overview')return overview();
 if(name==='east')return [V(91,26,-100),V(62.5,1.8,-175)];
 if(name==='gallery')return [V(13+drift*4,-1.15,168),V(4,-3.27,139.7)];
 if(name==='passage')return [V(-10+drift*2,-3.39,141.76),V(14,-3.16,137.95)];
 if(name==='tickets')return [V(-.8,2.8,62.2),V(-.8,4.6,86)];
 if(name==='concourse')return [V(-20+drift*1.7,2.95,76+drift*1.1),V(-7.3,3.38,57.4)];
 const s=name==='approach'?(liveMode?activeAtThroat():(subject||activeAtThroat()||sim.trains[1])):pickService();
 if(!s)return [V(61,3,44),V(58,2,10)];const k=side(s.track);
 if(name==='approach'){let z=clamp(s.state==='departure'?s.z-s.length:s.z,-283,30),xx=pathX(s.track,z);return [V(xx-16,9,z+21),V(xx,2.4,z-4)]}
 let z=s.state==='away'?49:Math.max(rear+10,s.z),x=pathX(s.track,z);return [V(x+k*(s.track===3?8.2:5.7),2.57,z+(s.track===3?7.4:9.3)-drift*1.6),V(x+.15*k,2.15,z-12.5-drift*2)]
}
function setRoof(){station.roof.visible=!(roofCut||autoCut);$('#roof').setAttribute('aria-pressed',String(!station.roof.visible));$('#roof span').textContent=station.roof.visible?'Cut roof':'Restore roof'}
function highlight(name){if(name==='passage')name='gallery';document.body.classList.toggle('inside', name!=='overview');document.querySelectorAll('[data-view]').forEach(b=>{b.classList.toggle('sel',b.dataset.view===name);b.setAttribute('aria-pressed',String(b.dataset.view===name))})}
let transition=null;
const navKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','PageUp','PageDown']);
const heldKeys=new Set(),walkOffset=new T.Vector3(),walkView=new T.Vector3(),walkAngles=new T.Spherical(),forward=new T.Vector3(),strafe=new T.Vector3();
const axis=(plus,minus)=>Number(heldKeys.has(plus))-Number(heldKeys.has(minus));
function walk(dt){
 walkView.subVectors(camera.position,ctrl.target);
 walkAngles.setFromVector3(walkView);
 walkAngles.theta-=axis('ArrowRight','ArrowLeft')*dt*1.35;
 walkAngles.phi=clamp(walkAngles.phi+axis('ArrowUp','ArrowDown')*dt*1.05,.08,ctrl.maxPolarAngle);
 walkView.setFromSpherical(walkAngles);
 ctrl.target.copy(camera.position).sub(walkView);
 forward.set(-Math.sin(walkAngles.theta),0,-Math.cos(walkAngles.theta));
 strafe.set(Math.cos(walkAngles.theta),0,-Math.sin(walkAngles.theta));
 walkOffset.copy(forward).multiplyScalar(axis('KeyW','KeyS')).addScaledVector(strafe,axis('KeyD','KeyA')).normalize();
 walkOffset.multiplyScalar(dt*clamp(camera.position.y*.35,5,45));
 walkOffset.y=dt*axis('PageUp','PageDown')*clamp(Math.abs(camera.position.y)*.45,3.8,55);
 camera.position.add(walkOffset);ctrl.target.add(walkOffset);
}
function go(name,duration=1.6){
 viewId=name;autoCut=false;setRoof();highlight(name);transition={from:camera.position.clone(),target:ctrl.target.clone(),elapsed:0,duration,name};
}
function move(dt){
 if(heldKeys.size)walk(Math.min(dt,.06));
 else if(transition){let a=transition;a.elapsed+=dt;let f=ease(clamp(a.elapsed/a.duration)),[pos,target]=shot(a.name);camera.position.lerpVectors(a.from,pos,f);ctrl.target.lerpVectors(a.target,target,f);if(f===1)transition=null}
 else if(following&&!interacting&&viewId==='platform'){
  if(liveMode&&!actors.some(actor=>actor.id===selectedTrain?.id)){following=false;manualUntil=performance.now()+6500}
  else{
   const [pos,target]=shot('platform');camera.position.lerp(pos,1-Math.exp(-dt*2));ctrl.target.lerp(target,1-Math.exp(-dt*2));
  }
 }
 else if(tour&&!interacting&&performance.now()>manualUntil){
  tourAge+=dt;
  const stages=[['overview',27],['approach',15],['platform',16],['concourse',15],['gallery',8],['passage',7],['overview',18]];
  let elapsed=tourAge%106,index=0;while(elapsed>stages[index][1]&&index<stages.length-1){elapsed-=stages[index][1];index++}
  let name=stages[index][0];if(name==='approach'&&viewId==='overview'){
   subject=activeAtThroat();if(!subject){if(liveMode)name='platform';else{tourAge-=elapsed+.001;name='overview'}}
  }
  if(name!==viewId)go(name,3.1);else{let [pos,target]=shot(name,Math.sin(elapsed*.10));camera.position.lerp(pos,1-Math.exp(-dt*.68));ctrl.target.lerp(target,1-Math.exp(-dt*.68))}
 }
 ctrl.update();
}
ctrl.addEventListener('start',()=>{following=false;interacting=true;manualUntil=Infinity;transition=null});
ctrl.addEventListener('end',()=>{interacting=false;manualUntil=performance.now()+6500});
function resize(){const w=view.clientWidth,h=view.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);if(viewId==='overview'&&!interacting&&performance.now()>manualUntil){const [p,t]=overview();camera.position.copy(p);ctrl.target.copy(t);ctrl.update()}}
window.addEventListener('resize',resize);resize();
function lighting(){
 // Separate accelerated exhibition sun cycle and timetable both derive from sim.time.
 const [lh,lm]=liveMode?localClock(Date.now()/1000).split(':').map(Number):[0,0];
 const phaseTime=liveMode?(lh+lm/60-12)/24-1/(2*Math.PI):sim.time/960+.045;
 lightPhase=((phaseTime+lightingOffset)%1+1)%1;
 const altitude=Math.cos(lightPhase*2*Math.PI+1.00),day=clamp((altitude+.32)/.72),glow=1-day;
 sun.position.set(-153,32+Math.max(altitude,0)*238,91);sun.intensity=.12+day*2.88;
 sun.color.setRGB(1,.70+day*.091+Math.max(altitude,0)*.20,.46+day*.10+Math.max(altitude,0)*.39);
 hemi.intensity=.32+day*.65;hemi.color.setRGB(.54+day*.24,.65+day*.19,.98);soft.intensity=.29+.35*day;scene.environmentIntensity=.14+.46*day;
 M.lamp.emissiveIntensity=.75+glow*3.1;M.glassRoof.emissiveIntensity=.07+glow*.61;M.darkGlass.emissiveIntensity=.026+glow*.52;lightCabins(.016+glow*.21);poolMat.opacity=.06+glow*.87;hallLight.intensity=22+glow*26;gLight.intensity=12+glow*14;
 const phase=altitude>.42?'Daylight':altitude>-.09?'Golden hour':altitude>-.5?'Blue hour':'Night';
 $('#skyText').textContent=phase;$('#sky i').dataset.icon=phase==='Night'?'moon':'sun';drawIcons($('#sky'));$('#sky').title='Change lighting · '+phase
}
let boardKey='',drawerKey='',cardId=null;
function openCard(id){cardId=id;panel('card');$('#drawer').scrollTop=0;$('#close').focus({preventScroll:true})}
function paintCard(){
 const actor=liveMode?actors.find(s=>s.id===cardId):sim.trains.find(s=>s.type===cardId);
 const call=liveMode?liveData.calls.find(c=>c.id===cardId):null;
 if(!call&&!actor){panel('board');return}
 const key=[cardId,catalogKey,actor?.id,actor?.code,call?.rtTrack].join('|');
 if(drawerKey!==key){drawerKey=key;renderTrainCard($('#drawerBody'),call,actor)}
}
const raycaster=new T.Raycaster();
function pickTrain(event){
 camera.updateMatrixWorld();
 const rect=view.getBoundingClientRect();
 raycaster.far=Infinity;raycaster.setFromCamera(new T.Vector2((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2),camera);
 const hits=[...trains,...Array.from(extraModels.values(),v=>v.model)].map(m=>m.pick(raycaster)).filter(Boolean).sort((a,b)=>a.distance-b.distance);
 if(!hits.length)return;
 raycaster.far=hits[0].distance-.02;
 const opaque=[];
 for(const node of architecture)node.traverseVisible(obj=>{if(obj.isMesh&&!obj.material.transparent)opaque.push(obj)});
 if(raycaster.intersectObjects(opaque,false).length)return;
 const s=hits[0].service;openCard(liveMode?s.id:s.type);
}
let press=null;
view.addEventListener('pointerdown',e=>{
 if(e.isPrimary&&e.button===0){view.focus({preventScroll:true});press={id:e.pointerId,x:e.clientX,y:e.clientY}}
 else press=null;
});
view.addEventListener('pointermove',e=>{if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>7)press=null});
view.addEventListener('pointercancel',()=>{press=null});
view.addEventListener('pointerup',e=>{const tap=press&&press.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)<=7;press=null;if(tap)pickTrain(e)});

function refreshBoard(){
 const now=Date.now()/1000,list=[...sim.trains].sort((a,b)=>a.scheduled-b.scheduled),current=liveMode?localClock(now):displayTime(sim.time);
 const calls=liveMode?displayed(liveData.calls,boardKind,now):[];
 const rows=liveMode?calls.map(c=>({time:localClock(c[boardKind].plan??c[boardKind].when),code:c.cat+' '+c.number,to:boardKind==='arrival'?c.from:c.to,track:formatPlatform(c[boardKind]),status:eventStatus(c,c[boardKind])})):
 list.map(s=>({time:displayTime(s.scheduled),code:s.code,to:s.to,track:s.track,status:status(s)}));
 const arrivals=liveMode&&boardKind==='arrival';
 const platformRows=arrivals?displayed(liveData.calls,'departure',now).map(c=>({
  track:c.departure.platform.track,time:localClock(c.departure.plan??c.departure.when),to:c.to,code:c.cat+' '+c.number,status:eventStatus(c,c.departure)
 })):rows.map((r,i)=>({...r,track:liveMode?calls[i].departure.platform.track:r.track}));
 platformDisplays(platformRows,liveMode?actors:sim.trains,current);
 const key=JSON.stringify([liveMode,arrivals,current,rows.slice(0,4)]);
 if(key!==boardKey){
  boardKey=key;const g=boardCtx;g.fillStyle='#182122';g.fillRect(0,0,1024,384);g.fillStyle='#e7e8d8';g.font='600 40px Arial';g.fillText(arrivals?'ARRIVI   /   Arrivals':'PARTENZE   /   Departures',27,51);g.font='27px monospace';g.fillStyle='#d5af63';g.fillText(current,902,47);
  g.font='20px monospace';g.fillText('ORA      TRENO        '+(arrivals?'PROVENIENZA':'DESTINAZIONE')+'                 BIN.',27,99);
  rows.slice(0,4).forEach((r,i)=>{const y=144+i*63;g.fillStyle='#dbb776';g.font='bold 29px monospace';g.fillText(r.time,27,y);g.fillText(r.code,164,y,210);g.fillText(r.to,398,y,490);g.fillText(String(r.track),915,y,98);g.font='17px monospace';g.fillStyle='#b8c2ad';g.fillText(r.status.toUpperCase(),398,y+21)});boardTexture.needsUpdate=true;
 }
 if(clockKey!==current){clockKey=current;const [hh,mm]=current.split(':');clockPaint.fillStyle='#313936';clockPaint.fillRect(0,0,96,160);
  clockPaint.font='bold 64px Georgia';clockPaint.textAlign='center';clockPaint.fillStyle='#e7e6d6';clockPaint.fillText(hh,48,69);clockPaint.fillText(mm,48,143);clockMap.needsUpdate=true}
 $('#time').textContent=current;
 if(drawer==='card'){paintCard();return}
 if(drawer!=='board')return;
 const panelKey=liveMode?key+catalogKey+actors.map(a=>a.id+a.state).join('|'):key;
 if(drawerKey===panelKey)return;drawerKey=panelKey;
 $('#drawerBody').classList.toggle('liveBoard',liveMode);
 if(liveMode)livePanel($('#drawerBody'),liveData,feed,boardKind,now,actors);
 else $('#drawerBody').innerHTML='<h2>Partenze simulate</h2>'+list.map(s=>'<button class="service" data-train="'+s.type+'" title="Segui '+s.name+'"><strong>'+displayTime(s.scheduled)+'</strong><b>'+s.to+'</b><small class="track">Bin. '+s.track+'</small><small class="sub">'+s.code+' · '+s.name+' · '+status(s)+'</small></button>').join('')+'<p>Seleziona un treno per seguirlo. Orario di fantasia.</p>';

}
function panel(which){
 drawer=which;drawerKey='';$('#drawer').classList.toggle('trainCard',which==='card');$('#drawer').hidden=!which;
 for(let b of document.querySelectorAll('[data-drawer]'))b.setAttribute('aria-expanded',String(which===b.dataset.drawer));
 if(!which)return;$('#drawerKicker').textContent=which==='board'?'FIRENZE S.M.N.':'ARCHITECTURE & ROLLING STOCK';
 if(which==='card'){$('#drawerKicker').textContent=liveMode?'STAZIONE LIVE':'SIMULAZIONE';paintCard();return}
 if(which==='board')refreshBoard();else $('#drawerBody').innerHTML='<h2>Field notes</h2><p>The Gruppo Toscano’s 1935 terminus faces the apse of Santa Maria Novella. Seven strips of glass carry light across the ticket hall and down its stepped façade.</p><dl><dt>At platform level</dt><dd>A marble cross-concourse links tracks 5–16. East of track 16, the walkway continues to the staggered buffers of tracks 17 and 18. The western wing serves 1A–4, with buffers set back at two different distances.</dd><dt>Below the piazza</dt><dd>The section follows the shopping passage toward the exits for the basilica, Piazza dell’Unità and Via de’ Panzani.</dd><dt>On the rails</dt><dd>Eight-car Frecciarossa 1000, nine-car Frecciargento ETR 485, five-car Regionale Rock and eleven-car Italo AGV 575. The services follow a fictional timetable.</dd></dl><p><a href="./SOURCES.md" target="_blank" rel="noopener">Reference register & credits ↗</a></p>';
}
function setMode(enabled){
 if(liveMode===enabled){if(enabled)panel('board');return}
 liveMode=enabled;following=false;selectedTrain=null;subject=null;catalogKey='';drawerKey='';lightingOffset=0;cadence=-2;nightTick=-1;
 $('#modeLive').setAttribute('aria-pressed',String(enabled));$('#modeSim').setAttribute('aria-pressed',String(!enabled));
 $('.playback').hidden=enabled;$('#clockMode').textContent=enabled?'LIVE':'SIM';
 if(enabled){playLive(Date.now()/1000);panel('board')}
 else{feed.stop();departures.clear();actors=[];for(const item of extraModels.values())hideModel(item.model,item.template);panel(null)}
 go('overview');tourAge=0;lighting();refreshBoard();
}
$('#modeLive').onclick=()=>setMode(true);$('#modeSim').onclick=()=>setMode(false);
$('#drawerBody').addEventListener('click',e=>{
 const tab=e.target.closest('[data-kind]');if(tab){boardKind=tab.dataset.kind;refreshBoard();return}
 const action=e.target.closest('[data-action]')?.dataset.action;
 if(action==='board'){panel('board');return}
 const boardRow=e.target.closest('[data-call]');
 if(boardRow){
  const actor=actors.find(s=>s.id===boardRow.dataset.call&&s.state==='dwell');
  if(actor)followTrain(actor);
  openCard(boardRow.dataset.call);return;
 }
 const row=e.target.closest('[data-train]');
 if(action!=='follow'&&!row)return;
 selectedTrain=liveMode?actors.find(s=>s.id===cardId):sim.trains.find(s=>s.type===(row?.dataset.train??cardId));
 if(!selectedTrain)return;
 followTrain(selectedTrain);panel(null);view.focus({preventScroll:true})
});
function followTrain(actor){
 selectedTrain=actor;following=true;go('platform');tourAge=44;manualUntil=performance.now()+9000;
}
document.querySelectorAll('[data-drawer]').forEach(b=>b.onclick=()=>panel(drawer===b.dataset.drawer?null:b.dataset.drawer));
function closePanel(){panel(null);view.focus({preventScroll:true})}
$('#close').onclick=closePanel;
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{following=false;selectedTrain=null;tourAge=({overview:0,platform:44,east:0,concourse:60,tickets:62,gallery:75})[b.dataset.view];manualUntil=performance.now()+6500;go(b.dataset.view);panel(null)});
$('#roof').onclick=()=>{roofCut=station.roof.visible;autoCut=false;setRoof()};
$('#tour').onclick=()=>{following=false;tour=!tour;$('#tour').setAttribute('aria-pressed',String(tour));if(tour){tourAge=0;manualUntil=0;go('overview')}else transition=null};
$('#pause').onclick=()=>{paused=!paused;const btn=$('#pause');btn.setAttribute('aria-label',paused?'Resume simulation':'Pause simulation');btn.title=btn.getAttribute('aria-label');btn.innerHTML='<i data-icon="'+(paused?'play':'pause')+'"></i>';drawIcons(btn);$('#live').style.background=paused?'#938c80':''};
$('#speed').onclick=()=>{speed=speed===1?3:speed===3?8:1;$('#speed').textContent=speed+'×'};
$('#sky').onclick=()=>{const phases={Daylight:.045,'Golden hour':.145,'Blue hour':.34,Night:.84};lightingOffset+=phases[$('#skyText').textContent]-lightPhase;lighting()};
window.addEventListener('keydown',e=>{
 if(e.code==='Escape'&&drawer){closePanel();return}
 if(!e.altKey&&!e.ctrlKey&&!e.metaKey&&navKeys.has(e.code)&&!e.target.closest?.('input,textarea,select,[contenteditable],#drawer')){
  e.preventDefault();heldKeys.add(e.code);transition=null;following=false;
  tour=false;$('#tour').setAttribute('aria-pressed','false');
  return;
 }
 if(document.activeElement!==view)return;
 if(!liveMode&&e.code==='Space'){e.preventDefault();$('#pause').click()}
 if(e.code==='Home'){e.preventDefault();go('overview')}
});
window.addEventListener('keyup',e=>heldKeys.delete(e.code));
window.addEventListener('blur',()=>heldKeys.clear());
let last=performance.now(),cadence=-2,nightTick=-1,real=0,slowTime=0;
const inspecting=new URLSearchParams(location.search).has('inspect');

function render(now){
 const dt=Math.max(0,Math.min((now-last)/1000,.55));last=now;real+=dt;
 if(!inspecting&&real>5){slowTime=dt>.047?slowTime+dt:Math.max(0,slowTime-dt*.42);
 if(slowTime>3&&renderer.getPixelRatio()>.72){renderer.setPixelRatio(Math.max(.72,renderer.getPixelRatio()*.86));slowTime=0}}
 if(!liveMode&&!paused)sim.advance(dt*speed);
 if(liveMode)playLive(Date.now()/1000);else for(let i=0;i<trains.length;i++)trains[i].update(sim.trains[i]);
 const activity=liveMode?real:sim.time;tram(activity);devices();
 if(Math.floor(activity*16)!==cadence){crowd(activity,liveMode?actorByType:null);cadence=Math.floor(activity*16)}
 if(Math.floor(real*3)!==nightTick){lighting();refreshBoard();nightTick=Math.floor(real*3)}
 move(dt);$('#needle').style.transform='rotate('+(-ctrl.getAzimuthalAngle()*180/Math.PI-33)+'deg)';renderer.render(scene,camera);$('#loading').hidden=true
}
renderer.setAnimationLoop(render);
// Deterministic capture and replay entry points for the included verification driver.
if(new URLSearchParams(location.search).has('inspect'))window.atlasInspect={
 at(position,target){tour=false;transition=null;camera.position.fromArray(position);ctrl.target.fromArray(target);ctrl.update();renderer.render(scene,camera)},
 director(seconds){tour=true;manualUntil=0;interacting=false;const seen=[];for(let i=0;i<seconds*10;i++){sim.advance(.3);move(.1);if(seen.at(-1)!==viewId)seen.push(viewId)}return seen},
 shot(name,phase,type){document.body.classList.add('still');$('#tour').setAttribute('aria-pressed','false');$('#pause').innerHTML='<i data-icon="play"></i>';$('#pause').setAttribute('aria-label','Resume simulation');drawIcons($('#pause'));selectedTrain=sim.trains.find(s=>s.type===type)||null;tour=false;paused=true;interacting=false;transition=null;viewId=name;autoCut=false;setRoof();highlight(name);let [p,t]=shot(name);camera.position.copy(p);ctrl.target.copy(t);ctrl.update();lightingOffset=phase-sim.time/960-.045;lighting();render(performance.now())},
 advance(seconds){sim.advance(seconds);render(performance.now())},
 state(){return {time:sim.time,camera:camera.position.toArray(),target:ctrl.target.toArray(),events:sim.events,services:sim.trains.map(s=>({state:s.state,z:s.z,doors:s.doors,type:s.type,reverse:s.reverse,held:!!s.held})),draws:renderer.info.render.calls,triangles:renderer.info.render.triangles}}
};
