import {it} from 'node:test';import assert from 'node:assert/strict';import {reservedImageFlow} from './image-credit-flow';
it('insufficient reserve or pending generation refuses provider spend',async()=>{let calls=0;const result=await reservedImageFlow({reserve:async()=>'insufficient',generate:async()=>{calls++;return 1},settle:async x=>x});assert.equal(result.ok,false);assert.equal(calls,0)});
it('reserves before generation and settles actual response before release',async()=>{const calls:string[]=[];const result=await reservedImageFlow({reserve:async()=>{calls.push('reserve');return null},generate:async()=>{calls.push('generate');return {tokens:1165}},settle:async x=>{calls.push('settle');return x.tokens*9.57/1e6}});assert.deepEqual(calls,['reserve','generate','settle']);assert.equal(result.ok,true);if(result.ok)assert.equal(result.result,0.01114905)});
it('unknown generation outcome is not retried or settled as free',async()=>{let generated=0,settled=0;await assert.rejects(()=>reservedImageFlow({reserve:async()=>null,generate:async()=>{generated++;throw Error('unknown')},settle:async()=>{settled++;return 0}}));assert.equal(generated,1);assert.equal(settled,0)});
it('separate funded requests can generate while another outcome remains unknown',async()=>{
 let starts=0;
 const first=reservedImageFlow({reserve:async()=>null,generate:async()=>{starts++;throw Error('unknown')},settle:async()=>0});
 const second=reservedImageFlow({reserve:async()=>null,generate:async()=>{starts++;return 7},settle:async value=>value});
 const outcomes=await Promise.allSettled([first,second]);
 assert.equal(starts,2);assert.equal(outcomes[0]?.status,'rejected');
 assert.deepEqual(outcomes[1],{status:'fulfilled',value:{ok:true,result:7}});
});
