import {ticketOffice,concourseWall,hallGlazing,headConcourse} from './station-interior.js';
import {addStationStructure} from './station-structure.js';
import {T,Batch,M,mat,rand,choose,label,pool,canvas,photo,contact,lettering} from './model.js';
import {railX,buffer,pathX,rear,fleet} from './traffic.js';
const {PI}=Math;
const leaves=['#445742','#62734a','#72834d','#879050','#515f39','#777644'].map(c=>mat(c,.99));
const plaster=['#ccaa83','#cfb99a','#b89572','#d0b38b','#c79b75','#b9ac92'].map(c=>photo('plastered_wall',4.4,c,.94,.35));
const shutters=['#4b5c54','#54605a','#605c4b'].map(c=>mat(c));
const shopMaterials=['#7b5541','#556858','#8d755c','#4c575c','#c3a680'].map(c=>mat(c));
const twigs=new T.PlaneGeometry(1,1);
const foliage=new T.TextureLoader().load('./public/materials/foliage.webp');foliage.colorSpace=T.SRGBColorSpace;
const crown=mat('#cad0ad',.94,0,{map:foliage,alphaTest:.36,side:T.DoubleSide});
function tree(b,x,z,h=8,cypress=false){
 contact(b,x,.245,z,h*.75,h*.78);b.cyl(M.wood,x,h*.26,z,.3+h*.014,h*.5);
 if(cypress){for(let i=0;i<8;i++){const f=i/8;b.leaf(leaves[i%3],x+rand(-.15,.15),h*(.27+.68*f),z,h*(.25-.18*f),h*.39,h*(.23-.15*f),0,rand(0,6))}return}
 for(let i=0;i<13;i++){
  const a=i*2.399+rand(-.15,.15),r=h*rand(.12,.31),height=h*rand(.56,.85),xx=x+Math.sin(a)*r,zz=z+Math.cos(a)*r;
  b.beam(M.wood,x,h*.30,z,xx,height,zz,.10+h*.004);
  for(let j=0;j<7;j++){
   const aa=a+j*.91,rr=h*rand(.04,.16);b.place(twigs,crown,xx+Math.sin(aa)*rr,height+rand(-.04,.09)*h,zz+Math.cos(aa)*rr,h*.39,h*.36,1,rand(-.8,.7),aa,rand(-.8,.8))
  }
 }
}
function lamp(b,x,z,h=6,ground=.16,turn=0){
 b.cyl(M.iron,x,ground+h/2,z,.135,h);b.cyl(M.iron,x,ground+.34,z,.3,.68);
 const xx=x+Math.cos(turn)*1.25,zz=z+Math.sin(turn)*1.25;b.beam(M.iron,x,ground+h-.28,z,xx,ground+h,zz,.12);
 b.ball(M.black,xx,h+ground,zz,.76,.22,.46);b.ball(M.lamp,xx,h+ground-.09,zz,.59,.12,.35);pool(b,xx,ground+.025,zz,h*1.65,h*1.75)
}
function bench(b,x,z,y=.12,ry=0){
 contact(b,x,y+.012,z,ry?2.8:1.75,ry?1.75:2.8);for(let i=-1;i<=1;i++)b.box(M.wood,x+Math.cos(ry)*i*.18,y+.48,z-Math.sin(ry)*i*.18,.15,.13,2.1,0,ry);
 for(const d of [-.72,.72])b.box(M.iron,x+Math.sin(ry)*d,y+.25,z+Math.cos(ry)*d,.55,.49,.11,0,ry)
}
function streetHouse(b,x,z,w,d,h,side){
 const m=choose(plaster),sx=x+side*(w/2+.05),back=x-side*(w/2+.05);
 b.box(m,x,h/2,z,w,h,d);b.box(M.lightStone,x,1.25,z,w+.18,2.5,d+.25);
 for(let y=3.1;y<h;y+=3.05){b.box(M.lightStone,x,y-.22,z,w+.22,.14,d+.28);for(let zz=z-d/2+1.6;zz<z+d/2-1;zz+=3.15){
  b.box(M.lightStone,sx,y+1.15,zz,.12,2.05,1.34);b.box(M.darkGlass,sx+side*.09,y+1.14,zz,.09,1.77,.94);
  if(zz<z+d/2-2){b.box(M.darkGlass,back,y+1.14,zz,.11,1.68,1.02);b.box(M.lightStone,back-side*.10,y+.23,zz,.32,.13,1.4);
  for(const a of [-1,1])b.box(shutters[Math.floor(h)%3],back-side*.08,y+1.15,zz+a*.75,.10,1.7,.43)}
  for(const k of [-1,1])b.box(shutters[Math.floor(h)%3],sx+side*.12,y+1.14,zz+k*.77,.15,1.82,.47);b.box(M.cream,sx+side*.16,y+.23,zz,.35,.13,1.65)
 }}
 for(let zz=z-d/2+2;zz<z+d/2-1.4;zz+=4.4){b.box(M.darkGlass,sx+side*.1,1.33,zz,.14,2.5,2.8);b.box(choose(shopMaterials),sx+side*.58,2.7,zz,1.35,.15,3.3,0,0,side*.13)}
 b.box(M.cream,x,h+.12,z,w+.8,.4,d+.65);
 const pitch=.27;for(let k of [-1,1])b.box(M.roof,x+k*w*.25,h+.22+w*.25*Math.tan(pitch),z,w*.52/Math.cos(pitch),.35,d+.85,0,0,-k*pitch);
 b.box(M.brick,x,h+.5+w*.5*Math.tan(pitch),z,.46,.25,d+.8);
 for(let n=0;n<Math.floor(d/9);n++){const px=x+rand(-w*.26,w*.26),pz=z+rand(-d*.37,d*.37);b.box(M.brick,px,h+w*.105+.65,pz,.8,1.65,1);b.box(M.cream,px,h+w*.105+1.45,pz,1,.17,1.2)}
 // Windows on short ends also read from the piazza.
 for(let k of [-1,1])for(let xx=x-w/2+1.8;xx<x+w/2-1;xx+=3.2)for(let y=4.2;y<h-1;y+=3.05)b.box(M.darkGlass,xx,y,z+k*(d/2+.03),1,1.67,.09)
}
function parapet(b,x,z,w,d,h,m=M.stone){
 b.box(M.concrete,x,h,z,w,.45,d);for(let k of [-1,1]){b.box(m,x,h+.38,z+k*(d/2-.2),w,.8,.42);b.box(m,x+k*(w/2-.2),h+.38,z,.42,.8,d)}
}
function annex(b,x,z,w,d,h){
 b.box(M.stone,x,h/2,z,w,h,d);parapet(b,x,z,w+.3,d+.3,h);
 for(let k of [-1,1]){
 for(let zz=z-d/2+1.8;zz<z+d/2-1;zz+=3.5)for(let yy=2;yy<h-.6;yy+=3)b.box(M.darkGlass,x+k*(w/2+.025),yy,zz,.08,1.45,1.95);
 for(let xx=x-w/2+1.8;xx<x+w/2-1;xx+=3.55)b.box(M.darkGlass,xx,h*.58,z+k*(d/2+.03),2,1.8,.08)
 }
}
function ticketEntrance(b,roof){
 const z=85.6,cx=-.8;
 for(let plazaZ=68;plazaZ<=87;plazaZ+=2.25)b.box(M.redMarble,cx,.604,plazaZ,29,.037,1.02);
 b.box(M.lightStone,cx,6.12,z,28,4.35,.76);
 for(const x of [cx-13.6,cx-4.9,cx+4.9,cx+13.6])b.box(M.lightStone,x,2.52,z,.94,3.8,.85);
 for(const x of [cx-9.15,cx,cx+9.15]){
  b.box(M.iron,x,3.91,z,8.35,1.05,.34);
  b.box(M.glassRoof,x,3.93,z-.19,8.12,.8,.08);
  for(let offset=-3.9;offset<=3.9;offset+=.64)b.box(M.iron,x+offset,3.94,z-.23,.058,.86,.09);
  for(const k of [-1,1]){
   b.box(M.darkGlass,x+k*3.23,1.95,z,1.55,2.72,.13);
   b.box(M.iron,x+k*4,2.15,z,.12,3.46,.21);
   b.box(M.iron,x+k*2.52,2.15,z,.11,3.46,.21);
  }
  b.box(M.iron,x,3.5,z,8.35,.12,.32);
 }
 const inscription=canvas(800,85,g=>{
  g.font='600 55px Arial';g.letterSpacing='15px';g.textAlign='center';g.fillStyle='#242824';g.fillText('SALONE BIGLIETTI',400,62,754);
 });
 b.place(new T.PlaneGeometry(25,2.66),mat('#ffffff',.87,0,{map:inscription,alphaTest:.4}),cx,5.64,z-.387,1,1,1,0,PI);
 hallGlazing(roof);
}

