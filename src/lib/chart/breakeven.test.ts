import {it} from 'node:test';import assert from 'node:assert/strict';
import {advanceBreakeven} from './breakeven';import type {SwingEntryTrade} from './swing-entry-history';
const trade=(side:'BUY'|'SELL'='BUY'):SwingEntryTrade=>({t:0,entryT:1000,side,entry:100,sl:side==='BUY'?90:110});
it('exactly +1R moves BUY SL to Entry without changing initial risk',()=>{const t=trade();advanceBreakeven(t,{t:2000,o:101,h:110,l:101,c:109});assert.equal(t.sl,100);assert.equal(t.initialSl,90);assert.equal(t.exitT,undefined);});
it('below +1R keeps initial Candle-2 SL',()=>{const t=trade();advanceBreakeven(t,{t:2000,o:101,h:109.99,l:95,c:108});assert.equal(t.sl,90);assert.equal(t.breakevenT,undefined);});
it('SELL mirrors +1R and later entry-touch exit',()=>{const t=trade('SELL');advanceBreakeven(t,{t:2000,o:99,h:99,l:90,c:91});assert.equal(t.sl,100);advanceBreakeven(t,{t:3000,o:95,h:101,l:92,c:99});assert.equal(t.exitReason,'Breakeven');assert.equal(t.exit,100);});
it('original SL wins ambiguous same-candle stop and +1R',()=>{const t=trade();advanceBreakeven(t,{t:2000,o:100,h:110,l:89,c:108});assert.equal(t.exitReason,'SL');assert.equal(t.exit,90);});
it('live candle arms and later live price exits, without using pre-arm wick',()=>{const t=trade();advanceBreakeven(t,{t:2000,o:101,h:110,l:99,c:109},true);assert.equal(t.exitT,undefined);advanceBreakeven(t,{t:2000,o:101,h:111,l:99,c:100},true);assert.equal(t.exitReason,'Breakeven');assert.equal(t.exit,100);assert.equal(t.exitOnForming,true);});
it('never modifies entry candle or already exited trades',()=>{const t=trade();advanceBreakeven(t,{t:1000,o:100,h:120,l:80,c:110});assert.equal(t.sl,90);t.exitT=1500;advanceBreakeven(t,{t:2000,o:101,h:120,l:101,c:110});assert.equal(t.sl,90);});
