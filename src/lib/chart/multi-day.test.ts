import {it} from 'node:test';
import assert from 'node:assert/strict';
import {sessionBucketMs} from './session-buckets';
const DAY=86400000;
it('2D and 3D contain contiguous whole trading-date buckets without turning into daily bars',()=>{
 for(const n of [2,3]){
 const dates=Array.from({length:12},(_,i)=>Date.parse('2026-12-01T12:00:00Z')+i*DAY);
 const groups=new Map<number,number>();
 for(const t of dates){const b=sessionBucketMs(t,n*DAY);groups.set(b,(groups.get(b)??0)+1);assert.equal(b%(n*DAY),0);}
 const counts=[...groups.values()];assert.ok(counts.some(c=>c===n));assert.ok(groups.size<dates.length);
 }
});
it('1D retains the existing New York trading-date label',()=>{assert.equal(sessionBucketMs(Date.parse('2026-12-01T23:00:00Z'),DAY),Date.parse('2026-12-02T00:00:00Z'));});
