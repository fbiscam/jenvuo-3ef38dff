import { it } from 'node:test';
import assert from 'node:assert/strict';
import { refreshIssuedForNews } from './issued-news';
import type { IssuedSignal } from './issued-signal';
const time=Date.parse('2026-12-30T15:00:00Z');
const candidate:IssuedSignal={trade:{t:time-3600000,entryT:time-1800000,entry:100,sl:90,side:'BUY'},strategies:['Price action']};
const events=[{date:new Date(time).toISOString(),impact:'High',country:'USD'}];
it('cold calendar loading cannot save an unverified historical open signal',()=>{
  assert.equal(refreshIssuedForNews(null,candidate,[],'XAUUSD',1800,[],false),null);
});
it('calendar arriving blocks an original confirming close inside news, not just current time',()=>{
  assert.equal(refreshIssuedForNews(candidate,null,[],'XAUUSD',1800,events,true),null);
});
it('valid newest close is restored once the calendar is actually available',()=>{
  assert.equal(refreshIssuedForNews(null,candidate,[],'XAUUSD',1800,[],true)?.trade.entryT,candidate.trade.entryT);
});
it('calendar refresh retains a verified older trade and its latched closed result',()=>{
  const older:IssuedSignal={...candidate,trade:{...candidate.trade,entryT:time-7200000,sl:110,exitT:time-3600000,exit:110,exitReason:'Trailing stop'}};
  const replay={...older,trade:{...older.trade,exitT:undefined,exit:undefined}};
  const result=refreshIssuedForNews(older,replay,[],'XAUUSD',1800,events,true);
  assert.equal(result?.trade.sl,110);assert.equal(result?.trade.exit,110);assert.equal(result?.trade.exitT,older.trade.exitT);
});
it('temporary calendar outage does not remove a previously verified running trade',()=>{
  assert.equal(refreshIssuedForNews(candidate,null,[],'XAUUSD',1800,[],false),candidate);
});
