// Coordinates are metres, z increases toward the buffer stops.
export const rear=-296;
export const railX=n=>n===17?70.8:n===18?81.8:-80+Math.floor(n/2)*17.3+(n%2)*12.8;
export const buffer=n=>n===17?-150:n===18?-179:n<=2?28:n<=4?-55:49;
export const side=n=>n===17?1:n===18?-1:n%2?-1:1;
export const ease=x=>x*x*(3-2*x);
export const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
export const fleet=[
 {type:'freccia',name:'Frecciarossa 1000',operator:'Trenitalia',code:'FR 9535',from:'Milano Centrale',to:'Roma Termini',track:10,cars:8,length:202,w:2.924,h:4.08,route:'east',dwell:170},
 {type:'rock',name:'Regionale Rock',operator:'Trenitalia · Toscana',code:'R 18473',from:'Empoli',to:'Pisa Centrale',track:3,cars:5,length:136.8,w:2.8,h:4.3,route:'west',dwell:125},
 {type:'italo',name:'Italo AGV 575',operator:'Italo',code:'IT 8938',from:'Roma Termini',to:'Torino Porta Nuova',track:12,cars:11,length:200,w:2.985,h:3.98,route:'east',dwell:155},
 {type:'argento',name:'Frecciargento ETR 485',operator:'Trenitalia',code:'FA 8596',from:'Roma Termini',to:'Genova Piazza Principe',track:8,cars:9,length:236.6,w:2.8,h:4,route:'central',dwell:140},
 {type:'etr500',name:'Frecciarossa ETR 500',operator:'Trenitalia',code:'FR 9521',from:'Milano Centrale',to:'Napoli Centrale',track:14,cars:13,length:327.6,w:2.86,h:4,route:'eastOuter',dwell:182},
 {type:'vivalto',name:'Regionale Vivalto · E.464',operator:'Trenitalia',code:'R 18658',from:'Arezzo',to:'Pistoia',track:6,cars:6,length:146.05,w:2.725,h:4.30,route:'central',dwell:142},
 {type:'mdvc',name:'Regionale MDVC · E.464',operator:'Trenitalia',code:'R 18264',from:'Prato Centrale',to:'Livorno Centrale',track:5,cars:6,length:147.75,w:2.80,h:3.85,route:'west',dwell:155}
];
export function pathX(track,z){
 const straight=track>=16?253:207;
 const t=clamp((-z-straight)/(291-straight));
 return railX(track)+( (track>=17?69:track<6?-48:track<10?-17:track<14?22:47)-railX(track))*ease(t);
}
const roster={
 etr500:[['FR 9521','Napoli Centrale'],['FR 9544','Milano Centrale']],
 vivalto:[['R 18658','Pistoia'],['R 18877','Arezzo']],
 mdvc:[['R 18264','Livorno Centrale'],['R 18554','Vernio']],
 argento:[['FA 8596','Genova Piazza Principe'],['FA 8591','Roma Termini']],
 freccia:[['FR 9535','Roma Termini'],['FR 9422','Venezia S. Lucia'],['FR 9551','Napoli Centrale'],['FR 9630','Milano Centrale']],
 rock:[['R 18473','Pisa Centrale'],['R 18841','Arezzo'],['R 18226','Prato Centrale'],['R 18515','Livorno Centrale']],
 italo:[['IT 8938','Torino Porta Nuova'],['IT 9927','Napoli Centrale'],['IT 8920','Milano Centrale'],['IT 8905','Roma Termini']]
};
const approachStart=rear-12;
export const stopZ=s=>buffer(s.track)-2.4;
export const displayTime=t=>{
 const mins=Math.floor(((t+18*3600+42*60)%86400)/60);return String(Math.floor(mins/60)).padStart(2,'0')+':'+String(mins%60).padStart(2,'0');
};
export class Traffic{
 constructor(){
  this.time=0;this.events=[];this.locks=new Map();
  // Two independent arrivals are visible immediately, with the silver Pendolino
  // reversing alongside them soon after the opening shot.
  const opening=[['arrival',22],['arrival',32],['dwell',18],['dwell',124],['dwell',148],['dwell',29],['dwell',57]];
  this.trains=fleet.map((v,i)=>{
   const [state,elapsed]=opening[i],scheduled=(state==='arrival'?76+v.dwell:v.dwell)-elapsed;
   const train={...v,state,elapsed,scheduled,trip:0,reverse:false,doors:0,z:approachStart};
   if(state==='arrival')this.locks.set(v.route,train);return train
  });this.updatePositions();
 }
 note(s,state){this.events.push({time:this.time,type:s.type,state});if(this.events.length>150)this.events.shift()}
 request(s,state){const owner=this.locks.get(s.route);if(owner&&owner!==s){if(!s.held)this.note(s,'held');s.held=true;return false}this.locks.set(s.route,s);s.held=false;s.elapsed=0;s.state=state;this.note(s,state);return true}
 advance(seconds){
  while(seconds>1e-8){const dt=Math.min(.5,seconds);this.time+=dt;
   for(const s of this.trains){
    s.elapsed+=dt;
    if(s.state==='away'&&s.elapsed>=s.gap){if(this.request(s,'arrival')){s.reverse=false;s.scheduled=this.time+76+s.dwell}}
    else if(s.state==='arrival'&&s.elapsed>=76){this.locks.delete(s.route);s.state='dwell';s.elapsed=0;this.note(s,'dwell')}
    else if(s.state==='dwell'&&s.elapsed>=s.dwell){this.request(s,'departure')}
    else if(s.state==='departure'&&s.elapsed>=76){this.locks.delete(s.route);s.state='away';s.elapsed=0;s.trip++;s.gap=(s.type==='rock'?80:66)+(s.trip%3)*16;
     [s.code,s.to]=roster[s.type][s.trip%roster[s.type].length];s.scheduled=this.time+s.gap+76+s.dwell;this.note(s,'away')}
   }this.updatePositions();seconds-=dt;
  }
 }
 updatePositions(){for(const s of this.trains){
  const t=clamp(s.elapsed/76),stop=stopZ(s);
  s.z=s.state==='arrival'?approachStart+(stop-approachStart)*(1-(1-t)**2):s.state==='departure'?stop-(stop-approachStart)*t*t:s.state==='away'?approachStart:stop;
  s.doors=s.state==='dwell'?Math.min(clamp((s.elapsed-2)/2),clamp((s.dwell-8-s.elapsed)/2)):0;
  if(s.state==='dwell'&&s.elapsed>s.dwell*.52)s.reverse=true;
 }}
}
export function status(s){return s.held?'Holding':({away:'Scheduled',arrival:'Arriving',departure:'Departing',dwell:s.doors>.1?'Boarding':'At platform'})[s.state]}
