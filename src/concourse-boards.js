import {T,M,Batch,mat,canvas} from './model.js';

export function createConcourseBoards(scene){
 const fixtures=new Batch(),screens={};
 for(const [kind,title,placeName] of [['arrival','Arrivi  Arrivals','Provenienza'],['departure','Partenze  Departures','Destinazione']]){
  const texture=canvas(1024,485,()=>{});
  const material=mat('#fff',.64,.04,{map:texture,emissive:'#fff2d6',emissiveMap:texture,emissiveIntensity:.72});
  const places=kind==='arrival'?[[-29,5.08,60.57,Math.PI,6.85],[-4.15,5.58,61.53,0,6.38]]:
   [[-20.9,5.08,60.57,Math.PI,6.85],[2.55,5.58,61.53,0,6.38],[37,5.08,60.57,Math.PI,6.85]];
  for(const [x,y,z,rotation,w] of places){
   const h=w*.475,sign=new T.Mesh(new T.PlaneGeometry(w,h),material);
   fixtures.box(M.black,x,y,z+Math.cos(rotation)*-.079,w+.14,h+.14,.18);
   sign.position.set(x,y,z+.03*Math.cos(rotation));sign.rotation.y=rotation;scene.add(sign);
  }
  screens[kind]={texture,title,placeName,key:''};
 }
 fixtures.finish(scene);
 return (kind,rows,clock)=>{
  const panel=screens[kind],visible=rows.slice(0,9),key=JSON.stringify([visible,clock]);
  if(key===panel.key)return;
  panel.key=key;
  const g=panel.texture.image.getContext('2d');
  g.fillStyle='#192025';g.fillRect(0,0,1024,485);
  g.fillStyle='#f9f5e8';g.font='600 38px Arial';g.fillText(panel.title,22,47);
  g.font='20px monospace';g.fillText(clock,940,43);
  const columns=[23,203,552,659,941];
  g.font='15px Arial';
  ['Treno',panel.placeName,'Orario','Informazioni','Binario'].forEach((label,i)=>g.fillText(label,columns[i],104));
  for(let i=0;i<9;i++){
   const y=114+i*39,r=visible[i];
   g.fillStyle=i%2?'#2a3033':'#20262a';g.fillRect(11,y,1002,36);
   if(!r)continue;
   g.fillStyle='#ffcb53';g.font='600 24px monospace';
   [r.code,r.to,r.time,r.status,String(r.track)].forEach((text,j)=>g.fillText(text,columns[j],y+26,[160,335,90,265,68][j]));
  }
  panel.texture.needsUpdate=true;
 };
}
