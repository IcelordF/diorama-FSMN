import {T,M,Batch,mat,canvas,label,photo} from './model.js';
import {railX} from './traffic.js';

const windowMat=mat('#a3b2b4',.27,.14,{emissive:'#cbdfe1',emissiveIntensity:.39});
const darkFloor=photo('marble_01',4.4,'#526765',.25,.25);
const paleWall=photo('marble_01',3.3,'#e5cda9',.64,.25);
const portalCenters=[-9.95,-.8,8.35];
const archMaterials=['duomo','ponte-vecchio','pisa'].map(name=>{
 const texture=new T.TextureLoader().load('./public/materials/archive/'+name+'.webp');
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 return mat('#e0d9c9',.83,0,{map:texture});
});
const plane=new T.PlaneGeometry(1,1);

function inscription(batch,text,x,y,z,width,height,angle=0){
 const texture=canvas(640,90,g=>{
  g.textAlign='center';g.fillStyle='#242824';g.font='600 58px Arial';g.letterSpacing='8px';
  g.fillText(text,320,65,620);
 });
 const material=mat('#fff',.87,0,{map:texture,alphaTest:.45});
 batch.place(plane,material,x,y,z,width,height,1,0,angle);
}

export const waitingSeats=Array.from({length:3},(_,row)=>[ -10.6,-4.5,4.35,10.45 ].flatMap(bank=>
 Array.from({length:4},(_,i)=>[bank+i*.69,70.7+row*3.25,row===1?Math.PI:0]))).flat();

function seat(b,x,z,yaw){
 const sign=Math.cos(yaw);
 b.box(M.steel,x,.80,z,.54,.35,.08);
 b.box(M.steel,x,1.08,z,.59,.075,.53);
 b.box(M.lightStone,x,1.285,z-sign*.23,.57,.45,.095,-.14*sign);
 b.box(M.iron,x-.32,1.15,z,.05,.22,.46);
}

function kiosk(b,x,z){
 b.box(M.steel,x,.77,z,.65,.27,.54);
 b.box(M.red,x,1.48,z,.64,1.18,.39);
 b.box(M.black,x-.202,1.65,z,.025,.59,.49,0,Math.PI/2);
 b.box(M.glassRoof,x-.219,1.713,z,.02,.36,.33);
 b.box(M.white,x-.217,1.27,z,.025,.09,.33);
}

export function ticketOffice(b){
 b.box(darkFloor,-.65,.605,73.25,28,.039,23.2);
 for(const x of [-14.45,-5.375,3.775,12.85])b.box(paleWall,x,2.9,61.17,.82,4.58,.64);
 b.box(paleWall,-.8,6.12,61.17,27.8,3.85,.64);
 for(const x of portalCenters){
  b.box(M.iron,x,4.16,61.51,8.25,.14,.12);
  b.box(windowMat,x,3.87,61.51,8.1,.55,.09);
  for(let offset=-3.9;offset<=3.9;offset+=.64)b.box(M.iron,x+offset,3.87,61.57,.055,.59,.07);
  for(const shift of [-3.45,3.45])b.box(M.darkGlass,x+shift,2.06,61.49,1.74,2.92,.1);
 }
 const wallX=15.45;
 b.box(paleWall,wallX,5.75,74,.37,10.3,25.8);
 b.box(M.iron,wallX-.23,3.09,74,.11,3.83,21.2);
 b.box(M.red,wallX-.31,4.49,74,.12,.58,20.8);
 label(b,'Biglietteria  /  Ticket Office',wallX-.4,4.5,74,8.6,.47,-Math.PI/2,'#ffffff','#8d242b');
 inscription(b,'BIGLIETTERIA',wallX-.225,5.69,74,14,1.02,-Math.PI/2);
 for(let i=0;i<8;i++){
  const z=65+i*2.56;
  b.box(M.glassRoof,wallX-.34,3.50,z,.07,.87,2.37);
  b.box(M.darkGlass,wallX-.335,2.49,z,.07,1.14,2.37);
  b.box(M.red,wallX-.38,2.947,z,.105,.15,2.36);
  b.box(M.lamp,wallX-.424,2.26,z,.045,.36,.25);
  for(const d of [1.65,2.65])b.cyl(M.steel,wallX-d,1.13,z+.98,.055,.99);
  b.box(M.red,wallX-2.15,1.53,z+.98,1.0,.07,.04);
  b.box(M.wood,wallX-.83,1.68,z,1.0,.22,2.36);
  b.box(M.iron,wallX-.54,2.89,z+1.24,.28,2.77,.062);
  label(b,String(i+12),wallX-.39,3.56,z,1.06,.53,-Math.PI/2,'#252927','#c7c7b7');
 }
 for(const z of [65.5,76.26,80.8])kiosk(b,12.92,z);
 for(const [x,z,yaw] of waitingSeats)seat(b,x,z,yaw);
 for(const x of [-14.2,14.2])for(const z of [66,74.9,82.48]){
  b.box(M.greenMarble,x,6.22,z,.83,11.31,.84);
  b.box(M.lightStone,x,.83,z,1.1,.42,1.03);
 }
}