function stationHall(b,roof,hasStructure){
 // Main bar, side entrances and tranverse concourse. The interior starts above rail level.
 for(const [x,z,w,d] of [[-37.6,62.75,30.8,28.5],[28.1,62.75,90.2,28.5],[-20,53.35,6,9.7],[-38,84.25,30,14.5],[28.25,84.25,89.5,14.5],[-19.75,89.5,6.5,4]])b.box(M.marble,x,.29,z,w,.58,d);
 if(!hasStructure)for(let x=-52;x<72;x+=6)b.box(M.redMarble,x,.595,56,1.45,.035,11);
 // Alternating dark and pale bands in the ticket-hall pavement.
 for(let x=-23.3;x<-2.4;x+=3.65)b.box(M.greenMarble,x,.595,74,.62,.025,23.5);
 if(!hasStructure){
 // Main southern elevation; the waterfall projects forward of the long east wing.
 const front=88;for(let [x,w,h] of [[-39,25,8.5],[35,72,12.2]]){
 b.box(M.stone,x,(h+3.1)/2,front,w,h-3.1,1.1);b.box(M.iron,x,3.32,front+.54,w,.17,.19);
 for(let xx=x-w/2+.5;xx<x+w/2;xx+=3.5){b.box(M.darkGlass,xx+1.35,1.78,front,2.72,2.94,.18);b.box(M.stone,xx,1.75,front,.6,3.5,1.18)}
 b.box(M.lightStone,x,h-.18,front,w+.2,.32,1.3);
 }
 label(b,'FIRENZE  S. M. NOVELLA',36,7.15,front+.62,33,1.47,0,'#e2d7bf','#a78866');
 for(const k of [-1,1]){let x=k<0?-53:73;b.box(M.stone,x,8,70,.85,5.3,38);for(let z=52;z<=88;z+=4.2){b.box(M.stone,x,3.4,z,1.08,6.8,.65);b.box(M.darkGlass,x,3.55,z+1.8,.16,3.15,2.9)}}
 }
 // Fit out the simpler shell if the structural mesh is unavailable.
 if(!hasStructure){
 for(let x of (hasStructure?[-22,16]:[-25,-2]))for(let z=62;z<88;z+=7){b.box(M.greenMarble,x,5.45,z,1.25,9.8,1.12);b.box(M.lightStone,x,.91,z,1.46,.65,1.3)}
 b.box(M.lightStone,-28,3.8,73,.7,6.5,24);
 for(let i=0;i<6;i++){const deskX=hasStructure?17:4;b.box(M.greenMarble,deskX,1.23,64+i*3.3,2.8,1.28,2.9);b.box(M.darkGlass,deskX,2.45,64+i*3.3,.16,1.2,2.5)}
 for(let i=0;i<6;i++){let x=10+i*8;b.box(M.marble,x,3.6,64,6.5,6.1,.38);b.box(M.darkGlass,x,2.4,64.22,5.8,3.3,.08);label(b,['CAFFÈ','LIBRERIA','BIGLIETTI'][i%3],x,4.6,64.3,4.8,.55)}
 }
 for(let x=-45;x<72;x+=8){b.box(M.lamp,x,7.2,42,.14,.12,3);pool(b,x,.63,53,9,10)}
 for(let x=-47;x<69;x+=11)bench(b,x,59,.61,PI/2);
 if(!hasStructure){
 // Seven glazed strips run from the high ticket-hall roof down two glazed risers.
 const cx=-13.6,cw=25.2;
 for(let [y,z,d] of [[13.4,72.25,26.5],[8.65,88.25,5.5],[5.3,94.5,7]]){
  roof.box(M.glassRoof,cx,y,z,cw,.3,d);
  for(let i=0;i<=7;i++){const xx=cx-cw/2+i*cw/7;roof.box(M.iron,xx,y+.2,z,.21,.24,d+.12)}
  for(let zz=z-d/2;zz<=z+d/2;zz+=1.55)roof.box(M.steel,cx,y+.17,zz,cw,.08,.07);
 }
 for(let [z,y,h] of [[85.55,11.02,4.76],[91.02,6.98,3.34],[98.02,3.0,4.5]]){
 b.box(M.glassRoof,cx,y,z,cw,h,.22);for(let yy=y-h/2+.8;yy<y+h/2;yy+=1.05)b.box(M.iron,cx,yy,z+.14,cw,.075,.09);
 for(let xx=cx-cw/2+.92;xx<cx+cw/2;xx+=1.8)b.box(M.steel,xx,y,z+.13,.066,h,.095);
 for(let i=0;i<=7;i++)b.box(M.iron,cx-cw/2+i*cw/7,y,z+.13,.31,h+.1,.44)
 }
 for(let [x,z,w,d,h] of [[35.8,75,73.6,26,12.2],[-39.65,75,26,27,8.5],[10,56,126,13,9.5]])parapet(roof,x,z,w,d,h);
 // Glazed roof lantern over the transverse hall with ribbed copper flanks.
 for(let x=-50;x<72;x+=4.2){roof.box(M.glassRoof,x,9.86,56,3.8,.24,7.6);roof.box(M.iron,x+1.92,10.03,56,.15,.22,7.8)}
 // Recessed roof courts, service ducts, barrel lights and copper roof seams.
 for(let x=8;x<71;x+=15){roof.box(M.copper,x,12.65,74,7.3,.68,13);roof.box(M.glassRoof,x,13.07,74,6.4,.29,12);for(let z=69;z<=79;z+=2)roof.box(M.steel,x,13.27,z,6.4,.1,.07)}
 for(let x=-50;x<72;x+=2.2)roof.box(M.copper,x,9.77,56,.085,.12,12);
 for(const x of [-45,-36,53,64]){const y=x<0?8.9:12.6;roof.box(M.iron,x,y+.5,82,2.3,1,1.5);roof.box(M.steel,x,y+1,82,2.45,.13,1.65)}
 // West wing around the short buffers and the via Alamanni entrance.
 annex(b,-49,-4,12,90,6.4);annex(b,-66,40,30,11,7);annex(b,-85.7,-39,5.3,140,6);
 }
 if(hasStructure){ticketEntrance(b,roof);ticketOffice(b);concourseWall(b);headConcourse(b,roof)}
 // Royal pavilion projects on the Valfonda side, with a square plan and stone portico.
 annex(b,77,23,28,28,8.3);b.box(M.lightStone,91,6.7,23,5.2,.7,26);
 for(let z=12;z<35;z+=5.2)b.box(M.lightStone,93,3.3,z,.72,6.6,.72);
 if(!hasStructure)annex(b,69,-55,9,116,6.8)
}
const bufferGreen=mat('#596c66',.69,.13);
const soffit=photo('plastered_wall',3.65,'#b1ac9e',.86,.45);
const platformEdge=photo('sandstone_blocks_04',2.55,'#8e8a7b',.89,.38);
const platformTop=photo('pavement_02',3.15,'#a9a8a0',.46,.32);
const warmRailLamp=mat('#e6bc8a',.37,0,{emissive:'#ffb96a',emissiveIntensity:1.55});
const bufferPlate=new T.PlaneGeometry(1,1);
function trackEnd(b,number,x,z){
 const width=2.86,slope=-.49;
 for(const k of [-.72,.72]){
  b.beam(M.iron,x+k,.25,z-1.6,x+k,1.32,z,.18);
  b.beam(M.iron,x+k,.24,z+.55,x+k,1.32,z,.18);
  b.cyl(M.red,x+k,1.47,z-.2,.37,.075,.37,Math.PI/2);
 }
 b.box(bufferGreen,x,1.42,z,3.0,.33,.32);
 b.box(bufferGreen,x,.85,z+.64,width,1.48,.15,slope);
 const identifier=number===0?'1A':String(number);
 b.place(bufferPlate,lettering(identifier,'#f3edda','#596c66',width/1.48),x,.89,z+.727,width,1.39,1,slope);
 b.cyl(M.iron,x,1.63,z+.08,.06,.36);
 b.cyl(M.teal,x,1.91,z+.08,.32,.068,.32,Math.PI/2);
}

