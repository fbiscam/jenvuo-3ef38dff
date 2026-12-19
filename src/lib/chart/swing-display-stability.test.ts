import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeSmcOverlay } from "./smc-overlay";
import { followLiveEndpoint, visibleLiveSwings, type LivePivot } from "./live-swings";

const base = Array.from({ length: 26 }, (_, i) => ({ t: i, o: 100, h: i === 20 ? 112 : 101, l: i === 15 || i === 23 ? 96 : 99, c: 100 }));
const values = [...base, { t:26,o:100.5,h:104,l:99.5,c:100 }, { t:27,o:100,h:100.5,l:99.5,c:99.9 }, { t:28,o:99.9,h:100,l:97,c:97.5 }];
const mirror = (rows: typeof values) => rows.map(c => ({...c,o:200-c.o,h:200-c.l,l:200-c.h,c:200-c.c}));

describe("confirmed signal display stability", () => {
  for (const step of [1800,2700,3600,14400]) {
    it(`${step}s preserves local confirmed PA after ten-fractal merge and cold reconstruction, mirrored`, () => {
      for (const [n, data] of [values, mirror(values)].entries()) {
        const rows = data.map(c => ({ time:1700000000+c.t*step,open:c.o,high:c.h,low:c.l,close:c.c,volume:0 }));
        const first = computeSmcOverlay(rows,rows.at(-1)!.close,null,{strict30m:true,seriesKey:`signal-stability-${step}-${n}`});
        const t = rows[26]!.time*1000;
        const anchor = first.confirmationAnchors?.find(a => a.t===t);
        assert.ok(anchor); assert.ok(first.priceAction?.[t]?.reacted);
        const tail = Array.from({length:130},(_,i) => ({time:1700000000+(29+i)*step,open:100,high:101,low:99,close:100,volume:0}));
        const later = computeSmcOverlay([...rows,...tail],100,null,{strict30m:true,seriesKey:`signal-stability-${step}-${n}`});
        const cold = computeSmcOverlay([...rows,...tail],100,null,{strict30m:true,seriesKey:`signal-cold-${step}-${n}`});
        for (const output of [later,cold]) {
          assert.deepEqual(output.confirmationAnchors?.find(a=>a.t===t),anchor);
          assert.deepEqual(output.priceAction?.[t],first.priceAction?.[t]);
          assert.equal([...output.pivots,...output.livePivots!].filter(p=>p.t===t && p.kind===anchor.kind).length,1);
          assert.equal(output.swingBreak?.entry,first.swingBreak?.entry);
          assert.equal(output.swingBreak?.sl,first.swingBreak?.sl);
        }
      }
    });
  }
  it("keeps first confirmed PA when a later wick retakes its extreme; does not claim a new confirmation", () => {
    const first = [...base,values[26]!,{...values[28]!,t:27}];
    const before = visibleLiveSwings(first,null,10,undefined,true,true);
    const retaken = visibleLiveSwings([...first,{t:28,o:100,h:105,l:98,c:104}],null,10,undefined,true,true);
    assert.ok(before.evidence.anchors.some(a=>a.t===26));
    assert.deepEqual(retaken.evidence.anchors.filter(a=>a.t===26),before.evidence.anchors.filter(a=>a.t===26));
    assert.ok(retaken.live.some(p=>p.t===26 && p.kind==="high"));
  });
});

describe("display-only moving extremes", () => {
  it("moves an unconfirmed low to the newest closed or forming lower wick, mirrored highs", () => {
    const closed = [{t:1,o:100,h:105,l:90,c:92},{t:2,o:92,h:94,l:85,c:86}];
    for (const high of [false,true]) {
      const rows = high ? mirror(closed) : closed;
      const endpoint: LivePivot = {t:1,price:high?110:90,kind:high?"high":"low",label:high?"HH":"LL",onFormingCandle:false,barsAfter:0,confirmIn:10};
      const next = followLiveEndpoint(rows,null,[],[endpoint],[]);
      assert.deepEqual(next.map(p=>[p.t,p.price,p.tracking]),[[2,high?115:85,true]]);
      const forming = {t:3,o:86,h:88,l:80,c:82};
      const moving = followLiveEndpoint(rows,high?mirror([forming])[0]!:forming,[],next,[]);
      assert.equal(moving.length,1); assert.equal(moving[0]?.t,3); assert.equal(moving[0]?.price,high?120:80);
      assert.equal(moving[0]?.onFormingCandle,true);
      assert.equal(endpoint.t,1);
    }
  });
  it("never moves a confirmed signal or duplicates it when a new extreme is tracked", () => {
    const rows = [{t:1,o:100,h:105,l:90,c:92},{t:2,o:92,h:94,l:85,c:86}];
    const endpoint: LivePivot = {t:1,price:90,kind:"low",label:"LL",onFormingCandle:false,barsAfter:1,confirmIn:9};
    const next = followLiveEndpoint(rows,null,[],[endpoint],[{t:1,kind:"low"}]);
    assert.equal(next.find(p=>p.t===1)?.price,90); assert.equal(next.find(p=>p.t===2)?.tracking,true);
  });
  it("a continuing SELL lower wick or BUY higher wick does not create an exit or change entry/SL", () => {
    for (const data of [values,mirror(values)]) {
      const rows=data.map(c=>({time:1700000000+c.t*1800,open:c.o,high:c.h,low:c.l,close:c.c,volume:0}));
      const before=computeSmcOverlay(rows,rows.at(-1)!.close,null,{strict30m:true});
      const high=data===values;
      const forming={time:1700000000+29*1800,open:high?97.5:102.5,high:high?98:110,low:high?90:102,close:high?91:109,volume:0};
      const after=computeSmcOverlay(rows,forming.close,forming,{strict30m:true});
      assert.equal(after.swingBreak?.entry,before.swingBreak?.entry); assert.equal(after.swingBreak?.sl,before.swingBreak?.sl);
      assert.equal(after.swingBreak?.exitT,undefined);
    }
  });
});