export function concourseWall(b){
 // The historical images run in a framed strip over the transverse hall's bays.
 for(let i=0;i<16;i++){
  const x=i<8?-50+i*4.65:17.2+(i-8)*4.65;
  b.box(M.iron,x,6.72,60.68,4.61,1.22,.13);
  b.place(plane,archMaterials[(i+Math.floor(i/4))%3],x,6.72,60.602,4.55,1.15,1,0,Math.PI);
 }
 const shopX=-20.9;
 b.box(M.black,shopX,2.38,60.196,6.32,3.54,.20);
 b.box(M.lightStone,shopX,2.27,60.077,5.98,3.11,.12);
 b.box(M.lamp,shopX,3.70,59.991,5.62,.08,.08);
 label(b,'la Feltrinelli',shopX,3.32,59.977,4.92,.49,Math.PI,'#ee6d3e','#322322');
 for(const k of [-1,1]){
  const x=shopX+k*2.15;
  b.box(M.wood,x,1.56,59.96,1.06,1.65,.18);
  for(let row=0;row<3;row++)for(let copy=0;copy<5;copy++){
   const shelf=[M.red,M.teal,M.cream,M.iron][(copy+row)%4];
   b.box(shelf,x-.42+copy*.21,1.21+row*.43,59.85,.16,.29,.12);
  }
  b.box(M.iron,shopX+k*2.94,2.34,59.84,.12,3.27,.14);
 }
 for(const [x,text] of [[-43,'SALA DI ATTESA'],[-35,'SANPAOLO'],[-26,'TABACCHI'],[23,'BIGLIETTI SELF SERVICE'],[34,'FRECCIA LOUNGE']]){
  inscription(b,text,x,4.9,60.54,8.6,.69,Math.PI);
  b.box(M.iron,x,2.45,60.67,6.1,3.54,.21);
  b.box(M.darkGlass,x,2.42,60.51,5.86,3.26,.17);
  for(let offset=-2.7;offset<=2.7;offset+=1.34)b.box(M.iron,x+offset,2.46,60.38,.072,3.28,.074);
 }
 inscription(b,'SALONE BIGLIETTI',-.8,5.62,60.58,22,1.40,Math.PI);
}

export function hallGlazing(roof){
 // Continuous ceiling grid with the return that turns down into the façade.
 for(const [z,y,d,pitch] of [[74.3,13.38,29,0],[88.81,10.03,6.66,-Math.PI/2]]){
  roof.box(windowMat,-.8,y,z,27.5,.18,d,pitch);
  const c=Math.cos(pitch),s=Math.sin(pitch);
  for(let offset=-13.6;offset<=13.62;offset+=.64){
   const major=Math.round((offset+13.6)/.64)%6===0;
   roof.box(M.iron,-.8+offset,y-.10*c,z-.10*s,major?.18:.047,major?.25:.065,d,pitch);
  }
  for(let v=-d/2;v<d/2;v+=.75){
   roof.box(M.iron,-.8,y-v*s-.08*c,z+v*c-.08*s,27.4,.046,.069,pitch);
  }
 }
}