function platformBin(b,x,z,ground){
 const lid=matPlatformBin;
 for(const [dx,dz] of [[-.19,-.17],[-.19,.17],[.19,-.17],[.19,.17]])b.box(M.iron,x+dx,ground+.45,z+dz,.052,.90,.05);
 for(const dy of [.13,.36,.63,.88]){
  for(const dz of [-.19,.19])b.box(M.iron,x,ground+dy,z+dz,.43,.045,.043);
  for(const dx of [-.21,.21])b.box(M.iron,x+dx,ground+dy,z,.046,.045,.37);
 }
 b.box(lid,x,ground+.95,z,.46,.085,.425);
 b.box(M.black,x,ground+1.00,z,.30,.015,.083);
}
const matPlatformBin=mat('#426246',.69,.12);
function railway(b){
 b.box(M.ballast,-7,-.015,-123,159,.14,346);b.box(M.ballast,77,-.01,-229,18,.14,134);
 for(let n=0;n<=18;n++){
  let x=railX(n),end=buffer(n);
  for(let z=rear;z<end;z+=1){let xx=pathX(n,z);b.box(M.wood,xx,.095,z,2.52,.13,.23,0,Math.atan2(pathX(n,z+.5)-xx,.5))}
  for(let k of [-.7175,.7175])for(let z=rear;z<end;z+=4){let Z=Math.min(end,z+4),x1=pathX(n,z)+k,x2=pathX(n,Z)+k;b.box(M.steel,(x1+x2)/2,.23,(Z+z)/2,.095,.15,Math.hypot(x2-x1,Z-z)+.025,0,Math.atan2(x2-x1,Z-z))}
  trackEnd(b,n,x,end);
  if(n>=5&&n<=16){
   b.box(M.stone,x,.665,50.35,2.1,.19,.58);
   b.box(M.grass,x,.782,50.35,1.96,.07,.46);
   b.leaf(leaves[n%leaves.length],x,.98,50.35,.72,.48,.42);
  }
  if(n%2===0&&n<=16){
   const px=n===16?x+4.4:x+6.4,pw=n===16?5.4:9.1;
   let start=-204,finish=n===2?buffer(3):end;
   b.box(platformEdge,px,.327,(start+finish)/2,pw,.654,finish-start);
   b.box(platformTop,px,.677,(start+finish)/2,pw,.041,finish-start);
   for(let s of [-1,1]){b.box(M.yellow,px+s*(pw/2-.55),.68,(start+finish)/2,.19,.015,finish-start);b.box(M.lightStone,px+s*(pw/2-.18),.7,(start+finish)/2,.28,.05,finish-start)}
   if(n===2||n===4){const e=n===2?28:49,xx=n===2?px-2.3:px+2.3;b.box(M.concrete,xx,.33,(e+finish)/2,4.5,.66,e-finish)}
   const cstart=n<4?-115:-123,cend=finish-2;
   b.box(soffit,px,5.67,(cstart+cend)/2,pw-.68,.33,cend-cstart);
   b.box(M.lightStone,px,5.83,(cstart+cend)/2,pw-.56,.16,cend-cstart);
   for(let s of [-1,1]){
    b.box(M.steel,px+s*(pw*.24),5.95,(cstart+cend)/2,pw*.47,.13,cend-cstart,0,0,s*.055);
    for(let z=cstart;z<cend;z+=3.8)b.box(M.iron,px+s*(pw*.24),6.08,z,pw*.47,.08,.063,0,0,s*.055)
   }
   for(let z=cstart+3;z<cend;z+=12){
    b.box(M.concrete,px,3.15,z,.45,4.95,.52);
    b.box(platformEdge,px,1.05,z,.69,.70,.74);
    for(const dy of [.99,1.29])b.box(M.iron,px,dy,z,.73,.067,.78);
    b.box(M.iron,px,5.47,z+3.1,.22,.11,11.98);
    b.box(warmRailLamp,px,5.394,z+3.1,.14,.08,7.15);
    for(const k of [-1,1]){
     b.cyl(M.iron,px+k*2.15,5.49,z+1.65,.32,.067);
     b.cyl(M.lamp,px+k*2.15,5.451,z+1.65,.215,.019);
    }
    pool(b,px,.721,z,pw*1.3,12);bench(b,px+.70,z+4,.70);
    if(Math.round((z-cstart-3)/12)%3===1)platformBin(b,px+.84,z+.75,.70);
   }
   for(let z=cend-33;z>start;z-=46){
    for(let k=0;k<(n===16?1:2);k++){
     let num=n+k,offset=k?1.85:-1.85;
     label(b,num===0?'1A':String(num),px+offset,4.23,z,1.82,.97,0,'#ffffff','#1b3653');
     label(b,num===0?'1A':String(num),px+offset,4.23,z-.12,1.82,.97,PI,'#ffffff','#1b3653')
    }
   }
  }
 }
 // Beyond the end of the main canopies the east footpath reaches the
 // staggered 17/18 buffers and their narrow island at piazzale Montelungo.
 const ex=railX(16)+4.4;
 b.box(M.concrete,ex,.33,-226.5,5.4,.68,45);
 b.box(M.concrete,69.9,.33,-146,16.3,.68,7);
 b.box(M.concrete,76.3,.33,-196.75,6.8,.68,104.5);
 for(const x of [73.15,79.45])b.box(M.yellow,x,.69,-196.75,.17,.025,104.5);
 for(let z=-241;z<-146;z+=16){lamp(b,76.45,z,4.6,.68);if((z+241)%32===0)bench(b,76.45,z+5,.67)}
 for(const [x,z,num] of [[ex,42,'16'],[ex,-120,'16'],[76.1,-154,'17'],[77,-183,'18']]){
  b.box(M.iron,x,2.1,z,.16,2.95,.16);
  label(b,num,x,3.8,z+.08,2.15,1.26,0,'#ffffff','#153752');
  label(b,num,x,3.8,z-.08,2.15,1.26,PI,'#ffffff','#153752');
 }
 label(b,'17 · 18   ↑',ex,3.04,-119.9,3.6,.55,0,'#ffffff','#153752');
 for(let z=-247;z<-150;z+=46){
  b.cyl(M.iron,85,4.7,z,.2,9.4);b.beam(M.iron,62,9.2,z,85,9.2,z,.16);
  b.beam(M.iron,85,7.7,z,81.4,9.2,z,.12);
 }
 for(let z=-268;z<42;z+=47){
  for(const x of [-84,63]){b.cyl(M.iron,x,4.75,z,.23,9.5);b.beam(M.iron,x,7.3,z,x+(x<0?5:-5),9.35,z,.12)}
  b.beam(M.iron,-84,9.4,z,63,9.4,z,.15);
  for(let n=0;n<=18;n++){const xx=pathX(n,z);b.beam(M.iron,xx,9.4,z,xx,6.15,z,.062);if(z+47<buffer(n))b.beam(M.iron,xx,6.15,z,pathX(n,z+47),6.15,z+47,.045)}
 }
}
function basilica(b){
 // The south edge sections the choir. Its exterior eastern chapels face the station.
 const x=-43,z=137,wall=photo('sandstone_blocks_04',2.45,'#9b9483'),rib=M.lightStone;
 const glassMap=canvas(96,192,(g,w,h)=>{
 g.fillStyle='#414e4e';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=8)for(let x=0;x<w;x+=8){g.fillStyle=choose(['#7a8480','#586d75','#94705a','#72756b','#696879']);g.fillRect(x+1,y+1,7,7)}
 });const mosaic=mat('#d1c5a6',.4,.16,{map:glassMap,emissiveMap:glassMap,emissive:'#d6bb92',emissiveIntensity:.3});
 b.box(M.redMarble,x,.2,z,32,.4,16);
 for(const [xx,w,h] of [[x,14.4,20],[x-11.7,8.9,12.5],[x+11.7,8.9,12.5]]){
  b.box(wall,xx,h/2,z-7.7,w,h,.7);
  for(const k of [-1,1]){b.box(wall,xx+k*(w/2-.24),h/2,z,.49,h,16);
   b.box(M.roof,xx+k*w*.25,h+w*.09,z,w*.54,.47,16.75,0,0,-k*.32);
   b.box(rib,xx+k*(w/2-.2),h-.18,z,.67,.39,16.4);
   b.box(wall,xx+k*(w/2-.3),h*.46,z-8.25,.87,h*.95,1.55);
   b.place(new T.ConeGeometry(.5,1,4),rib,xx+k*(w/2-.3),h+.15,z-8.26,1.2,1.62,1.20,0,PI/4);
  }
  // Triangular masonry tympanum closes the exterior end under the pitched roof.
  const cross=new T.Shape();cross.moveTo(-w/2,0);cross.lineTo(w/2,0);cross.lineTo(0,w*.166);cross.closePath();
  const g=new T.ExtrudeGeometry(cross,{depth:.47,bevelEnabled:false});b.place(g,M.lightStone,xx,h,z-7.95,1,1,1);
  for(let k of [-1,0,1]){let wx=xx+k*w*.209,wh=h*(k===0?.58:.51),ww=w*.168,base=h*.165,mid=base+wh/2;
   for(let f of [-1,1]){let zz=z-7.7+f*.42;b.box(rib,wx,mid,zz,ww+.35,wh+.40,.10);
    b.box(mosaic,wx,mid,zz+f*.09,ww,wh,.10);
    for(let n=0;n<5;n++)b.box(M.iron,wx,base+wh*n/5,zz+f*.16,ww,.07,.07);
    b.box(M.iron,wx,mid,zz+f*.15,.09,wh,.07);
    for(let sign of [-1,1])b.beam(rib,wx+sign*ww*.5,mid+wh*.5,zz,wx,mid+wh*.5+ww*.75,zz,.24);
   }
  }
  // Cross-ribs and a visible cut stone arch at the sawn end of each chapel.
  for(let zz of [z-3,z+6.84])for(let sign of [-1,1]){
   let last=[xx+sign*(w*.47),h*.52];for(let n=1;n<=10;n++){let t=n/10,now=[xx+sign*w*.47*Math.cos(t*PI/2),h*(.52+.45*Math.sin(t*PI/2))];
    b.beam(rib,last[0],last[1],zz,now[0],now[1],zz,.32);last=now}
   b.box(rib,xx+sign*w*.47,h*.26,zz,.41,h*.52,.53);
  }
 }
 const tx=x-20,tz=z-1;
 b.box(wall,tx,13.4,tz,6.2,26.8,6.2);
 for(let y of [5,12,18.5,23,26.7,27.3])b.box(rib,tx,y,tz,6.64,.42,6.64);
 for(let y of [16.4,21.2,24.8])for(let k of [-1,1])for(let q of [-1.12,1.12]){
  b.box(M.black,tx+q,y,tz+k*3.13,1.18,2.28,.08);b.ball(M.black,tx+q,y+1.12,tz+k*3.13,1.18,1.04,.082);
  b.box(M.black,tx+k*3.13,y,tz+q,.08,2.28,1.18);b.ball(M.black,tx+k*3.13,y+1.12,tz+q,.08,1.04,1.18)
 }
 const spire=new T.ConeGeometry(.5,1,8);b.place(spire,M.stone,tx,33.3,tz,6.85,12,6.85);b.cyl(M.iron,tx,39.8,tz,.12,1.45);
 for(let a=0;a<8;a++){let angle=a*PI/4;b.beam(rib,tx+3.33*Math.sin(angle),27.4,tz+3.33*Math.cos(angle),tx,39.25,tz,.09)}
}
function stair(b,x,z,axis=1){
 const n=25;
 for(let i=0;i<n;i++){const y=-5.15+i*.216;b.box(M.lightStone,x+i*.32*axis,y-.14,z,.34,.28,3.4)}
 for(const k of [-1,1]){b.beam(M.steel,x,-4.18,z+k*1.72,x+axis*7.7,.98,z+k*1.72,.085);
 for(let i=0;i<n;i+=5)b.cyl(M.iron,x+i*.32*axis,-4.73+i*.216,z+k*1.72,.075,.94)}
}
const galleryMetal=mat('#777b75',.43,.30);
const shopGlazing=mat('#bcd5cc',.20,.14,{transparent:true,opacity:.18,depthWrite:false});

