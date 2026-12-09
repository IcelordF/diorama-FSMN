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
const platformName=name=>String(name??'').trim().replace(/\s+/g,'').toUpperCase();
function eventPlatform(info,platforms,gtfs,scheduled){
 for(const [field,state] of [['ActualQuayRef','actual'],['ExpectedQuayRef','expected']]){
  const track=platforms[info?.[field]];if(track)return {track,state};
 }
 if(gtfs)return {track:gtfs,state:'assigned'};
 const planned=platforms[info?.AimedQuayRef];if(planned)return {track:planned,state:'planned'};
 const named=platformName(info?.name);
 if(/^([1-9]\d?|1A)$/.test(named))return {track:named,state:'published'};
 return {track:scheduled,state:scheduled?'planned':''};
}
const trackIsLive=p=>p&&['actual','expected','assigned'].includes(p.state);
export function formatPlatform(event){
 const p=event?.platform;if(!p?.track)return '—';
 return p.track+({planned:' prog.',expected:' prev.',actual:' eff.'}[p.state]??'');
}
function fetchPlatforms(headers,signal){
 return new Promise((resolve,reject)=>{
  const worker=new Worker(new URL('./siri-worker.js',import.meta.url),{type:'module'});
  function finish(callback,value){worker.terminate();signal.removeEventListener('abort',cancel);callback(value)}
  const cancel=()=>finish(reject,Error('SIRI cancelled'));
  signal.addEventListener('abort',cancel,{once:true});
  worker.onerror=event=>finish(reject,Error(event.message));
  worker.onmessage=({data})=>data.error?finish(reject,Error(data.error)):finish(resolve,data.data);
  if(signal.aborted)cancel();else worker.postMessage(headers);
 });
}
// A stopped vehicle identifies its call by trip, service day and stop sequence.
export function stoppedVehicles(feed,previous,now){
 const header=Number(feed?.header?.timestamp),result=new Map();
 if(!fresh(header,now))return result;
 for(const entity of feed.entity??[]){
  const v=entity.vehicle,trip=v?.trip;
  if(!trip||(v.currentStatus??v.current_status)!=='STOPPED_AT')continue;
  const stamp=Number(v.timestamp??header);
  if(!fresh(stamp,now))continue;
  const id=trip.tripId??trip.trip_id,date=trip.startDate??trip.start_date,seq=v.currentStopSequence??v.current_stop_sequence;
  if(!id||!date||seq==null)continue;
  const key=[id,date,seq].join('/'),prior=previous?.get(key);
  const since=prior&&fresh(prior.stamp,now)?Math.min(prior.since,stamp):stamp;
  result.set(key,{stamp,since,stop:v.stopId??v.stop_id});
 }
 return result;
}
function vehicleProgress(feed){
 const progress=new Map(),header=Number(feed?.header?.timestamp);
 for(const {vehicle} of feed?.entity??[]){
  const trip=vehicle?.trip,id=trip?.tripId??trip?.trip_id,day=trip?.startDate??trip?.start_date;
  const sequence=Number(vehicle?.currentStopSequence??vehicle?.current_stop_sequence);
  if(id&&day&&Number.isInteger(sequence))progress.set(id+'/'+day,{sequence,stamp:Number(vehicle.timestamp??header)});
 }
 return progress;
}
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
   const progress=feeds.progress?.[op]?.get(id+'/'+d.date);
   const passed=progress&&progress.sequence>row[9]&&fresh(progress.stamp,now)?progress.stamp:null;
   const cancelled=rel(upd?.u.trip)==='CANCELED'||rel(stop)==='SKIPPED';
   const platformId=stop?.stopTimeProperties?.assignedStopId??stop?.stop_time_properties?.assigned_stop_id??stop?.stopId??stop?.stop_id;
   const callKey=[id,d.date,row[9]].join('/');
   const position=feeds.positions?.[op]?.get(callKey);
   const stopped=position&&fresh(position.stamp,now)&&(!position.stop||Object.hasOwn(idx.platforms,position.stop))?position:null;
   const assigned=idx.platforms[platformId]||idx.platforms[stopped?.stop]||'';
   const siri=op==='trenitalia'&&fresh(feeds.platforms?.stamp,now)?feeds.platforms.byCall.get(callKey):null;
   const observed=siri&&fresh(siri.stamp??feeds.platforms.stamp,now)?siri:null;
   const call={id:op+'/'+id+'/'+d.date,op,number,cat,from,to,type:families[cat],cancelled,stopped,passed};
   for(const [kind,t] of [['arrival',at],['departure',dt]]){
    if(t==null)continue;
    const event=rel(stop)==='NO_DATA'?null:stop?.[kind],plan=extra?null:d.base+t;
    const info=observed?.[kind],platform=eventPlatform(info,idx.platforms,assigned,scheduledTrack);
    const gtfsEstimate=Number(event?.time)||((event?.delay!=null&&plan!==null)?plan+Number(event.delay):null);
    const estimate=info?.actual??gtfsEstimate??info?.expected??null;
    const delay=estimate&&plan!==null?estimate-plan:event?.delay!=null?Number(event.delay):null;
    call[kind]={plan,estimate,delay,when:estimate??plan,actual:info?.actual??null,platform};
   }
   const route=observed?feeds.platforms.routes?.get(id+'/'+d.date):null;
   call.itinerary={idx,id,d,updates:upd?.all??[],route};
   const operational=[call.arrival?.platform,call.departure?.platform].filter(trackIsLive);
   const tracks=new Set(operational.map(p=>p.track));
   // Keep a confirmed arrival on its recorded platform during the dwell, even
   // when the predicted departure platform still differs.
   call.rtTrack=tracks.size===1?operational[0].track:'';
   if(tracks.size>1){
    const arrived=call.arrival?.platform,leaves=call.departure?.platform;
    if(stopped?.stop&&idx.platforms[stopped.stop])call.rtTrack=idx.platforms[stopped.stop];
    else if(leaves?.state==='actual')call.rtTrack=leaves.track;
    else if(arrived?.state==='actual'&&now<call.departure.when)call.rtTrack=arrived.track;
    else if(now<call.arrival.when)call.rtTrack=arrived.track;
   }
   if(!tracks.size&&stopped){
    const named=new Set([call.arrival?.platform,call.departure?.platform].filter(p=>p?.state==='published').map(p=>p.track));
    if(named.size===1)call.rtTrack=[...named][0];
   }
   call.track=call.departure?.platform.track||call.arrival?.platform.track||'';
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
   add([u.id,'',number,cat,origin||'Origine da comunicare',dest||'Destinazione da comunicare',at,dt,'',seq],d,u,true);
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
   const getIndex=async()=>{
    try{
     const index=await get('https://raw.githubusercontent.com/IcelordF/diorama-FSMN/station-data/smn.json',{cache:'no-cache'});
     if(operators.every(op=>index[op]?.itineraries))return index;
    }catch{ /* The local distribution includes the complete station index. */ }
    return get(bundled);
   };
   const results=await Promise.allSettled([(this.index&&Date.now()<this.indexExpiry)?this.index:getIndex(),...operators.map(op=>get('https://proxy.busone.app/'+op+'/gtfs-rt/trip-updates.json',{headers,cache:'no-store'})),fetchPlatforms(headers,controller.signal),...operators.map(op=>get('https://proxy.busone.app/'+op+'/gtfs-rt/vehicle-positions.json',{headers,cache:'no-store'}))]);
   if(session!==this.session)return;
   if(results[0].status==='fulfilled'&&this.index!==results[0].value){this.index=results[0].value;this.indexExpiry=Date.now()+3600000}
   operators.forEach((op,i)=>{const r=results[i+1];this.online[op]=r.status==='fulfilled';if(this.online[op])this.feeds[op]=r.value});
   const platforms=results[1+operators.length];this.online.platforms=platforms.status==='fulfilled';
   if(this.online.platforms)this.feeds.platforms=platforms.value;
   this.feeds.positions??={};
   operators.forEach((op,i)=>{
    const update=results[2+operators.length+i];
    if(update.status==='fulfilled'){
     this.feeds.positions[op]=stoppedVehicles(update.value,this.feeds.positions[op],Date.now()/1000);
     this.feeds.progress??={};this.feeds.progress[op]=vehicleProgress(update.value);
    }
   });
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
  const arr=c.arrival?.estimate,dep=c.departure?.actual??(c.departure&&c.passed)??c.departure?.estimate;
  const stopped=c.stopped&&fresh(c.stopped.stamp,now)&&!c.departure?.actual&&!c.passed;
  if(!arr&&!dep&&!stopped)continue;
  const start=stopped?Math.min(arr??Infinity,c.stopped.since):arr??dep-100;
  const plannedExit=c.departure?.plan;
  const end=stopped?Math.max(now+10,dep??plannedExit??start+95):dep??arr+95;
  if(end<start||end-start>7200||now<start-65||now>end+(c.departure?65:0))continue;
  const def=fleet.find(f=>f.type===c.type);
  const state=now<start?'arrival':now>end&&c.departure?'departure':'dwell';
  const elapsed=state==='arrival'?now-start+65:state==='departure'?now-end:now-start,dwell=end-start;
  const actor={...def,id:c.id,track:n,state,elapsed,dwell,code:c.cat+' '+c.number,to:c.to,reverse:now>(start+end)/2};
  const stop=stopZ(actor),outside=rear-12,t=Math.min(1,Math.max(0,elapsed/65));
  actor.z=state==='arrival'?stop+(outside-stop)*(1-t)**2:state==='departure'?stop+(outside-stop)*t*t:stop;
  actor.doors=state==='dwell'?Math.max(0,Math.min(1,(elapsed-2)/2,(dwell-8-elapsed)/2)):0;
  const priority=stopped?-10000+Math.min(9900,Math.abs((dep??plannedExit??start)-now)):state==='dwell'?0:Math.min(Math.abs(now-start),Math.abs(now-end))+1;
  if(!selected.has(n)||priority<selected.get(n).priority)selected.set(n,{actor,priority});
 }
 return [...selected.values()].map(item=>item.actor);
}