export function headConcourse(b,roof){
 const x=8,width=113;
 for(let lane=0;lane<7;lane++)b.box(M.redMarble,x,.607,48.9+lane*1.8,width,.039,.82);
 for(const [z,y,d,pitch] of [[46.1,8.38,9.7,-.47],[54.8,10.57,8.65,0]]){
  roof.box(windowMat,x,y,z,width,.22,d,pitch);
  for(let dx=-width/2;dx<=width/2;dx+=.86){
   const major=Math.round((dx+width/2)/.86)%7===0;
   roof.box(M.iron,x+dx,y-.145,z,major?.25:.045,major?.32:.06,d,pitch);
  }
  for(let v=-d/2;v<d/2;v+=.88){
   roof.box(M.iron,x,y-v*Math.sin(pitch)-.14,z+v*Math.cos(pitch),width,.057,.075,pitch);
  }
 }
 for(let x=-44;x<65;x+=8.7)b.box(paleWall,x,3.95,41.9,.60,6.66,.61);
}

export function createPlatformGates(scene){
 const fixtures=new T.Group(),b=new Batch(),gates=[];
 const glass=mat('#b1d1cb',.12,.1,{transparent:true,opacity:.18,depthWrite:false});
 const open=gateSignal('→  ACCESSO','#a5dbad');
 const closed=gateSignal('×  CHIUSO','#ff8457');
 const z=49.95;
 let previousEdge=null;
 for(let n=4;n<=16;n+=2){
  const center=railX(n)+(n===4?8.7:n===16?4.4:6.4),span=n===4?4.5:n===16?5.8:9.1;
  const left=center-span/2,right=center+span/2;
  if(previousEdge!==null){
   const width=left-previousEdge,x=(left+previousEdge)/2;
   b.box(glass,x,2.24,z,width,3.22,.063);
   for(const y of [.66,1.57,3.87])b.box(M.iron,x,y,z,width,.054,.096);
  }
  previousEdge=right;
  for(const x of [left,center-1.42,center+1.42,right])b.box(M.iron,x,2.38,z,.155,3.54,.18);
  b.box(M.black,center,4.14,z,span+.16,.56,.27);
  b.box(M.lamp,center,4.46,z,span-.34,.075,.16);
  for(const x of [(left+center-1.42)/2,(right+center+1.42)/2]){
   const w=(span-2.84)/2;
   b.box(glass,x,2.29,z,w,3.36,.055);
   b.box(M.iron,x,.653,z,w,.087,.13);
   b.box(M.iron,x,1.56,z,w,.045,.086);
  }
  const screen=new T.Mesh(new T.PlaneGeometry(2.22,.39),closed);
  screen.position.set(center,4.14,z+.154);fixtures.add(screen);
  label(b,n===4?'5':n===16?'16':n+'   '+(n+1),center,4.85,z+.10,2.15,.42,0,'#2c2d29','#d6c6a9');
  const leaves=[-1,1].map(side=>{
   const leaf=new T.Group(),parts=new Batch();
   parts.box(glass,0,2.3,0,1.36,3.27,.065);
   for(const dx of [-.68,.68])parts.box(M.iron,dx,2.3,0,.048,3.29,.087);
   parts.box(M.iron,0,1.58,0,1.39,.068,.103);
   parts.finish(leaf);fixtures.add(leaf);return {leaf,side};
  });
  const controlZ=z+2.35;
  for(const sign of [-1,1]){
   const px=center+sign*(span*.34);
   b.cyl(M.steel,px,1.16,controlZ,.05,1.05);b.cyl(M.steel,px,.654,controlZ,.29,.067);
  }
  for(const sign of [-1,1])b.box(M.red,center+sign*span*.33,1.54,controlZ,span*.15,.075,.025);
  gates.push({n,center,screen,leaves});
 }
 b.finish(fixtures);scene.add(fixtures);
 return actors=>{
  const unlocked=new Set(actors.filter(a=>a.state==='dwell'||(a.state==='departure'&&a.elapsed<24)).map(a=>a.track));
  for(const gate of gates){
   const allowed=(gate.n>4&&unlocked.has(gate.n))||(gate.n<16&&unlocked.has(gate.n+1));
   gate.screen.material=allowed?open:closed;
   for(const {leaf,side} of gate.leaves)leaf.position.set(gate.center+side*(allowed?2.06:.71),0,z+(allowed?.075:0));
  }
 };
}

function gateSignal(text,color){
 const texture=canvas(256,48,g=>{
  g.fillStyle='#171b1c';g.fillRect(0,0,256,48);g.fillStyle=color;
  g.font='bold 30px monospace';g.textAlign='center';g.fillText(text,128,35,245);
 });
 return mat('#fff',.66,0,{map:texture,emissive:'#fff',emissiveMap:texture,emissiveIntensity:.7});
}
