import assert from 'node:assert/strict';
import {Traffic,stopZ,rear} from '../src/traffic.js';
const sim=new Traffic(),events={};let overlapping=0,held=0;
for(let i=0;i<21600;i++){
 sim.advance(.5);
 const moving=sim.trains.filter(s=>['arrival','departure'].includes(s.state));if(moving.length>1)overlapping++;
 for(const t of moving){assert.equal(sim.locks.get(t.route),t);assert.equal(t.doors,0)}
 assert.equal(new Set(moving.map(s=>s.route)).size,moving.length);
 for(const t of sim.trains){assert.ok(t.z<=stopZ(t)+1e-8);if(t.doors>0)assert.equal(t.z,stopZ(t));if(t.held)held++;if(t.state==='departure')assert.ok(t.reverse);if(t.state==='away')assert.ok(t.z<rear);events[t.type]=t.trip}
}
assert.ok(overlapping&&held);assert.ok(Object.values(events).every(n=>n>10));console.log('Three simulated hours passed.',{overlappingSeconds:overlapping/2,heldTrainSeconds:held/2,returnTrips:events});
