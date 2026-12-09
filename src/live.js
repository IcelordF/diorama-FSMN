// Service days in GTFS begin twelve hours before local noon, including on DST changes.
const zone='Europe/Rome';
const calendarDate=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'});
const hour=new Intl.DateTimeFormat('it-IT',{timeZone:zone,hour:'2-digit',hourCycle:'h23'});
const clock=new Intl.DateTimeFormat('it-IT',{timeZone:zone,hour:'2-digit',minute:'2-digit'});
export const localClock=epoch=>clock.format(epoch*1000);
const operators=['trenitalia','italo'];
const headers={'X-BusOne-Use':'personal','X-BusOne-Client':'Station Atlas; https://icelordf.github.io/diorama-FSMN/; https://github.com/IcelordF/diorama-FSMN/issues'};
const maxAge=300;
const fresh=(stamp,now)=>Number(stamp)>0&&now-stamp<=maxAge&&stamp<=now+90;
function serviceDays(now){
 const noon=Date.parse(calendarDate.format(now*1000)+'T12:00:00Z');
 return [-1,0,1].map(offset=>{
  const d=new Date(noon+offset*86400000);
  return {date:calendarDate.format(d).replaceAll('-',''),weekday:(d.getUTCDay()+6)%7,base:d.getTime()/1000-Number(hour.format(d))*3600};
 });
}
const runs=([start,end,week,except],d)=>except[d.date]!==undefined?except[d.date]===1:(d.date>=start&&d.date<=end&&week[d.weekday]==='1');
const rel=o=>o?.scheduleRelationship??o?.schedule_relationship;
const baseId=s=>s?.split(':')[0];
const families={NTV:'italo',FR:'freccia',FA:'argento',REG:'rock',RV:'rock'};
export function compileBoard(index,feeds,now){
 const calls=[],days=serviceDays(now),conditions=[];
 for(const op of operators){
  const idx=index[op],feed=feeds[op],stamp=Number(feed?.header?.timestamp)||0;
  conditions.push({op,stamp,ok:fresh(stamp,now)});
  const updates=new Map(),numberUpdates=new Map(),used=new Set();
  if(fresh(stamp,now))for(const e of feed.entity??[]){
   const u=e.tripUpdate??e.trip_update;
   if(!u||u.timestamp&&!fresh(Number(u.timestamp),now))continue;
   const trip=u.trip,id=trip.tripId??trip.trip_id,date=trip.startDate??trip.start_date;
   if(!id||!date)continue;
   const all=u.stopTimeUpdate??u.stop_time_update??[];
   const stop=all.find(s=>Object.hasOwn(idx.platforms,s.stopId??s.stop_id));
   if(!stop&&rel(trip)!=='CANCELED')continue;
   const val={u,stop,date,id,all};
   updates.set(id+'@'+date,val);
   const number=u.vehicle?.label?.match(/^Italo (\d+)$/)?.[1];
   if(number&&stop)numberUpdates.set(number+'@'+date,val);
  }
  function add(row,d,upd,extra=false){
   const [id,,number,cat,from,to,at,dt,scheduledTrack]=row,stop=upd?.stop;
   const cancelled=rel(upd?.u.trip)==='CANCELED'||rel(stop)==='SKIPPED';
   const platformId=stop?.stopTimeProperties?.assignedStopId??stop?.stop_time_properties?.assigned_stop_id??stop?.stopId??stop?.stop_id;
   const rtTrack=idx.platforms[platformId]||'';
   const call={id:op+'/'+id+'/'+d.date,op,number,cat,from,to,type:families[cat],cancelled,track:rtTrack||scheduledTrack||'',rtTrack};
   for(const [kind,t] of [['arrival',at],['departure',dt]]){
    if(t==null)continue;
    const event=rel(stop)==='NO_DATA'?null:stop?.[kind],plan=extra?null:d.base+t;
    const estimate=Number(event?.time)||((event?.delay!=null&&plan!==null)?plan+Number(event.delay):null);
    const delay=event?.delay!=null?Number(event.delay):estimate&&plan!==null?estimate-plan:null;
    call[kind]={plan,estimate,delay,when:estimate??plan};
   }
   if(['arrival','departure'].some(k=>call[k]&&call[k].when>=now-7200&&call[k].when<=now+86400))calls.push(call);
  }
  for(const row of idx.calls)for(const d of days){
   if(row[3]==='BUS'||!runs(idx.calendars[row[1]],d))continue;
   let upd=updates.get(row[0]+'@'+d.date);
   // Some live Italo variants have a new trip ID. Match number, day and station time.
   if(!upd&&op==='italo'){
    const candidate=numberUpdates.get(row[2]+'@'+d.date);
    const t=candidate?.stop?.arrival??candidate?.stop?.departure;
    if(t?.delay!=null&&Math.abs(Number(t.time)-Number(t.delay)-d.base-(row[6]??row[7]))<=90)upd=candidate;
   }
   if(upd)used.add(upd);
   add(row,d,upd);
  }
  for(const u of updates.values()){
   if(used.has(u)||!u.stop)continue;
   const d=days.find(d=>d.date===u.date);if(!d)continue;
   const sid=s=>s.stopId??s.stop_id;
   const trip=u.u.trip,cat=idx.routes[trip.routeId??trip.route_id]??(op==='italo'?'NTV':'Treno');
   if(cat==='BUS')continue;
   const number=u.u.vehicle?.label?.replace(/^Italo /,'')??u.id.match(/_1-(\d+)-/)?.[1]??'';
   // An incremental list can omit the origin. Do not infer termini from remaining updates.
   const seq=u.stop.stopSequence??u.stop.stop_sequence;
   const fullTrip=idx.calls.find(r=>r[0]===u.id);
   const origin=fullTrip?.[4]??((u.all[0].stopSequence??u.all[0].stop_sequence)===1?idx.names[baseId(sid(u.all[0]))]:null);
   const dest=fullTrip?.[5]??null;
   const at=u.stop.arrival?.time&&seq!==1?0:null;
   const dt=u.stop.departure?.time&&(fullTrip?fullTrip[7]!=null:u.stop!==u.all.at(-1))?0:null;
   add([u.id,'',number,cat,origin||'Origine da comunicare',dest||'Destinazione da comunicare',at,dt,''],d,u,true);
  }
 }
 // The static provider can publish several operational variants for one public
 // service. Keep the most informative observation for that station call.
 const unique=new Map();
 for(const c of calls){
  const key=JSON.stringify([c.op,c.number||c.id,c.cat,c.from,c.to,c.arrival?.plan??c.arrival?.when,c.departure?.plan??c.departure?.when]);
  const rank=(c.cancelled?8:0)+(c.rtTrack?4:0)+(c.arrival?.estimate?1:0)+(c.departure?.estimate?1:0);
  if(!unique.has(key)||unique.get(key).rank<rank)unique.set(key,{rank,call:c});
 }
 return {calls:[...unique.values()].map(item=>item.call),conditions};
}
export function displayed(calls,kind,now){
 return calls.filter(c=>c[kind]&&c[kind].when>=now-300&&c[kind].when<=now+6*3600).sort((a,b)=>a[kind].when-b[kind].when);
}
export function eventStatus(c,e){
 if(c.cancelled)return 'Soppressa';
 if(e.delay===null)return e.estimate?'Orario previsto':'Da orario';
 const m=Math.round(Math.abs(e.delay)/60);
 return m===0?'In orario':e.delay>0?'Ritardo +'+m+' min':'Anticipo '+m+' min';
}
export class LiveBoard{
 constructor(){this.feeds={};this.online={};this.session=0;this.next=0;this.revision=0}
 stop(){this.session++;this.abort?.abort();this.busy=false;this.next=0}
 async poll(){
  if(this.busy||Date.now()<this.next)return;
  this.busy=true;const session=this.session,controller=new AbortController();this.abort=controller;
  const timeout=setTimeout(()=>controller.abort(),22000);
  try{
   const get=async(url,init)=>{const r=await fetch(url,{...init,signal:controller.signal});if(!r.ok)throw Error('HTTP '+r.status);return r.json()};
   const bundled=new URL('../public/data/smn.json',import.meta.url);
   const getIndex=()=>get('https://raw.githubusercontent.com/IcelordF/diorama-FSMN/station-data/smn.json',{cache:'no-cache'}).catch(()=>get(bundled));
   const results=await Promise.allSettled([(this.index&&Date.now()<this.indexExpiry)?this.index:getIndex(),...operators.map(op=>get('https://proxy.busone.app/'+op+'/gtfs-rt/trip-updates.json',{headers,cache:'no-store'}))]);
   if(session!==this.session)return;
   if(results[0].status==='fulfilled'&&this.index!==results[0].value){this.index=results[0].value;this.indexExpiry=Date.now()+3600000}
   operators.forEach((op,i)=>{const r=results[i+1];this.online[op]=r.status==='fulfilled';if(this.online[op])this.feeds[op]=r.value});
   this.revision++;
  }finally{clearTimeout(timeout);if(session===this.session){this.busy=false;this.next=Date.now()+60000}}
 }
}

