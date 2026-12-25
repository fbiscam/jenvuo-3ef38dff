import {it} from "node:test";
import assert from "node:assert/strict";
import {milestoneSoundKey} from "./milestone-sound";
import type {SwingEntryTrade} from "./swing-entry-history";
const trade = {entryT:100,entry:10,sl:9,side:"BUY"} as SwingEntryTrade;
it("Entry and +1R have separate stable sound keys",()=>{assert.equal(milestoneSoundKey(trade),"100:entry");assert.equal(milestoneSoundKey({...trade,breakevenT:200}),"100:breakeven");});
it("exited and absent trades cannot emit an Entry sound",()=>{assert.equal(milestoneSoundKey({...trade,exitT:250}),null);assert.equal(milestoneSoundKey(null),null);});
