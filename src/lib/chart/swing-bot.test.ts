import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { confirmedSwings, confirmedEntries, entryAllowed, simulate, isFridayCutoff, inNewsWindow, MAX_OPEN, BREAKER_PCT, type Bar } from './swing-bot';

const H = 3600, t0 = Date.UTC(2026,10,23)/1000;
const mk = (rows: number[][]): Bar[] => rows.map((row,i) => {
 const [open,high,low,close] = row;
 if(open===undefined||high===undefined||low===undefined||close===undefined)throw Error('incomplete fixture');
 return {time:t0+i*H,open,high,low,close};
});
const setup = mk([...Array.from({length:20},()=>[9,10,8,9]),[10,14,8,9], [9,10,6,7], [7,8,5,6], [6,7,4,5], [5,6,3,4], [4,5,2,3]]);
const spec = (symbol:string) => ({symbol,pip:1,usdPerUnit:1,weekendGuard:true});

describe('Jenvu EA approved rules',()=> {
 it('accepts PA only, sweep only, or both; neither is rejected',()=> {
   assert.equal(entryAllowed(true,false),true);assert.equal(entryAllowed(false,true),true);
   assert.equal(entryAllowed(true,true),true);assert.equal(entryAllowed(false,false),false);
 });
 it('does not impose a portfolio two-trade cap',()=> {assert.equal(MAX_OPEN,Infinity);
   const r=simulate(['A','B','C'].map(symbol=>({spec:spec(symbol),bars:setup})),[],2500);
   assert.equal(new Set(r.trades.map(t=>t.symbol)).size,3);
 });
 it('emits Candle-1 evidence only after that candle closes and keeps the wick SL',()=> {
   const raw=confirmedSwings(setup,'X').find(s=>s.dir===-1);
   const entries=confirmedEntries(setup,'X').filter(s=>s.dir===-1);
   assert.ok(raw);assert.equal(entries.length,1);const s=entries[0];assert.ok(s);
   assert.equal(s.at,t0+22*H);assert.equal(s.at,raw.at);assert.equal(s.sl,14);
   assert.equal(confirmedEntries(setup.slice(0,21),'X').filter(s=>s.dir===-1).length,0);
   assert.equal(confirmedEntries(setup.slice(0,22),'X').filter(s=>s.dir===-1).length,1);
 });
 it('future candles cannot change an already emitted entry',()=> {
   const a=confirmedEntries(setup,'X');const last=setup.at(-1);assert.ok(last);
   const extended=[...setup,{time:last.time+H,open:3,high:30,low:1,close:20}];
   assert.deepEqual(confirmedEntries(extended,'X').filter(s=>s.at<=last.time+H),a);
 });
 it('blocks entries throughout the one-hour-before and one-hour-after news window',()=> {
   const entries=confirmedEntries(setup,'X');const s=entries[0];assert.ok(s);
   assert.equal(inNewsWindow(s.at-H,[s.at]),true);assert.equal(inNewsWindow(s.at+H,[s.at]),true);
   assert.equal(inNewsWindow(s.at+H+1,[s.at]),false);
   const r=simulate([{spec:spec('X'),bars:setup}],[s.at],2500);assert.equal(r.trades.length,0);
 });
 it('Friday cutoff begins exactly at 20:00 UTC',()=> {
   assert.equal(isFridayCutoff(Date.UTC(2026,10,27,19,59)/1000),false);
   assert.equal(isFridayCutoff(Date.UTC(2026,10,27,20)/1000),true);
 });
 it('retains the requested 4.5% emergency threshold',()=> {assert.equal(BREAKER_PCT,4.5);assert.equal(2500*BREAKER_PCT/100,112.5);});
});
