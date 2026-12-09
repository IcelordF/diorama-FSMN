import {localClock,formatPlatform} from './live.js';

const base=id=>id?.split(':')[0];
export function trainStops(call){
 const {idx,id,d,updates,route}=call.itinerary,entries=new Map();
 function stop(order,sid){
  const n=Number(order);if(!Number.isInteger(n)||!sid)return null;
  let row=entries.get(n);
  if(!row||base(row.sid)!==base(sid)){
   row={order:n,sid,name:idx.names[sid]||idx.names[base(sid)]||sid,arrival:{},departure:{},smn:Object.hasOwn(idx.platforms,sid)};
   entries.set(n,row);
  }
  return row;
 }
 const scheduled=idx.itineraries?.[id]??[];
 if(!route?.complete)for(const [n,sid,arr,dep] of scheduled){
  const row=stop(n,sid);if(!row)continue;
  if(arr!=null)row.arrival.plan=d.base+arr;
  if(dep!=null)row.departure.plan=d.base+dep;
 }
 for(const s of route?.stops??[]){
  const row=stop(s.order,s.stop);if(!row)continue;
  row.name=s.name||row.name;row.skipped=s.cancelled;
  for(const k of ['arrival','departure'])Object.assign(row[k],s[k]);
 }
 for(const s of updates){
  const n=Number(s.stopSequence??s.stop_sequence),sid=s.stopId??s.stop_id;
  if(route?.complete&&(!entries.has(n)||sid&&base(sid)!==base(entries.get(n).sid)))continue;
  const row=stop(n,sid??entries.get(n)?.sid);if(!row)continue;
  if((s.scheduleRelationship??s.schedule_relationship)==='SKIPPED')row.skipped=true;
  for(const k of ['arrival','departure']){
   const ev=s[k],v=row[k];if(!ev)continue;
   if(ev.time)v.expected=Number(ev.time);
   else if(ev.delay!=null&&v.plan!=null)v.expected=v.plan+Number(ev.delay);
   if(v.plan==null&&ev.time&&ev.delay!=null)v.plan=Number(ev.time)-Number(ev.delay);
  }
 }
 return {rows:[...entries.values()].sort((a,b)=>a.order-b.order),complete:!!(route?.complete||scheduled.length)};
}
const shortDate=new Intl.DateTimeFormat('it-IT',{timeZone:'Europe/Rome',day:'2-digit',month:'2-digit'});
function timeLabel(ev,day){
 const time=ev.actual??ev.expected??ev.plan;if(time==null)return '';
 const date=shortDate.format(time*1000),clock=localClock(time)+(date===day?'':' '+date);
 if(ev.actual!=null)return clock+' eff.';
 if(ev.expected!=null)return clock+' prev.';
 return clock;
}
function el(tag,content,cls){
 const node=document.createElement(tag);if(content!=null)node.textContent=content;if(cls)node.className=cls;return node;
}
export function renderTrainCard(root,call,actor){
 const focus=root.contains(document.activeElement)?document.activeElement?.dataset.action:null;
 const back=el('button','← Tabellone','cardBack');back.dataset.action='board';
 const title=el('h2',call?call.cat+' '+call.number:actor.code);
 const route=el('p',call?call.from+' → '+call.to:actor.name+' · '+actor.to,'cardRoute');
 const parts=[back,title,route];
 if(actor){const follow=el('button','Segui in 3D','cardFollow');follow.dataset.action='follow';parts.push(follow)}
 if(call){
  const {rows,complete}=trainStops(call),list=el('ol',null,'stopList');
  const serviceDay=call.itinerary.d.date,day=serviceDay.slice(6)+'/'+serviceDay.slice(4,6);
  parts.push(el('p',(complete?'Fermate':'Fermate disponibili')+' · '+rows.length+' · '+day,'micro'));
  for(const [i,s] of rows.entries()){
   const li=el('li',null,s.smn?'smn':'');li.append(el('b',s.name));
   const times=[];
   for(const [k,prefix] of [['arrival','Arr.'],['departure','Part.']]){
    if(complete&&((!i&&k==='arrival')||(i===rows.length-1&&k==='departure')))continue;
    const label=timeLabel(s[k],day);if(label)times.push(prefix+' '+label);
   }
   if(s.skipped)times.push('Fermata soppressa');
   if(s.smn){const a=call.arrival?.platform?.track,b=call.departure?.platform?.track;
    if(a&&b&&a!==b)times.push('Bin. arr. '+formatPlatform(call.arrival)+' / part. '+formatPlatform(call.departure));else if(a||b)times.push('Bin. '+formatPlatform(b?call.departure:call.arrival))}
   li.append(el('small',times.join(' · ')));list.append(li);
  }
  parts.push(list);
  if(!rows.length)parts.push(el('p','Il feed non ha fornito le fermate di questa corsa.'));
 }else parts.push(el('p','Servizio simulato · binario '+actor.track));
 const scroll=root.parentElement.scrollTop;root.replaceChildren(...parts);root.parentElement.scrollTop=scroll;
 if(focus)root.querySelector('[data-action="'+focus+'"]')?.focus({preventScroll:true});
}