function shopWindow(b,x,z){
 b.box(shopGlazing,x,-3.39,z,5.3,3.55,.045);
 b.box(galleryMetal,x,-5.24,z,5.38,.074,.11);
 for(const side of [-1,1]){
  const edge=x+side*2.7;
  b.box(galleryMetal,edge,-3.89,z,.087,2.77,.087);
  let p=[edge,-2.5];
  for(let i=1;i<=6;i++){
   const angle=i*Math.PI/12;
   const q=[edge-side*1.1*(1-Math.cos(angle)),-2.50+1.03*Math.sin(angle)];
   b.beam(galleryMetal,p[0],p[1],z,q[0],q[1],z,.09);p=q;
  }
 }
 b.box(M.lamp,x,-1.47,z,3.32,.08,.105);
}

function galleryStreetEntrance(b){
 const x=-26;
 for(let i=0;i<24;i++){
  const y=.025-(i+1)*.228;
  b.box(M.lightStone,x,y-.14,101.4+i*.84,4.78,.285,.86);
  b.box(M.iron,x,y+.012,101.69+i*.84,4.62,.026,.067);
 }
 b.box(M.marble,-23,-5.63,124,11.3,.34,4.6);
 for(const k of [-1,1]){
  const sx=x+k*2.53;
  b.box(M.stone,sx,.38,111,.34,.81,21);
  b.beam(M.iron,sx,1.02,100.95,sx,-4.45,121.44,.075);
  b.beam(M.steel,sx,1.11,100.82,sx,1.11,121.59,.094);
  for(let z=101;z<=122;z+=2.9)b.cyl(M.iron,sx,.93,z,.084,.78);
 }
 b.box(M.stone,x,.3,102.7,5.5,.75,.48);
 label(b,'GALLERIA COMMERCIALE · S.M. NOVELLA',x,.62,102.43,5.33,.26,PI,'#e1c7a2','#5a5142');
 b.box(M.lamp,x,-.093,102.75,4.34,.056,.12);
}

