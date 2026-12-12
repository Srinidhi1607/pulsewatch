import assert from 'node:assert/strict';
const base='http://127.0.0.1:8787';
const events=Array.from({length:20},(_,i)=>({id:`test-${Date.now()}-${i}`,service:'verification-api',method:'GET',path:'/check',status:i<2?503:200,latency:i<2?1200:100}));
const post=(data)=>fetch(base+'/api/events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
assert.equal((await post([{status:999}])).status,400);
let response=await post(events);assert.equal(response.status,201);assert.equal((await response.json()).accepted,20);
response=await post(events);assert.equal((await response.json()).accepted,0);
let data=await (await fetch(base+'/api/events')).json();assert.equal(data.events.length,20);assert.equal(data.incidents.length,2);
const incident=data.incidents[0];
for(const status of ['acknowledged','resolved']){const r=await fetch(base+'/api/incidents',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:incident.id,status})});assert.equal(r.status,200);data=await(await fetch(base+'/api/events')).json();assert.equal(data.incidents.find(i=>i.id===incident.id).status,status)}
const forbidden=await fetch(base+'/api/events',{method:'POST',headers:{Origin:'https://untrusted.example','Content-Type':'application/json'},body:JSON.stringify(events)});assert.equal(forbidden.status,403);
console.log('Production Worker API: validation, ingest, deduplication, detection, acknowledge, resolve and origin rejection PASS');