// Diagrammatic motion during the reported stop window. Track, times and delays
// come from the feed, approach durations and train models belong to the exhibit.
export function liveActors(calls,now,fleet,stopZ,rear){
 const selected=new Map();
 for(const c of calls){
  if(!c.rtTrack||c.cancelled||!c.type)continue;
  const n=c.rtTrack==='1A'?0:Number(c.rtTrack);
  if(!Number.isInteger(n)||n<0||n>18)continue;
  const arr=c.arrival?.estimate,dep=c.departure?.estimate;
  if(!arr&&!dep)continue;
  const start=arr??dep-100,end=dep??arr+95;
  if(end<start||end-start>7200||now<start-65||now>end+65)continue;
  const def=fleet.find(f=>f.type===c.type);
  const state=now<start?'arrival':now>end?'departure':'dwell';
  const elapsed=state==='arrival'?now-start+65:state==='departure'?now-end:now-start,dwell=end-start;
  const actor={...def,id:c.id,track:n,state,elapsed,dwell,code:c.cat+' '+c.number,to:c.to,reverse:now>(start+end)/2};
  const stop=stopZ(actor),outside=rear-12,t=Math.min(1,Math.max(0,elapsed/65));
  actor.z=state==='arrival'?stop+(outside-stop)*(1-t)**2:state==='departure'?stop+(outside-stop)*t*t:stop;
  actor.doors=state==='dwell'?Math.max(0,Math.min(1,(elapsed-2)/2,(dwell-8-elapsed)/2)):0;
  const priority=state==='dwell'?0:Math.min(Math.abs(now-start),Math.abs(now-end))+1;
  if(!selected.has(n)||priority<selected.get(n).priority)selected.set(n,{actor,priority});
 }
 return [...selected.values()].map(item=>item.actor);
}
