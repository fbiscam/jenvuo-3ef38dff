import { it } from 'node:test';
import assert from 'node:assert/strict';
import { historyPredicates } from './chat-history-filter';
it('All imposes no status restriction',()=>assert.deepEqual(historyPredicates('All'),{role:null,error:null,ready:false}));
it('Ready requires a completed assistant turn and excludes failed replies',()=>assert.deepEqual(historyPredicates('Ready'),{role:'assistant',error:null,ready:true}));
it('Needs attention selects an actual failed last reply',()=>assert.deepEqual(historyPredicates('Needs attention'),{role:null,error:'true',ready:false}));
it('In progress selects an unanswered user turn',()=>assert.deepEqual(historyPredicates('In progress'),{role:'user',error:null,ready:false}));
