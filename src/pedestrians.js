// Horizontal coordinates are metres; yaw zero faces the head concourse (+z).
import {clamp,railX,side,stopZ} from './traffic.js';

export function followPath(points,distance) {
 let left=Math.max(0,distance);
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[X,Z]=points[i];
  const length=Math.hypot(X-x,Z-z);if(length<.0001)continue;
  if(left<=length||i===points.length-1){
   const f=Math.min(1,left/length);
   return {x:x+(X-x)*f,z:z+(Z-z)*f,yaw:Math.atan2(X-x,Z-z),walking:distance>0&&left<length,finished:left>=length}
  }
  left-=length;
 }
 return {x:points[0][0],z:points[0][1],yaw:0,walking:false,finished:true}
}

export function aisleWalker(p,time) {
 const {ax,az,bx,bz,speed,phase}=p,length=Math.hypot(bx-ax,bz-az),travel=length/speed,rest=3.5;
 const t=(time+phase)%(2*(travel+rest)),back=t>=travel+rest,local=t%(travel+rest);
 const f=clamp(local/travel),fraction=back?1-f:f;
 const yaw=Math.atan2(bx-ax,bz-az)+(back?Math.PI:0);
 return {x:ax+(bx-ax)*fraction,z:az+(bz-az)*fraction,y:p.y,
  yaw:yaw+Math.PI*clamp((local-travel-1)/1.4),walking:local<travel,distance:f*length,visible:true}
}

export function transferPose(p,s){
 const k=side(s.track),cx=railX(s.track),doorZ=stopZ(s)+p.doorOffset;
 const inside=cx+k*(s.w/2-.48),outside=cx+k*2.15,lane=cx+k*p.lane;
 const waitingZ=doorZ+(p.slot?1:-1)*(2.1+p.slot*.72);
 const hidden={x:cx,z:doorZ,y:.7,yaw:0,walking:false,distance:0,visible:false};
 if(s.state==='away')return hidden;
 const waiting={x:lane,z:waitingZ,y:.7,yaw:Math.atan2(cx-lane,doorZ-waitingZ),walking:false,distance:0,visible:true};
 if(s.state==='arrival')return p.alight?hidden:waiting;
 if(!p.alight&&(s.state==='departure'||s.elapsed>=s.dwell-8))return hidden;
 // Each doorway has separate alighting and boarding windows. People queue beside the door.
 const elapsed=s.state==='departure'?s.dwell+s.elapsed:s.elapsed;
 const gate=p.alight?5+p.slot*3.2+p.stagger:Math.min(Math.max(19,s.dwell*.37),s.dwell-25)+p.slot*5.2+p.stagger;
 if(elapsed<gate)return p.alight?hidden:waiting;
 const distance=(elapsed-gate)*p.speed;
 const longPlatform=s.track>=5&&s.track<=16;
 const exitZ=longPlatform?53.8+p.slot*.8:stopZ(s)+1.4;
 const exitX=lane>0?60:-46;
 const island=s.track-s.track%2;
 const gateX=railX(island)+(island===4?8.7:island===16?4.4:6.4)+(p.slot-.5)*.8;
 const walkOut=longPlatform?[[lane,47.9],[gateX,48.5],[gateX,exitZ],[exitX,exitZ],[exitX,60+p.slot*.8]]:[[lane,exitZ]];
 const route=p.alight?[[inside,doorZ],[outside,doorZ],[lane,doorZ+.6],...walkOut]:
  [[lane,waitingZ],[lane,doorZ],[outside,doorZ],[inside,doorZ]];
 const a=followPath(route,distance);
 if(a.finished)return hidden;
 const inDoor=Math.abs(a.z-doorZ)<.65&&Math.abs(a.x-cx)<2.13;
 if(inDoor&&(s.state!=='dwell'||s.doors<.94))return p.alight?hidden:waiting;
 return {...a,y:.7+(inDoor?.23:0)*clamp((2.13-Math.abs(a.x-cx))/.75),visible:true,distance}
}

// A planted foot moves backward relative to the hips at walking speed.
// The returning foot clears the floor, then the knee is solved between hip and ankle.
export function legPose(distance,foot,walking){
 const stride=1.16,phase=(distance/stride+foot*.5)%1,stance=phase<.57;
 let z=0,lift=0;
 if(walking){
  if(stance)z=stride*(.285-phase);
  else{const u=(phase-.57)/.43;z=stride*(-.285+.57*(u*u*(3-2*u)));lift=.113*Math.sin(Math.PI*u)}
 }
 const ankleY=.095+lift,hip=.857,dy=ankleY-hip,d=Math.hypot(dy,z);
 const bend=Math.sqrt(Math.max(0,.419**2-(d/2)**2));
 return {ankleY,z,kneeY:(hip+ankleY)/2+bend*z/d,kneeZ:z/2-bend*dy/d,hip}
}
