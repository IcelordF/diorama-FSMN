import {T,M,Batch,mat,lettering,canvas} from './model.js';
import {fleet,pathX,side,rear,clamp} from './traffic.js';
const {PI}=Math;
const paint=(c)=>mat(c,.36,.29);
const trim=paint('#b5b4ac'),black=mat('#202729',.52,.38),glass=mat('#283d49',.17,.54,{emissive:'#ffce82',emissiveIntensity:.07}),tyre=mat('#323434',.68,.27);
const paints={etr500:paint('#a32930'),vivalto:paint('#8a9090'),mdvc:paint('#d7d9ca'),freccia:paint('#c92830'),argento:paint('#bdc1c3'),rock:paint('#bbc0b9'),italo:paint('#9d1c2a')};
const vivaltoBlue=paint('#225d9e'),vivaltoLime=paint('#91b442'),vivaltoYellow=paint('#ca9433');
const xmprGreen=paint('#13776e'),xmprBlue=paint('#294e97'),railSilvery=paint('#a3a9a7');
const cabWindow=mat('#263e48',.13,.37,{emissive:'#8094a0',emissiveIntensity:.05});
const cockpit=mat('#10181d',.29,.17), gunmetal=paint('#454951'),blue=paint('#273b51'),lime=paint('#e7c13e'),gold=paint('#d9aa5c'),frStripe=paint('#d2d3cb');
const trainClip=new T.Plane(new T.Vector3(0,0,1),-rear);
const markerWhite=mat('#ffeec4',.16,0,{emissive:'#ffe4a8',emissiveIntensity:2});
const markerRed=mat('#fa4331',.3,0,{emissive:'#ee2512',emissiveIntensity:1.55});
const off=mat('#514d43');
const litWindowCopies=[];export function lightCabins(value){for(let m of litWindowCopies)m.emissiveIntensity=value}
const hauled=s=>s.type==='vivalto'||s.type==='mdvc';
const lengths=s=>Array.from({length:s.cars},(_,i)=>{
 const end=i===0||i===s.cars-1;
 if(s.type==='italo')return end?22:156/9;
 if(s.type==='etr500')return end?20.25:26.1;
 if(hauled(s))return i===0?15.75:s.type==='vivalto'?26.06:26.4;
 return s.length/s.cars;
});
export const vehicleSegments=s=>lengths(s);
export const powerCar=(s,i)=>s.type==='etr500'?(i===0||i===s.cars-1):hauled(s)&&i===0;
export const firstDoorLocal=(s,length)=>s.type==='mdvc'?-5.7:-(length-.23)/2+.75+(s.type==='rock'||s.type==='vivalto'?2.55:.86);
// Body sections run from the gangway (-z) toward the driving cab (+z).
const badges=new Map();
function emblem(type){
 if(badges.has(type))return badges.get(type);
 const map=canvas(256,72,(g)=>{g.font=type==='italo'?'italic bold 60px Georgia':'italic bold 47px Arial';g.fillStyle=type==='italo'?'#d7aa69':'#f0eeea';g.textAlign='center';g.fillText(type==='italo'?'.Italo':type==='rock'?'Rock':'FS',128,51);
 if(type!=='italo'){g.fillStyle='#267154';g.fillRect(92,56,36,3);g.fillStyle='#d9c7af';g.fillRect(128,56,15,3);g.fillStyle='#b73135';g.fillRect(143,56,19,3)}});
 const m=mat('#ffffff',.47,.10,{map,alphaTest:.3});badges.set(type,m);return m
}
function shell(b,s,len,cab,locomotive){
 const h=s.h,w=s.w,L=len-.23,front=L/2,aft=-L/2,rock=s.type==='rock',italo=s.type==='italo';
 const silver=s.type==='argento',etr500=s.type==='etr500',regional=hauled(s);
 const nose=regional?(locomotive?1.36:1.75):rock?3.5:italo?6.7:silver?5.8:etr500?5.55:7.18;
 const shape=regional?[[0,1,1],[.48,1,.985],[.81,.985,.94],[1,.93,.87]]:
 etr500?[[0,1,1],[.21,.997,.97],[.43,.97,.78],[.66,.92,.62],[.86,.80,.52],[1,.60,.44]]:
 silver?[[0,1,1],[.25,.98,.98],[.44,.95,.90],[.68,.88,.59],[.86,.75,.49],[1,.57,.45]]:rock?[[0,1,1],[.40,.98,.90],[.75,.91,.7],[.96,.79,.53],[1,.64,.43]]:
 italo?[[0,1,1],[.27,.995,.94],[.56,.94,.76],[.8,.80,.56],[.97,.55,.44],[1,.39,.39]]:
 [[0,1,1],[.24,.995,.98],[.44,.98,.85],[.7,.90,.63],[.88,.73,.49],[.98,.53,.42],[1,.42,.40]];
 let rings=[{z:aft,sx:1,sy:1}];if(cab&&rock)rings.push({z:front-nose-1.61,sx:1,sy:1},{z:front-nose-.8,sx:1,sy:1});
 function section(t){
  let i=1;while(i<shape.length-1&&shape[i][0]<t)i++;const [a,x,y]=shape[i-1],[e,X,Y]=shape[i],f=(t-a)/(e-a);
  return [x+(X-x)*f,y+(Y-y)*f]
 }
 if(cab)for(let j=0;j<=60;j++){const t=j/60,[sx,sy]=section(t);rings.push({z:front-nose+t*nose,sx,sy})}
 else rings.push({z:front,sx:1,sy:1});
 const bodyBottom=.7,ring=[[-.78,0],[-.985,.09],[-1,.29],[-1,.76],[-.94,.91],[-.73,.985],[-.46,1],[.46,1],[.73,.985],[.94,.91],[1,.76],[1,.29],[.985,.09],[.78,0]];
 function vert(r,k){let [x,y]=ring[k];return [x*w*.5*r.sx,bodyBottom+y*(h-bodyBottom)*r.sy,r.z]}
 const pos=[],idx=[];for(let r of rings)for(let j=0;j<ring.length;j++)pos.push(...vert(r,j));
 for(let j=0;j<rings.length-1;j++)for(let k=0;k<ring.length;k++){let a=j*ring.length+k,e=j*ring.length+(k+1)%ring.length;idx.push(a,a+ring.length,e,e,a+ring.length,e+ring.length)}
 for(let k=1;k<ring.length-1;k++){let offset=(rings.length-1)*ring.length;idx.push(0,k,k+1,offset,offset+k+1,offset+k)}
 // Double-sided shell also closes the truncated coupler fairing.
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();paints[s.type].side=T.DoubleSide;
 let bodyPaint=locomotive&&regional?(s.type==='vivalto'?railSilvery:xmprGreen):paints[s.type];
 if(rock&&cab){
  const colors=[];for(const r of rings){const c=new T.Color(r.z<front-nose-1?'#bbc0b9':'#213950');for(let j=0;j<ring.length;j++)colors.push(c.r,c.g,c.b)}
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));bodyPaint=mat('#ffffff',.34,.27,{vertexColors:true,side:T.DoubleSide});
 }
 b.place(geo,bodyPaint,0,0,0,1,1,1);
 if(cab){
  // Conformal livery: the Frecciarossa's silver nose band, the AGV's gold pinstripe,
  // and the broad dark mask of the Rock wrap around the varying cab cross-sections.
  function skin(t,y,k,offset=.025){
   const [sx,sy]=section(t);let i=1;while(i<6&&ring[i][1]<y)i++;
   const [x0,y0]=ring[i-1],[x1,y1]=ring[i],f=clamp((y-y0)/(y1-y0));
   return [k*(Math.abs(x0+(x1-x0)*f)*w*.5*sx+offset),bodyBottom+y*(h-bodyBottom)*sy,front-nose+t*nose];
  }
  function ribbon(m,k,points,offset=.029){
   const vertices=[],indices=[];const slices=56;for(let j=0;j<=slices;j++){
    const t=points[0][0]+(points.at(-1)[0]-points[0][0])*j/slices;let i=1;while(i<points.length-1&&points[i][0]<t)i++;
    const [a,lo,hi]=points[i-1],[e,Lo,Hi]=points[i],f=(t-a)/(e-a);
    vertices.push(...skin(t,lo+(Lo-lo)*f,k,offset),...skin(t,hi+(Hi-hi)*f,k,offset))
   }
   for(let j=0;j<slices;j++){let i=j*2;indices.push(i,i+1,i+2,i+1,i+3,i+2)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();m.side=T.DoubleSide;b.place(g,m,0,0,0,1,1,1)
  }
  for(const k of [-1,1]){
   if(regional){
    ribbon(s.type==='vivalto'?vivaltoBlue:xmprGreen,k,[[0,.40,1],[1,.38,1]]);
    ribbon(paints.freccia,k,[[0,.12,.24],[1,.12,.25]],.036);
   }
   else if(etr500){
    ribbon(railSilvery,k,[[0,.34,.73],[.32,.32,.63],[.67,.27,.54],[1,.01,.46]]);
    ribbon(gunmetal,k,[[0,0,.20],[1,0,.18]],.032);
   }
   else if(rock){ribbon(black,k,[[.15,.42,.90],[.45,.42,.88],[.67,.43,.78],[.86,.46,.66]],.043)}
   else if(silver){ribbon(paints.freccia,k,[[0,.20,.28],[.4,.21,.29],[.72,.27,.39],[1,.31,.43]]);ribbon(cockpit,k,[[0,.69,1],[.36,.63,.94],[.59,.47,.79],[.79,.41,.69]])}
   else if(!italo){
    ribbon(trim,k,[[0,.10,.27],[.15,.25,.44],[.39,.42,.60],[.62,.39,.61],[.83,.32,.57],[.98,.25,.48],[1,.24,.46]]);
    ribbon(gunmetal,k,[[0,.08,.18],[.24,.15,.25],[.5,.20,.25],[.67,.27,.28]],.036);
    ribbon(black,k,[[.63,.65,.69],[.72,.59,.68],[.83,.55,.64],[.9,.54,.56]],.046);
    ribbon(trim,k,[[.73,.62,.645],[.81,.59,.62],[.85,.575,.59]],.052)
   }else{ribbon(cockpit,k,[[0,.61,1],[.28,.59,1],[.54,.56,.94],[.78,.44,.74],[.91,.54,.67]],.035);
    ribbon(black,k,[[.47,.66,.68],[.58,.59,.74],[.71,.56,.67],[.82,.57,.60]],.038)}
  }
  if(rock){b.box(blue,0,1.67,front+.011,w*.62,1.15,.08);b.box(M.red,0,1.15,front+.08,w*.59,.25,.15);b.box(black,0,.80,front+.14,.9,.42,.28);b.box(M.red,0,.79,front+.31,.39,.22,.11)}
  if(regional){
   const face=front+.015;
   b.box(s.type==='vivalto'?vivaltoBlue:xmprGreen,0,h*.57,face,w*.91,h*.66,.10);
   b.box(cockpit,0,h*.664,face+.058,w*.77,h*.35,.055);
   for(const k of [-1,1]){
    b.box(cabWindow,k*w*.187,h*.664,face+.095,w*.335,h*.257,.04);
    b.beam(black,k*w*.19,h*.584,face+.121,k*w*.31,h*.75,face+.121,.028);
   }
   b.box(paints.freccia,0,1.30,face+.089,w*.86,.31,.16);
   b.box(gunmetal,0,.82,face+.2,w*.68,.40,.25);
   b.box(black,0,.85,face+.42,.36,.19,.41);
  }
  let pane=[],tri=[];for(let [t,width] of (rock?[[.18,.83],[.48,.86],[.70,.72]]:italo?[[.02,.68],[.24,.90],[.49,.90],[.69,.75],[.83,.56],[.91,.37]]:[[.18,.69],[.34,.83],[.52,.72],[.64,.52]])){
   let i=shape.findIndex(k=>k[0]>=t);let [t0,x0,y0]=shape[i-1],[t1,x1,y1]=shape[i],f=(t-t0)/(t1-t0);let sx=x0+(x1-x0)*f,sy=y0+(y1-y0)*f;
   for(let j of [-1,0,1])pane.push(j*w*.5*sx*width,bodyBottom+(h-bodyBottom)*sy*(j===0?1.012:.986)+.04,front-nose*(1-t))
  }
  for(let i=0;i<pane.length/3-3;i++)if(i%3!==2)tri.push(i,i+1,i+3,i+3,i+1,i+4);
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pane,3));g.setIndex(tri);g.computeVertexNormals();cockpit.side=T.DoubleSide;if(!regional)b.place(g,cockpit,0,0,0,1,1,1);
  if(!regional){
   const glassPos=[],glassIdx=[];
   for(const [t,fraction] of [[.25,.54],[.38,.66],[.57,.53]]){
    const [sx,sy]=section(t);
    for(const k of [-1,1])glassPos.push(k*w*.50*sx*fraction,.70+(h-.70)*sy+.082,front-nose*(1-t));
   }
   for(let j=0;j<4;j+=2)glassIdx.push(j,j+1,j+2,j+1,j+3,j+2);
   const glazing=new T.BufferGeometry();glazing.setAttribute('position',new T.Float32BufferAttribute(glassPos,3));glazing.setIndex(glassIdx);glazing.computeVertexNormals();
   cabWindow.side=T.DoubleSide;b.place(glazing,cabWindow,0,0,0,1,1,1);
   for(const k of [-1,1]){
    const [sx,y]=section(.5),[tx,sy]=section(.33);
    b.beam(black,k*w*.11*sx,.79+(h-.70)*y,front-nose*.50,k*w*.17*tx,.78+(h-.70)*sy,front-nose*.67,.035);
   }
  }
  const badge=emblem(s.type);
  for(let k of [-1,1]){
   const zz=front-nose-1.10;b.box(gunmetal,k*w*.499,2.14,zz,.037,2.22,1.08);b.box(paints[s.type],k*(w*.5+.029),2.14,zz,.039,2.11,.96);
   b.box(trim,k*(w*.5+.058),1.96,zz+.28,.035,.065,.18);
   b.box(badge,k*(w*.5+.055),2.11,front-nose-2.65,italo?2.15:1.75,.58,.025,0,k*PI*.5);
  }
  // Side cab windows extend down from the roof glass.
  for(let k of [-1,1])b.box(cockpit,k*(w*.5+.057),h*.715,front-nose-1.1,.04,.57,.87);
 }
 return {front,aft,usable:cab?front-nose-2:front-1.15,nose}
}
function bogie(b,z,w){
 b.box(black,0,.68,z,w*.73,.47,2.38);
 for(let dz of [-.77,.77]){b.cyl(M.steel,0,.60,z+dz,.24,w*.88,.24,0,0,PI/2);for(let k of [-1,1]){
 b.cyl(tyre,k*.79,.58,z+dz,.72,.16,.72,0,0,PI/2);b.box(black,k*.99,.70,z+dz,.19,.28,.36)}}
}
function panto(b,z,h){
 b.box(black,0,h+.1,z,.9,.13,1.82);
 for(let k of [-1,1]){
 b.beam(M.iron,k*.28,h+.18,z-.71,k*.24,h+.97,z+.53,.082);
 b.beam(M.iron,k*.24,h+.97,z+.53,k*.18,6.03,z-.36,.072)
 }b.box(M.iron,0,6.05,z-.36,1.83,.08,.14)
}
function slidingDoor(b,parts,sx,k,z,width,panel){
 b.box(black,sx,1.97,z,.055,2.03,width+.08);
 for(const half of [-1,1]){
  const bits=new Batch(),dz=z+half*width*.247;
  bits.box(panel,sx+k*.056,1.97,dz,.085,2.01,width*.49);
  bits.box(glass,sx+k*.105,2.42,dz,.022,.7,width*.38);
  parts.push({batch:bits,side:k,slide:half*width*.48,z});
 }
 b.box(trim,sx,.945,z,.19,.085,width+.06);
}
function regionalSide(b,s,len,i,cab,doorParts,shellParts){
 const {front,aft,usable}=shellParts,w=i===0?2.95:s.w,h=i===0?4.1:s.h,engine=i===0;
 const double=s.type==='vivalto',mid=(aft+usable)/2,length=usable-aft;
 for(const k of [-1,1]){
  const sx=k*(w*.5+.024),upper=double?vivaltoBlue:xmprGreen,door=double?vivaltoLime:xmprBlue;
  b.box(upper,sx,h-.43,mid,.035,.68,length);
  b.box(double?vivaltoBlue:xmprGreen,sx,1.05,mid,.04,.47,length);
  b.box(double?vivaltoYellow:xmprBlue,sx+k*.01,1.351,mid,.038,.12,length);
  if(engine){
   b.box(black,sx,2.8,aft+4,.045,.58,5.1);
   for(let j=0;j<13;j++)b.box(trim,sx+k*.033,2.8,aft+1.65+j*.37,.02,.44,.066);
   b.box(cabWindow,sx,3.0,usable-1.1,.05,.68,.85);
   continue;
  }
  const doors=[firstDoorLocal(s,len),double?usable-1.24:5.7];
  const layouts=double?[[1.65,7,1.08],[3.3,9,1.04]]:[[2.42,12,1.24]];
  for(const [y,n,ww] of layouts)for(let j=0;j<n;j++){
   const z=aft+2.2+(j+.5)*(usable-aft-3.1)/n;
   if(y<3&&doors.some(d=>Math.abs(d-z)<1.17))continue;
   b.box(railSilvery,sx,y,z,.044,.77,ww+.12);
   b.box(glass,sx+k*.032,y+.015,z,.028,.65,ww);
  }
  for(const z of doors)slidingDoor(b,doorParts,sx,k,z,1.50,door);
  const mark=lettering(double?'Vivalto':'regionale',double?'#f0aa3e':'#254a6a',double?'#8a9090':'#d7d9ca',4.6);
  b.box(mark,sx+k*.065,double?2.50:1.75,mid,1.81,.38,.024,0,k*PI*.5);
  b.box(black,sx,3.87,usable-1.6,.039,.14,1.18);
 }
 for(const z of [aft+(engine?3.7:3.3),front-(engine?3.7:3.3)])bogie(b,z,w);
 b.box(gunmetal,0,h+.08,mid,w*.56,.18,length*.73);
 if(engine)panto(b,aft+4.4,h);
 return cab?{z:front+.18,x:w*.30,y:1.31}:null;
}
function details(b,s,len,i,cab,flip,doorParts){
 const rock=s.type==='rock',italo=s.type==='italo',is500=s.type==='etr500',engine=powerCar(s,i);
 const shape=hauled(s)&&engine?{...s,w:2.95,h:4.10}:s;
 const shellParts=shell(b,shape,len,cab,engine);
 if(hauled(s))return regionalSide(b,s,len,i,cab,doorParts,shellParts);
 const w=s.w,h=s.h,{front,aft,usable,nose}=shellParts;
 const start=aft+.75,end=usable;
 b.box(black,0,.76,(start+end)/2,w*.78,.46,end-start);
 b.box(rock?blue:gunmetal,0,h+.012,(start+end)/2,w*.53,.06,end-start);
 for(let k of [-1,1]){
  const sx=k*(w*.5+.002);
  b.box(rock?blue:italo?cockpit:gunmetal,sx,rock?2.36:2.52,(start+end)/2,.023,rock?.13:.96,end-start);
  b.box(rock?blue:gunmetal,sx,.91,(start+end)/2,.026,.29,end-start);
 }
 b.box(black,0,h*.53,aft-.07,w*.91,h*.68,.28);
 for(let k of [-1,1]){
  const sx=k*(w*.5+.013),from=start,to=end;
  if(!italo)b.box(rock?blue:s.type==='argento'?paints.freccia:frStripe,sx,rock?1.11:1.22,(from+to)/2,.025,rock?.76:.56,to-from);
  if(s.type==='freccia')b.box(frStripe,sx,3.18,(from+to)/2,.031,.40,to-from);
  if(engine){
   b.box(railSilvery,sx,2.41,(from+to)/2,.039,1.33,to-from);
   b.box(gunmetal,sx,3.31,to-1.9,.05,.42,3.2);
   for(let j=0;j<8;j++)b.box(trim,sx+k*.04,3.31,to-3.35+j*.40,.02,.34,.031);
   continue;
  }
  if(!italo)b.box(rock?lime:trim,sx,rock?3.75:1.71,(from+to)/2,.028,rock?.18:.10,to-from);
  let doors=[firstDoorLocal(s,len),...(rock?[to-2.0]:!cab&&!italo?[to-.86]:[])];
  const zoneStart=doors[0]+(rock?1.35:1.25),zoneEnd=(doors.length>1?doors[1]-1.19:to-.3);
  const count=Math.max(2,Math.round((zoneEnd-zoneStart)/(rock?1.57:1.78)));
  for(let j=0;j<count;j++){
   const z=zoneStart+(j+.5)*(zoneEnd-zoneStart)/count,ww=Math.min(1.48,(zoneEnd-zoneStart)/count-.16);
   for(const y of rock?[1.76,3.15]:[2.51]){
    b.box(black,sx,y,z,.044,rock?.73:.85,ww);
    b.box(glass,sx+k*.026,y+.015,z,.036,rock?.63:.74,ww-.095)
   }
  }
  for(const z of doors)slidingDoor(b,doorParts,sx,k,z,rock?1.53:.88,rock?lime:paints[s.type]);
  if(s.type==='freccia'){
   for(let j=0;j<6;j++)b.box(gunmetal,sx+k*.046,1.03,from+3+j*.26,.025,.17,.13);
   b.box(black,sx+k*.064,1.73,(from+to)*.5, .012,.028,2.7);
  }

  const m=lettering(rock?'regionale':italo?'.Italo':s.type==='argento'?'FRECCIARGENTO':is500?'FRECCIAROSSA':'FRECCIAROSSA 1000',italo?'#e4b85c':rock?'#354e4a':'#eee8df',rock?'#b8beb9':italo?'#9d1c2a':s.type==='argento'?'#777e83':'#c92830',italo?3.1:8.4);
  b.box(m,sx+k*.08,rock?2.45:1.88,(zoneStart+zoneEnd)*.5,italo?1.96:3.18,.39,.018,0,k*PI*.5);
 }
 const bogies=italo?[aft+.22,...(cab?[front-5.2]:[])]:[aft+2.6,front-(cab?Math.max(nose*.56,2.85):2.6)];
 // End cars are flipped at the tail. Their inner shared AGV bogie is supplied by its neighbour.
 for(const z of bogies){if(italo&&flip&&z===bogies[0])continue;bogie(b,z,w)}
 const equipment=rock?3:italo?1:2;
 for(let j=0;j<equipment;j++){let z=start+3+j*(end-start-4)/equipment;b.box(trim,0,h+.12,z,w*.57,.28,rock?2.8:1.9);for(let n=0;n<6;n++)b.box(black,0,h+.269,z-.65+n*.23,w*.43,.02,.08)}
 if(engine||(!is500&&(i===1||i===s.cars-2)))panto(b,start+4,h);
 return cab?{z:front-(rock?.18:italo?1.94:is500?1.8:1.55),x:w*(rock?.38:italo?.44:.355),y:rock?1.75:italo?1.97:1.62}:null
}
// Collect all coaches of a set into shared GPU instance buffers, with per-coach transforms.
function compileParts(parts){
 const buckets=new Map(),tmp=new T.Matrix4(),slide=new T.Matrix4(),group=new T.Group();
 for(let p of parts)for(let [key,slot] of p.batch.items){ // unique materials need clipping only on the train
  if(!buckets.has(key)){let clipped=slot.m.clone();if(slot.m===glass)litWindowCopies.push(clipped);clipped.clippingPlanes=[trainClip];clipped.clipShadows=true;buckets.set(key,{geo:slot.geo,m:clipped,items:[]})}
  const bucket=buckets.get(key);for(let matrix of slot.a)bucket.items.push({p,matrix})
 }
 const meshes=[];for(let {geo,m,items} of buckets.values()){
  let mesh=new T.InstancedMesh(geo,m,items.length);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;group.add(mesh);meshes.push({mesh,items})
 }
 return {group,update(frames,doors,platformSide){for(let {mesh,items} of meshes){items.forEach(({p,matrix},i)=>{
  tmp.copy(frames[p.i]);if(p.slide&&p.side*(p.flip?-1:1)===platformSide){slide.makeTranslation(p.side*.09*doors,0,p.slide*doors);tmp.multiply(slide)}tmp.multiply(matrix);mesh.setMatrixAt(i,tmp)
 });mesh.instanceMatrix.needsUpdate=true}}}
}
export function createTrain(scene,s){
 const lengthsS=lengths(s),parts=[],markers=[],frames=[],marks=[];let cum=0;
 for(let i=0;i<s.cars;i++){
  const len=lengthsS[i],b=new Batch(),cab=i===0||i===s.cars-1,flip=i===s.cars-1,doors=[];
  const light=details(b,s,len,i,cab,flip,doors);
  parts.push({batch:b,i,flip},...doors.map(p=>({...p,i,flip})));frames.push(new T.Matrix4());marks.push(cum+len/2);cum+=len;
  if(light)for(let k of [-1,1]){
   const geometry=new T.SphereGeometry(1,10,6),mesh=new T.Mesh(geometry,off);mesh.scale.set(.19,.095,.15);scene.add(mesh);markers.push({mesh,i,pos:new T.Vector3(k*light.x,light.y,light.z),flip})
  }
 }
 const body=compileParts(parts);scene.add(body.group);const ob=new T.Object3D();let last='';
 const box=new T.Box3(),inverse=new T.Matrix4(),localRay=new T.Ray(),hit=new T.Vector3();
 let service;
 return {marks,lengths:lengthsS,pick(raycaster){
  if(!service||!body.group.visible)return null;
  const near=frames.some((frame,i)=>{
   box.min.set(-s.w/2-.2,0,-lengthsS[i]/2-.2);box.max.set(s.w/2+.2,s.h+.45,lengthsS[i]/2+.2);
   return localRay.copy(raycaster.ray).applyMatrix4(inverse.copy(frame).invert()).intersectBox(box,hit)!==null;
  });
  if(!near)return null;
  for(const mesh of body.group.children)mesh.computeBoundingSphere();
  const surface=raycaster.intersectObjects(body.group.children,false).find(h=>h.point.z>=rear);
  return surface?{service,distance:surface.distance}:null;
 },update(s){
  service=s;
  const key=[s.track,s.z,s.doors,s.reverse,s.state].join('/');if(key===last)return;last=key;
  for(let i=0;i<frames.length;i++){let z=s.z-marks[i],len=lengthsS[i];
   const xx=(pathX(s.track,z+len/2)+pathX(s.track,z-len/2))/2,angle=Math.atan2(pathX(s.track,z+len/2)-pathX(s.track,z-len/2),len);
   ob.position.set(xx,0,z);ob.rotation.y=angle+(i===frames.length-1?PI:0);ob.updateMatrix();frames[i].copy(ob.matrix)
  }
  body.group.visible=s.z>rear; if(body.group.visible)body.update(frames,s.doors,side(s.track));
  for(let l of markers){l.mesh.position.copy(l.pos).applyMatrix4(frames[l.i]);l.mesh.visible=l.mesh.position.z>=rear&&s.state!=='away';l.mesh.material=(l.flip===s.reverse)?markerWhite:markerRed}
 }}
}
export function createTram(scene){
 const group=new T.Group(),b=new Batch(),silver=paint('#c9cbc6'),wine=paint('#ab3440');
 for(let i=-2;i<=2;i++){let z=i*6.35,len=i%2===0?6.9:5.48;b.box(silver,0,1.66,z,2.36,2.75,len);b.box(wine,0,.79,z,2.4,.33,len+.03);b.box(black,0,3.12,z,2.23,.23,len-.18);
 for(let s of [-1,1]){for(let j=-1;j<=1;j++)b.box(glass,s*1.193,2.1,z+j*1.68,.04,1.27,1.51);b.box(black,s*1.19,1.55,z+2.36,.06,2.25,.78)}
 if(i!==2)b.box(black,0,1.64,z+3.45,2.1,2.43,.57)
 }
 for(let k of [-1,1]){b.box(glass,0,2.2,k*16.19,2.05,1.25,.12,-k*.1);b.box(wine,0,1.08,k*16.2,2.26,.5,.13);for(let s of [-1,1])b.ball(M.lamp,s*.78,1.38,k*16.23,.22,.11,.14)}
 panto(b,0,3.3);b.finish(group);scene.add(group);return t=>{
 const u=t%320;let z=u<48?32:u<155?32-252*(.5-.5*Math.cos((u-48)/107*PI)):u<195?-220:-220+252*(.5-.5*Math.cos((u-195)/125*PI));group.position.set(-93,0,z)
 }
}
export {glass as cabinGlass};