// A late update starts the exit from the last rendered position. Once the exit
// begins, subsequent timetable revisions cannot respawn the same service.
export function trackLiveDepartures(callsById,next,previous,departures,now,rear){
 for(const [id,exit] of departures){
  if(!callsById.has(id)&&now>exit.start+180)departures.delete(id);
 }
 const nextById=new Map(next.map(actor=>[actor.id,actor]));
 for(const prior of previous){
  if(prior.state!=='dwell'||departures.has(prior.id))continue;
  const call=callsById.get(prior.id),candidate=nextById.get(prior.id),departure=call?.departure;
  if(!departure||call.cancelled)continue;
  const reported=departure.actual??call.passed;
  const expected=departure.estimate;
  if(candidate?.state==='departure'||reported&&now>=reported||
      !call.stopped&&expected&&now>=expected&&now-expected<=300){
   departures.set(prior.id,{actor:prior,start:now});
  }
 }
 const result=next.filter(actor=>!departures.has(actor.id));
 for(const [id,exit] of departures){
  if(callsById.get(id)?.cancelled)continue;
  const elapsed=now-exit.start;
  if(elapsed>=66)continue;
  const t=Math.max(0,(elapsed-2)/64);
  const z=exit.actor.z+(rear-12-exit.actor.z)*t*t;
  result.push({...exit.actor,state:'departure',elapsed,z,reverse:true,doors:exit.actor.doors*Math.max(0,1-elapsed/2)});
 }
 return result;
}