function galleria(b){
 const floor=-5.46,z=140.8;
 b.box(M.marble,41,floor-.2,z,131,.4,8.2);b.box(M.lightStone,44,-2.8,z-4.05,122,5.4,.35);
 for(const dz of [-2.4,-.73,.94,2.61])b.box(M.redMarble,39.6,floor+.008,z+dz,122,.025,.75);
 for(let dz=-3.63;dz<=2.85;dz+=.255)b.box(galleryMetal,38,-.72,z+dz,121,.064,.238);
 for(let x=-15;x<96;x+=4.4)for(const dz of [-2.02,.04,2.02]){
  b.cyl(M.iron,x,-.777,z+dz,.47,.055);
  b.cyl(M.lamp,x,-.811,z+dz,.33,.041);
 }
 for(let x=-8;x<87;x+=10.5)pool(b,x,floor+.029,z,11,8);

 const bookColors=['#b77d58','#697968','#d5b998','#626773','#ba9866','#975f58'].map(c=>mat(c,.75));
 for(let i=0;i<4;i++){
 let x=-14+i*10.65,m=shopMaterials[i%5];b.box(m,x+4.7,-2.88,z-3.78,9.9,4.7,.18);
 // Recessed displays inside each bay, side reveals, lit shelves and shop merchandise.
 b.box(M.greenMarble,x+4.7,-5.24,z-2.96,9.2,.30,1.45);
 for(let side of [-1,1])b.box(M.lightStone,x+4.7+side*4.64,-3.18,z-3.05,.23,4.1,1.4);
 for(let shelf=0;shelf<3;shelf++){
 const yy=-4.75+shelf*.85;b.box(M.wood,x+3.1,yy,z-3.17,5.6,.09,.75);
 for(let n=0;n<11;n++){if((i+n+shelf)%6===0)continue;const height=rand(.24,.57);
 b.box(choose(bookColors),x+.64+n*.47,yy+height*.5+.05,z-3.15,rand(.16,.38),height,.32,0,rand(-.13,.13))}
 b.box(M.lamp,x+3.15,yy+.065,z-3.51,5.1,.035,.045)
 }
 b.box(M.darkGlass,x+8.02,-3.46,z-3.56,1.42,3.04,.10);b.box(M.trim,x+7.61,-3.58,z-3.43,.055,.51,.08);
 for(let j=0;j<4;j++)b.box(M.trim,x+.26+j*3,-3.40,z-2.31,.10,3.08,.12);
 b.box(m,x+4.7,-1.47,z-2.32,9.78,.93,.24);
 const names=['LIBRERIA','CAFFÈ','FIORI','BOTTEGA','PELLETTERIA','EDICOLA','OTTICA','GELATERIA','FORNO'];
 label(b,names[i],x+4.7,-1.56,z-2.17,6.8,.72,0,'#fff0c8','#49433c');
 b.box(M.lamp,x+4.7,-.96,z-1.2,6,.1,.22);pool(b,x+4.7,floor+.012,z,12,9);
 shopWindow(b,x+3.18,z-2.20);
 if(i%2===0)bench(b,x+6,z+.8,floor,PI/2)
 }
 // Opposing E–I units are sliced through their back walls at the plinth edge.
 for(let i=0;i<5;i++){
  const xx=-14+i*8.55;
  b.box(M.redMarble,xx+4.1,floor+.015,z+3.46,8.35,.04,2.1);
  b.box(M.lightStone,xx,-2.9,z+3.39,.18,4.95,2.3);
  b.box(shopMaterials[(i+2)%5],xx+2.55,-4.75,z+3.45,3.55,1.35,.74);
  b.box(M.marble,xx+2.55,-4.02,z+3.45,3.68,.13,.86);
  b.box(M.black,xx+3.8,-3.84,z+3.41,.4,.27,.15);
  for(let n=0;n<5;n++)b.box(choose(bookColors),xx+1.15+n*.46,-3.86,z+3.42,.25,.21,.23);
  b.box(M.trim,xx+5.8,-3.27,z+2.51,.10,4.15,.10);
  b.box(shopMaterials[(i+2)%5],xx+4.12,-1.2,z+2.5,8.1,.63,.24);
  shopWindow(b,xx+4.0,z+2.55);
  label(b,['EDICOLA','FIORI','OTTICA','GELATERIA','FORNO'][i],xx+4.12,-1.21,z+2.31,5.3,.52,PI,'#fff0c8','#47423b');
 }
 for(let x=-22;x<96;x+=13){b.box(M.concrete,x,-2.8,z+2.97,.45,5.3,.5);b.box(M.lamp,x+.27,-2.2,z+2.97,.08,1.2,.18)}
 stair(b,79,141);stair(b,-15,141,-1);
 label(b,'↑  PIAZZA UNITÀ  /  VIA PANZANI',83,-1.68,z-3.5,12.3,.72);label(b,'←  STAZIONE',-16,-1.12,z+2,5.7,.6);
 // The escalators descend directly from the head concourse, alongside the shops.
 b.box(M.marble,-20,-5.64,108,6,.34,64);
 b.box(M.lightStone,-23,-2.9,98,.25,5,41);b.box(M.lightStone,-23,-2.9,132,.25,5,8);
 b.box(M.lightStone,-17,-2.9,105,.25,5,69);
 galleryStreetEntrance(b);
 const upper=61.35,lower=77.65;
 for(const x of [-21.17,-18.83]){
  for(let i=0;i<34;i++){
   const y=.62-6.03*i/33,z=upper+(lower-upper)*i/33;
   b.box(M.steel,x,y-.12,z,1.43,.25,.503);
   for(const dx of [-.68,.68])b.box(M.yellow,x+dx,y+.01,z,.035,.025,.5);
  }
  for(const k of [-1,1]){
   const edge=x+k*.8;
   b.beam(M.iron,edge,1.64,upper,edge,-4.41,lower,.101);
   b.beam(M.darkGlass,edge,1.24,upper,edge,-4.81,lower,.56);
   b.beam(M.lamp,edge,.49,upper,edge,-5.50,lower,.032);
   b.beam(M.iron,edge,1.64,upper-.96,edge,1.64,upper,.101);
  }
 }
 b.box(M.lightStone,-20,4.46,60.45,5.19,.84,.48);
 for(const sign of [-1,1])b.box(M.lightStone,-20+sign*2.52,2.38,60.49,.46,3.54,.59);
 label(b,'↓  GALLERIA COMMERCIALE',-20,4.5,60.178,4.68,.53,PI,'#eee8df','#323733');
 for(let z=86;z<137;z+=8){b.box(M.lamp,-20,-.61,z,2.8,.10,.24);pool(b,-20,floor+.015,z,6.2,11)}

}
const poolTile=mat('#aad3cd',.34,.08,{emissive:'#5cb4b7',emissiveIntensity:.07});
function fountainRing(b,x,z){
 b.box(M.marble,x,-5.66,z,10.4,.42,9.75);
 b.cyl(poolTile,x,-5.25,z,5.93,.085);
 for(let i=0;i<48;i++){
  const a=i*PI/24,xx=x+3.09*Math.cos(a),zz=z+3.09*Math.sin(a);
  b.box(M.lightStone,xx,-4.92,zz,.42,.80,.43,0,-a);
  b.box(M.trim,xx,-4.487,zz,.46,.085,.45,0,-a);
  const ax=x+3.25*Math.cos(a),az=z+3.25*Math.sin(a);
  b.box(M.concrete,ax,-.31,az,.46,.64,.49,0,-a);
  const next=a+PI/24;
  if(i%3===0)b.cyl(M.iron,ax,.47,az,.051,.99);
  for(const y of [.42,.97])b.beam(M.iron,ax,y,az,x+3.25*Math.cos(next),y,z+3.25*Math.sin(next),.047);
 }
}

