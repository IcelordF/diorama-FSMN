import {T,M,mat,rand,choose} from './model.js';
import {railX,side,stopZ,clamp} from './traffic.js';
import {vehicleSegments,firstDoorLocal,powerCar} from './vehicles.js';
import {waitingSeats} from './station-interior.js';
import {aisleWalker,transferPose,legPose} from './pedestrians.js';
const {PI}=Math;
export function passengers(scene,traffic){
 const people=[];
 function add(x,y,z,mode,extra={}){people.push({x,y,z,mode,seed:rand(0,20),scale:rand(.88,1.08),yaw:rand(0,6.28),...extra})}
 // Parallel walking lanes are clear of the benches, shop counters and roof piers.
 function aisle(count,x1,x2,z,y,direction,spacing=.65){
  for(let i=0;i<count;i++){
   const line=z+(i%3)*spacing,u=direction<0;
   add(x1,y,line,'aisle',{ax:u?x2:x1,bx:u?x1:x2,az:line,bz:line,
    speed:rand(.88,1.34),phase:i*(x2-x1)/count+rand(0,2)})
  }
 }
 aisle(26,-47,64,53.0,.62,1);aisle(24,-47,64,56.2,.62,-1);
 aisle(10,-12,11,67.1,.63,1,.28);
 for(const [i,[x,z,yaw]] of waitingSeats.entries()){
  if(i%4!==1)add(x,.63,z,'seated',{yaw,scale:rand(.93,1.02)});
 }
 aisle(9,-22.5,-4,69.2,.62,1);aisle(13,2,70,94.1,.22,-1);aisle(8,-69,-30,92,.22,1);
 aisle(16,-11,75,139.55,-5.43,1,.19);aisle(7,-11,75,140.55,-5.43,-1,.18);
 // Walkers on the exposed eastern platforms keep to either side of the lamp columns.
 for(const [x,z1,z2,count] of [[railX(16)+3.2,-236,-119,8],[railX(16)+5.5,-117,-238,6],[74.6,-230,-149,5],[78,-151,-229,4]]){
  for(let i=0;i<count;i++)add(x,.7,z1,'aisle',{ax:x,bx:x,az:z1,bz:z2,speed:rand(.9,1.22),phase:i*Math.abs(z2-z1)/count});
 }
 for(let n=0;n<16;n+=2)for(let i=0;i<5;i++)add(railX(n)+rand(8.9,9.7),.7,rand(-145,n<6?-61:41),'waiting');
 for(const s of traffic.trains){const lens=vehicleSegments(s);let distance=0;
  for(let i=0;i<lens.length;i++){
   const flip=i===lens.length-1,local=firstDoorLocal(s,lens[i]);
   const doorOffset=-distance-lens[i]/2+(flip?-local:local);distance+=lens[i];
   if(powerCar(s,i))continue;
   for(let j=0;j<4;j++)add(0,.7,0,'transfer',{train:s,doorOffset,alight:j<2,slot:j%2,
    lane:j<2?3.08+j*.54:4.16+(j%2)*.56,stagger:rand(0,1.3),speed:rand(.94,1.25)})
  }
 }
 const groups={};const Y=new T.Vector3(0,1,0),dummy=new T.Object3D(),q=new T.Quaternion(),m=new T.Matrix4(),v=new T.Vector3(),sc=new T.Vector3();
 const tones=['#a87558','#c9946f','#dcb08a','#925f45','#bf8d6a'],coats=['#a8503f','#566b7a','#516357','#d4c0a3','#84717c','#363d47','#3e6564','#b39358'],pants=['#36434d','#45433c','#38444f','#6b6058'],bags=['#724837','#3a484a','#9d5a40'];
 function part(name,geo,colors,staticColor=false){let mesh=new T.InstancedMesh(geo,mat('#ffffff',.9),people.length);mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;people.forEach((p,i)=>mesh.setColorAt(i,new T.Color(choose(colors))));mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);groups[name]=mesh;scene.add(mesh)}
 const ball=new T.SphereGeometry(.5,9,7),box=new T.BoxGeometry(1,1,1);
 function profile(rings){return new T.LatheGeometry(rings.map(([r,y])=>new T.Vector2(r,y)),9)}
 const jacket=profile([[.28,-.5],[.46,-.47],[.42,-.19],[.48,.21],[.51,.32],[.41,.4],[.23,.47],[.18,.5]]);
 const legGeo=profile([[.29,-.5],[.35,-.45],[.34,-.22],[.42,-.04],[.38,.03],[.49,.34],[.47,.5]]);
 const sleeve=profile([[.27,-.5],[.36,-.44],[.36,-.06],[.44,.24],[.46,.38],[.28,.49]]);
 const faceGeo=profile([[.12,-.49],[.35,-.38],[.47,-.15],[.5,.18],[.46,.34],[.32,.46],[.1,.5]]);
 
 part('head',faceGeo,tones);part('hair',ball,['#483a30','#403632','#78614b','#4a413b']);part('torso',jacket,coats);part('legs0',legGeo,pants);part('legs1',legGeo,pants);part('arm0',sleeve,coats);part('arm1',sleeve,coats);
 part('shin0',legGeo,pants);part('shin1',legGeo,pants);part('foot0',ball,['#423b36','#5c5145']);part('foot1',ball,['#423b36','#5c5145']);part('hand0',ball,tones);part('hand1',ball,tones);part('neck',ball,tones);part('nose',ball,tones);part('pack',ball,bags);
 part('case',box,bags);part('handle',box,['#878682']);
 for(const [target,source] of [['arm0','torso'],['arm1','torso'],['legs1','legs0'],['shin0','legs0'],['shin1','legs0'],['foot1','foot0'],['hand0','head'],['hand1','head'],['neck','head'],['nose','head']]){groups[target].instanceColor=groups[source].instanceColor}
 return (time,liveTrains=null)=>{
 for(let i=0;i<people.length;i++){const p=people[i];
 const train=p.train&&(liveTrains?liveTrains.get(p.train.type):p.train);
 const pose=p.mode==='transfer'?(!train||stopZ(train)+p.doorOffset < -203?{x:0,y:0,z:0,yaw:0,visible:false,walking:false,distance:0}:transferPose(p,train)):
  p.mode==='aisle'?aisleWalker(p,time):{...p,visible:true,walking:false,distance:0};
 const {x,y,z,yaw:rot,walking,distance}=pose,scale=pose.visible?p.scale:0;
 const seated=p.mode==='seated',sink=seated?.34:0;
 const gait=distance/p.scale,leg=walking?.38*Math.sin(2*PI*gait/1.16):0;
 dummy.position.set(x,y,z);dummy.rotation.set(0,rot,0);dummy.scale.setScalar(scale);dummy.updateMatrix();
 function set(name,xx,yy,zz,w,h,d,angle=0){v.set(xx,yy,zz);q.setFromAxisAngle(axis,angle);sc.set(w,h,d);m.compose(v,q,sc).premultiply(dummy.matrix);groups[name].setMatrixAt(i,m)}
 set('head',0,1.58-sink,.013,.235,.265,.213);set('nose',0,1.56-sink,.116,.061,.079,.065);set('neck',0,1.435-sink,0,.12,.17,.13);
 set('hair',0,1.65-sink,-.018,.244,.16+(i%4===0?.12:0),.217);set('torso',0,1.15-sink,0,i%5===0?.48:.418,.63,.286);
 set('pack',0,1.14,-.16,!seated&&i%7===1?.32:0,.44,.17);
 for(let k=0;k<2;k++){const sign=k*2-1;const f=seated?{hip:.517,kneeY:.44,kneeZ:.395,ankleY:.095,z:.48}:legPose(gait,k,walking),xx=sign*.087;
 const limb=(name,y1,z1,y2,z2,w)=>set(name,xx,(y1+y2)/2,(z1+z2)/2,w,Math.hypot(y2-y1,z2-z1)+.038,w*1.08,-Math.atan2(z2-z1,y1-y2));
 limb('legs'+k,f.hip,0,f.kneeY,f.kneeZ,.173);limb('shin'+k,f.kneeY,f.kneeZ,f.ankleY,f.z,.138);
 set('foot'+k,xx,f.ankleY-.026,f.z+.044,.145,.131,.243);
 set('arm'+k,sign*.208,1.17-sink,seated?.09:-sign*Math.sin(leg)*.20,.136,.43,.144,seated?-.48:leg*sign);
 set('hand'+k,sign*.215,.898-sink,seated?.20:-sign*Math.sin(leg)*.43,.09,.16,.098)}
 const luggage=!seated&&i%3===0?1:0;set('case',.27,.265,-.28,.32*luggage,.48*luggage,.25*luggage,-.15);set('handle',.25,.65,-.19,.026*luggage,.47*luggage,.026*luggage,.32)
 }
 for(let mesh of Object.values(groups))mesh.instanceMatrix.needsUpdate=true
 };
}
const axis=new T.Vector3(1,0,0);
