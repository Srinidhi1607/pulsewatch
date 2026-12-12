import assert from 'node:assert/strict';
import {test} from 'node:test';
import {summarize,percentile} from '../lib/metrics.ts';
const now=10000000;
const event=(id,latency,status=200,created=now)=>({id,service:'test-api',path:'/v1/test',method:'GET',latency,status,created});
test('empty data does not produce NaN or fabricated traffic',()=>{const m=summarize([],60,now);assert.equal(m.total,0);assert.equal(m.errorRate,0);assert.equal(m.p95,0);assert.equal(m.buckets.reduce((s,b)=>s+b.count,0),0)});
test('nearest-rank P95 and 5xx error rate',()=>{const m=summarize(Array.from({length:20},(_,i)=>event(String(i),i+1,i===0?503:200)),60,now);assert.equal(m.p95,19);assert.equal(m.errorRate,5);assert.equal(m.services[0].count,20)});
test('window excludes stale and future events',()=>{const m=summarize([event('a',100),event('b',900,500,now-3600001),event('c',500,500,now+1)],60,now);assert.equal(m.total,1);assert.equal(m.errorRate,0);assert.equal(m.buckets.reduce((s,b)=>s+b.count,0),1)});
test('sorting percentile does not mutate input',()=>{const input=[9,1,5];assert.equal(percentile(input),9);assert.deepEqual(input,[9,1,5])});