export function fountainWater(scene){
 const geometry=new T.BufferGeometry(),positions=new Float32Array(180*3);
 geometry.setAttribute('position',new T.BufferAttribute(positions,3));
 const drops=new T.Points(geometry,new T.PointsMaterial({color:'#e4ffff',size:.038,transparent:true,opacity:.72,depthWrite:false}));
 drops.frustumCulled=false;scene.add(drops);
 const glow=new T.PointLight('#c1e0ff',13,17,1.4);
 glow.position.set(-25.5,-.05,127.55);scene.add(glow);
 return (time,day)=>{
  glow.intensity=15+day*42;
  for(let i=0;i<180;i++){
   const t=(time*(.54+i%7*.025)+i*.618034)%1,angle=i*2.399963;
   const radius=t*t*(.26+(i%11)*.047);
   positions[i*3]=-25.5+radius*Math.cos(angle);
   positions[i*3+1]=-5.202+4*t*(1-t)*(1.73+(i%12)*.043);
   positions[i*3+2]=127.55+radius*Math.sin(angle);
  }
  geometry.attributes.position.needsUpdate=true;
 };
}

function cab(b,x,z,angle){
 contact(b,x,.082,z,3.8,5.3);const c=matCab,cs=Math.cos(angle),sn=Math.sin(angle);function part(m,xx,y,zz,w,h,d){b.box(m,x+xx*cs+zz*sn,y,z-xx*sn+zz*cs,w,h,d,0,angle)}
 part(c,0,.62,0,1.75,.68,4.25);part(M.darkGlass,0,1.16,-.18,1.52,.56,2.35);part(c,0,1.48,-.17,1.51,.13,1.9);part(M.yellow,0,1.64,-.14,.63,.18,.36);
 for(const k of [-1,1]){part(M.white,k*.62,.66,2.14,.39,.2,.05);part(M.red,k*.64,.7,-2.14,.35,.17,.05);for(let e of [-1,1])part(M.black,k*.85,.35,e*1.32,.19,.53,.55)}
}
const matCab=mat('#e2e0d4',.33,.16);
export function createStation(scene,structure){
 const b=new Batch(),r=new Batch(),roof=new T.Group();scene.add(roof);
 // The near face is physically open; upper slabs leave wells above both stairs.
 b.box(M.earth,0,-6.85,-75,222,2.75,442);b.box(M.iron,0,-8.38,-75,222.5,.35,442.5);b.box(M.trim,0,-8.09,-75,222.3,.09,442.3);
 b.box(M.earth,0,-2.82,-119,222,5.58,354);
 b.box(M.earth,-67,-2.82,66,88,5.58,16);b.box(M.earth,47,-2.82,66,128,5.58,16);
 b.box(M.earth,-70,-2.82,104,82,5.58,60);
 b.box(M.earth,-26,-2.82,86.9,6,5.58,25.8);b.box(M.earth,47,-2.82,104,128,5.58,60);
 for(const [x,z,w,d] of [[0,-119,222,354],[-67,66,88,16],[47,66,128,16],[-70,102,82,56],[-26,86.9,6,25.8],[47,102,128,56],[-20,105,6,34]])b.box(M.asphalt,x,-.17,z,w,.38,d);b.box(M.concrete,-69,-.27,138,84,.58,16);
 // Ground over the galleries and stairwell openings.
 for(const [x,w] of [[-25,3],[30.4,96.2],[98.6,24.8]])b.box(M.pave,x,-.25,141,w,.62,9.95);
 b.box(M.pave,38,-.25,134,146,.62,4.2);b.box(M.pave,38,-.25,145,146,.62,2);
 galleria(b);railway(b);stationHall(b,r,!!structure);basilica(b);
 // Piazza island, aprons, pedestrian crossings and perimeter kerbs.
 b.box(M.pave,9,.09,94,141,.2,9);
 for(const [x,w] of [[-36,12.4],[17.95,81.1]]){
  b.box(M.pave,x,.08,111.7,w,.17,16.3);
  b.box(M.grass,x,.23,111.7,w-.5,.23,14.5);
 }
 b.box(M.pave,6,.36,111.7,2.3,.08,14.65);b.box(M.pave,26,.36,112,1.9,.08,14.65,0,.53);
 for(let x=-72;x<86;x+=8.2){b.box(M.cream,x,.04,102,3.3,.02,.15);b.box(M.cream,x,.04,124,3.3,.02,.15)}
 fountainRing(b,-25.5,127.55);
 for(let x of [-60,72])for(let k=0;k<8;k++)b.box(M.white,x,.055,98+k*.76,3.4,.02,.38);
 for(let i=0;i<12;i++){const x=-48+i*5.25;if(Math.abs(x+26)>7.8)cab(b,x,99.5,PI/2+rand(-.035,.035))}
 for(let k=0;k<6;k++)cab(b,-89,59+k*6.6,0);
 for(let x=-48;x<79;x+=11)lamp(b,x,96.9,5.7);for(let x=-76;x<83;x+=17)lamp(b,x,122.4,6.4);
 for(let x=-40;x<60;x+=8.8){if(x%3>1)tree(b,x,114,rand(3.2,4.6));bench(b,x,117.9,.28,PI/2)}
 // Streets parallel to the rails. The tram curves from Alamanni through the piazza.
 for(let k of [-1,1]){const xx=k<0?-104:103;b.box(M.pave,xx,.09,-76,14,.2,438);
  let z=-292,count=0;while(z<78){let d=Math.min(rand(12,23),84-z);if(d<5)break;
  const w=rand(8.7,13.1);streetHouse(b,xx+k*rand(-.4,.7),z+d/2,w,d-.85,rand(9.8,17.6),-k);z+=d;count++;
  if(count%3===0){const gap=rand(5,15);tree(b,xx,z+gap*.5,rand(7.5,10));z+=gap}}
 
  for(let z=-278;z<100;z+=14.2){if(rand()>.23)tree(b,xx-k*8.6,z,rand(5.3,9));if(rand()>.55)lamp(b,xx-k*7.7,z,6)}
 }
 for(let z=-128;z<0;z+=9.5)tree(b,87,z,rand(7.7,10.2),true);
 for(let x=-83;x<-50;x+=7)tree(b,x,128,rand(5.4,7.2),true);
 // Island paths and terracotta planters at the side entrance.
 for(let k=0;k<11;k++){let x=-75+k*3.2;b.cyl(M.lightStone,x,.42,86,.95,.8);b.leaf(leaves[k%6],x,1.02,86,1.50,1.05,1.45)}
 for(let x of [51,59,68,93])tree(b,x,132,rand(5,8));
 // Tram pair follows a quarter-circle into the forecourt.
 for(let lane=0;lane<2;lane++)for(let gauge of [-.7175,.7175]){
 let tx=-93+lane*3.3+gauge,rad=12-lane*3.3-gauge;
 b.box(M.steel,tx,.058,(-289+106)/2,.105,.07,395);
 let prev=[tx,106];
 for(let i=1;i<=16;i++){let a=PI*.5*i/16,now=[-81-rad*Math.cos(a),106+rad*Math.sin(a)];b.beam(M.steel,prev[0],.07,prev[1],now[0],.07,now[1],.11);prev=now}
 b.box(M.steel,-55,.063,106+rad,52,.07,.07) // width along x
 }
 b.box(M.concrete,-96.2,.22,31,2.7,.45,48);
 for(let z=12;z<52;z+=7){b.box(M.iron,-96.9,1.8,z,.14,3.15,.16);b.box(M.darkGlass,-97,1.42,z+2,.1,2.42,3.9);b.box(M.steel,-96.1,3.38,z+2,2.8,.17,6.8)}
 label(b,'ALAMANNI • STAZIONE',-96.7,2.6,49.5,2.2,.42);
 for(let z=-265;z<113;z+=31)lamp(b,-90.5,z,6.4);
 if(structure)addStationStructure(scene,roof,structure);
 r.finish(roof);b.finish(scene);return {roof};
}
