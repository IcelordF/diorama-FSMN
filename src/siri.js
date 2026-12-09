import sax from '../public/vendor/sax.js';

const stationRef=/^06421(?::|$)/;
const tagKinds={Arrival:'arrival',Departure:'departure'};

// Retain just the SMN calls. The nationwide delivery is parsed in a worker.
export function readPlatforms(xml){
 const parser=sax.parser(true,{trim:true}),byCall=new Map(),routes=new Map(),stack=[];
 let stamp=0,journey=null,call=null,assignment=null,value='';
 parser.onopentag=node=>{
  const tag=node.name.split(':').pop();stack.push(tag);value='';
  if(tag==='EstimatedVehicleJourney')journey={stops:[],complete:false};
  if(journey&&(tag==='EstimatedCall'||tag==='RecordedCall'))call={arrival:{},departure:{}};
  if(call&&tag==='ArrivalStopAssignment')assignment=call.arrival;
  if(call&&tag==='DepartureStopAssignment')assignment=call.departure;
 };
 parser.ontext=parser.oncdata=text=>{value+=text};
 parser.onclosetag=()=>{
  const tag=stack.pop(),v=value.trim(),parent=stack.at(-1);
  if(tag==='ResponseTimestamp'&&parent==='EstimatedTimetableDelivery')stamp=Date.parse(v)/1000;
  if(tag==='Status'&&parent==='EstimatedTimetableDelivery'&&v==='false')throw Error('SIRI delivery unavailable');
  if(journey){
   if(tag==='DatedVehicleJourneyRef')journey.id=v;
   if(tag==='IsCompleteStopSequence')journey.complete=v==='true';
   if(tag==='DataFrameRef')journey.day=v.replaceAll('-','');
   if(tag==='RecordedAtTime'&&parent==='EstimatedVehicleJourney')journey.stamp=Date.parse(v)/1000;
   if(call){
    if(tag==='StopPointRef')call.stop=v;
    if(tag==='StopPointName')call.name=v;
    if(tag==='Cancellation')call.cancelled=v==='true';
    if(tag==='Order')call.order=v;
    if(assignment&&['ActualQuayRef','ExpectedQuayRef','AimedQuayRef'].includes(tag))assignment[tag]=v;
    if(tag.endsWith('StopAssignment'))assignment=null;
    for(const [label,kind] of Object.entries(tagKinds)){
     if(tag===label+'PlatformName')call[kind].name=v;
     if(tag==='Aimed'+label+'Time')call[kind].plan=Date.parse(v)/1000;
     if(tag==='Actual'+label+'Time')call[kind].actual=Date.parse(v)/1000;
     if(tag==='Expected'+label+'Time')call[kind].expected=Date.parse(v)/1000;
    }
    if(tag==='EstimatedCall'||tag==='RecordedCall'){
     journey.stops.push(call);
     if(stationRef.test(call.stop)&&journey.id&&journey.day&&call.order){
      call.stamp=journey.stamp;byCall.set([journey.id,journey.day,call.order].join('/'),call);
     }
     call=null;
    }
   }
   if(tag==='EstimatedVehicleJourney'){
    if(journey.stops.some(c=>stationRef.test(c.stop)))routes.set(journey.id+'/'+journey.day,journey);
    journey=null;
   }
  }
  value='';
 };
 parser.write(xml).close();
 if(!stamp)throw Error('SIRI delivery has no timestamp');
 return {stamp,byCall,routes};
}
