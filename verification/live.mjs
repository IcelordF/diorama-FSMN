import assert from 'node:assert/strict';
import {compileBoard,displayed,liveActors,eventStatus} from '../src/live.js';
import {fleet,rear,stopZ} from '../src/traffic.js';
import {transferPose,aisleWalker,legPose} from '../src/pedestrians.js';
const now=Date.parse('2026-12-09T12:06:00+01:00')/1000;
const dataset={platforms:{smn:'',p16:'16',p18:'18'},calendars:{daily:['20260101','20261231','1111111',{}]},routes:{route:'FR'},names:{},calls:[
 ['A','daily','9400','FR','Roma','Milano',43200,43920,'',3],
 ['B','daily','9402','FR','Firenze','Roma',null,44000,'',1],
 ['C','daily','9412','FR','Milano','Firenze',43600,null,'',8]
]};
const idx={trenitalia:dataset,italo:{...dataset,calls:[]}};
const feed={header:{timestamp:now},entity:[
 {tripUpdate:{trip:{tripId:'A',startDate:'20261209'},stopTimeUpdate:[{stopId:'smn',stopTimeProperties:{assignedStopId:'p16'},arrival:{time:now-50,delay:310},departure:{time:now+430,delay:70}}]}},
 {tripUpdate:{trip:{tripId:'C',startDate:'20261209',scheduleRelationship:'CANCELED'}}}
]};
const board=compileBoard(idx,{trenitalia:feed},now),a=board.calls.find(c=>c.id.endsWith('A/20261209'));
assert.equal(a.rtTrack,'16');assert.equal(a.arrival.delay,310);
assert.equal(eventStatus(a,a.arrival),'Ritardo +5 min');
assert.equal(displayed(board.calls,'departure',now).some(c=>c.number==='9412'),false);
assert.equal(displayed(board.calls,'arrival',now).some(c=>c.number==='9402'),false);
assert.equal(displayed(board.calls,'arrival',now).find(c=>c.number==='9412').cancelled,true);
assert.equal(liveActors(board.calls,now,fleet,stopZ,rear)[0].track,16);
assert.equal(liveActors([{...a,rtTrack:''}],now,fleet,stopZ,rear).length,0);
const stale=compileBoard(idx,{trenitalia:{...feed,header:{timestamp:now-301}}},now);
assert.equal(stale.conditions[0].ok,false);assert.equal(liveActors(stale.calls,now,fleet,stopZ,rear).length,0);
const walker={ax:2,bx:22,az:10,bz:10,y:0,speed:1,phase:0};
for(let t=0;t<100;t+=.1){const p=aisleWalker(walker,t),q=aisleWalker(walker,t+.05);assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<=.05001);for(let foot=0;foot<2;foot++)assert.ok(legPose(p.distance,foot,p.walking).ankleY>=.094)}
for(const f of fleet)for(const alight of [true,false]){
 const p={doorOffset:-14,slot:0,alight,stagger:0,speed:1.04,lane:3.7};
 let previous,seen=false;
 for(let t=0;t<f.dwell;t+=.1){
  const doors=Math.min(1,Math.max(0,(t-2)/2),Math.max(0,(f.dwell-8-t)/2));
  const pose=transferPose(p,{...f,state:'dwell',elapsed:t,doors});
  if(previous?.visible&&pose.visible)assert.ok(Math.hypot(pose.x-previous.x,pose.z-previous.z)<.11);
  if(pose.visible&&pose.y>.71){assert.ok(doors>.94);assert.ok(Math.abs(pose.z-(stopZ(f)-14))<.01);seen=true}
  previous=pose;
 }
 assert.ok(seen);
}
console.log('Live/stale feeds, platform assignment, cancellation, termini, gait and platform-side transfers passed.');

const {readPlatforms}=await import('../src/siri.js');
const {stoppedVehicles}=await import('../src/live.js');
const {trainStops}=await import('../src/itinerary.js');
const stamp=new Date(now*1000).toISOString();
const platforms=readPlatforms(`<Siri><EstimatedTimetableDelivery><ResponseTimestamp>${stamp}</ResponseTimestamp>
<EstimatedVehicleJourney><RecordedAtTime>${stamp}</RecordedAtTime><FramedVehicleJourneyRef><DataFrameRef>20261209</DataFrameRef><DatedVehicleJourneyRef>B</DatedVehicleJourneyRef></FramedVehicleJourneyRef><IsCompleteStopSequence>true</IsCompleteStopSequence><EstimatedCalls>
<EstimatedCall><StopPointRef>06421</StopPointRef><StopPointName>Firenze SMN</StopPointName><Order>1</Order><DepartureStopAssignment><AimedQuayRef>p18</AimedQuayRef><ExpectedQuayRef>p16</ExpectedQuayRef></DepartureStopAssignment></EstimatedCall>
<EstimatedCall><StopPointRef>roma</StopPointRef><StopPointName>Roma</StopPointName><Order>2</Order></EstimatedCall>
</EstimatedCalls></EstimatedVehicleJourney></EstimatedTimetableDelivery></Siri>`);
const vp={header:{timestamp:now},entity:[{vehicle:{currentStatus:'STOPPED_AT',trip:{tripId:'B',startDate:'20261209'},currentStopSequence:1,timestamp:now}}]};
const data={platforms,positions:{trenitalia:stoppedVehicles(vp,null,now)}};
const enriched=compileBoard(idx,data,now).calls.find(c=>c.id.endsWith('B/20261209'));
assert.equal(enriched.departure.platform.state,'expected');assert.equal(enriched.rtTrack,'16');
assert.equal(liveActors([enriched],now,fleet,stopZ,rear)[0].state,'dwell');
assert.deepEqual(trainStops(enriched).rows.map(s=>s.name),['Firenze SMN','Roma']);assert.ok(trainStops(enriched).complete);
const expired=compileBoard(idx,data,now+360).calls.find(c=>c.id.endsWith('B/20261209'));
assert.equal(expired.rtTrack,'');assert.equal(expired.stopped,null);
const italoExample={itinerary:{id:'I',d:{base:0},idx:{names:{A:'Torino',SMN:'Firenze SMN',N:'Napoli'},platforms:{SMN:''},itineraries:{I:[[1,'A',0,0],[2,'SMN',60,90],[3,'N',200,200]]}},updates:[{stop_sequence:2,stop_id:'SMN',arrival:{time:70,delay:10}}]}};
assert.deepEqual(trainStops(italoExample).rows.map(s=>s.name),['Torino','Firenze SMN','Napoli']);
assert.equal(trainStops(italoExample).rows[1].arrival.expected,70);
console.log('Verified SIRI assignments, stopped vehicles and complete multi-provider itineraries.');

const {trackLiveDepartures}=await import('../src/live.js');
const stoppedActor=liveActors([enriched],now,fleet,stopZ,rear)[0];
const departedCall={...enriched,stopped:null,passed:now,departure:{...enriched.departure,actual:now-80,estimate:now-80}};
const callsById=new Map([[enriched.id,departedCall]]),departures=new Map();
const first=trackLiveDepartures(callsById,[],[stoppedActor],departures,now,rear)[0];
assert.equal(first.state,'departure');assert.equal(first.z,stoppedActor.z);
const moving=trackLiveDepartures(callsById,[],[first],departures,now+34,rear)[0];
assert.ok(moving.z<first.z&&moving.z>rear);assert.equal(moving.doors,0);assert.equal(moving.reverse,true);
assert.deepEqual(trackLiveDepartures(callsById,[stoppedActor],[moving],departures,now+67,rear),[]);
console.log('Verified a late live departure leaves progressively and does not respawn.');
