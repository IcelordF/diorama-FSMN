import {T,M,Batch,canvas,mat,label} from './model.js';
import {buffer,railX,side} from './traffic.js';
import {vehicleSegments,powerCar} from './vehicles.js';

function screen(parent,x,y,z,w,h,material){
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material);
 mesh.position.set(x,y,z);parent.add(mesh);
 const back=new T.Mesh(mesh.geometry,material);
 back.position.set(x,y,z-.18);back.rotation.y=Math.PI;parent.add(back);
 return [mesh,back];
}

function ledMaterial(texture,level){
 return mat('#ffffff',.72,0,{map:texture,emissive:'#ffffff',emissiveMap:texture,emissiveIntensity:level});
}

export function createPlatformDisplays(scene){
 const fixtures=new Batch(),heads=[],sectors=[];
 const sectorMaterials=Array.from({length:12},(_,n)=>ledMaterial(canvas(128,96,g=>{
  g.fillStyle=n?'#a21d22':'#271d1c';g.fillRect(0,0,128,96);
  if(!n)return;
  g.fillStyle='#ffebdc';g.textAlign='center';g.font='12px Arial';g.fillText('CARROZZA',64,25);g.font='bold 54px Arial';g.fillText(n,64,78);
 }),.53));
 for(let n=0;n<=18;n++){
  const track=n===0?'1A':String(n),k=side(n),x=railX(n)+k*3.35,z=buffer(n)-5.8;
  const mounting=n>=17?4.7:5.48;
  fixtures.box(M.black,x,4.43,z-.09,2.7,.98,.17);
  fixtures.box(M.iron,x,4.98,z-.09,.16,.66,.16);
  if(n>=17)fixtures.box(M.iron,x+k*1.6,2.63,z,.14,4,.14);
  fixtures.box(M.iron,x+k*.85,4.9,z,1.8,.12,.17);
  const texture=canvas(560,200,()=>{});
  screen(scene,x,4.43,z,2.58,.87,ledMaterial(texture,.66));
  heads.push({track,texture,last:''});
  const tx=x+k*.63,tz=z-4;
  fixtures.box(M.black,tx,1.99,tz,.82,2.58,.28);
  fixtures.box(M.steel,tx,.82,tz,1.05,.08,.53);
  label(fixtures,'BINARIO',tx,2.95,tz+.16,.7,.15,0,'#c7c5bf','#272727');
  label(fixtures,track,tx,1.51,tz+.16,.7,.56,0,'#ffffff','#272727');
  label(fixtures,track,tx,1.51,tz-.16,.7,.56,Math.PI,'#ffffff','#272727');
  if(n>=17)continue;
  for(let distance=18;distance<=166&&z-distance>=-118;distance+=24){
   const sz=z-distance;
   fixtures.box(M.iron,x,(mounting+4.3)/2,sz,.10,mounting-4.3,.12);
   fixtures.box(M.black,x,4.34,sz-.09,.94,.71,.17);
   sectors.push({track:n,z:sz,faces:screen(scene,x,4.34,sz,.87,.64,sectorMaterials[0])});
  }
 }
 fixtures.finish(scene);
 return (rows,actors,time)=>{
  const byTrack=new Map();for(const row of rows){if(!byTrack.has(String(row.track)))byTrack.set(String(row.track),row)}
  for(const h of heads){
   const r=byTrack.get(h.track),key=JSON.stringify([time,r]);if(h.last===key)continue;h.last=key;
   const g=h.texture.image.getContext('2d');
   g.fillStyle='#151515';g.fillRect(0,0,560,200);g.fillStyle='#f0eee5';g.font='bold 56px Arial';g.fillText(h.track,15,66);
   g.beginPath();g.arc(59,127,33,0,2*Math.PI);g.fill();
   const [hours,minutes]=time.split(':').map(Number);
   for(const [a,length] of [[(hours+minutes/60)*Math.PI/6,17],[minutes*Math.PI/30,25]]){
    g.beginPath();g.moveTo(59,127);g.lineTo(59+length*Math.sin(a),127-length*Math.cos(a));g.strokeStyle='#202326';g.lineWidth=3;g.stroke();
   }
   g.fillStyle='#efe9de';g.font='16px Arial';g.fillText('destinazione',126,30);g.fillText('treno',405,30);g.fillText('partenza',126,99);
   g.fillStyle='#ff844c';g.font='bold 34px monospace';g.fillText(r?.to??'—',126,70,410);g.fillText(r?.code??'—',365,132,180);g.fillText(r?.time??'—',126,132,210);
   g.font='21px monospace';g.fillText(r?.status??'In attesa dei dati',126,177,414);h.texture.needsUpdate=true;
  }
  const stationed=new Map(actors.filter(a=>a.state==='dwell').map(a=>[a.track,a]));
  const coaches=new Map();
  for(const [track,actor] of stationed){
   let end=actor.z;
   coaches.set(track,vehicleSegments(actor).map(length=>{end-=length;return end}));
  }
  for(const s of sectors){
   const actor=stationed.get(s.track),ends=coaches.get(s.track);
   const index=actor&&s.z<=actor.z?ends.findIndex(z=>s.z>=z):-1;
   const ordered=ends?.map((_,i)=>i).filter(i=>!powerCar(actor,i));
  const order=index<0?-1:ordered.indexOf(index);
  const number=order<0?0:actor.reverse?ordered.length-order:order+1;
   for(const mesh of s.faces)mesh.material=sectorMaterials[number]??sectorMaterials[0];
  }
 };
}
