import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { visibleLiveSwings } from "./live-swings";

const base = Array.from({ length: 26 }, (_, t) => ({ t, o: 100, h: t === 20 ? 112 : 101, l: t === 15 || t === 23 ? 96 : 99, c: 100 }));
const values = [...base, { t:26,o:100.5,h:104,l:99.5,c:100 }, { t:27,o:100,h:100.5,l:99.5,c:99.9 }, { t:28,o:99.9,h:100,l:97,c:97.5 }];
const mirror = (rows: typeof values) => rows.map(c => ({...c,o:200-c.o,h:200-c.l,l:200-c.h,c:200-c.c}));

describe("clean swing display", () => {
  for (const step of [1800,2700,3600,14400]) {
    it(`${step}s does not resurrect absorbed historical PA as extra High/Low labels`, () => {
      for (const data of [values, mirror(values)]) {
        const tail = Array.from({length:130},(_,i) => ({t:29+i,o:100,h:29+i===60?120:101,l:29+i===80?90:99,c:100}));
        const rows = [...data,...tail].map(c => ({time:1700000000+c.t*step,open:c.o,high:c.h,low:c.l,close:c.c,volume:0}));
        const output = visibleLiveSwings(rows.map(c=>({t:c.time*1000,o:c.open,h:c.high,l:c.low,c:c.close})),null,10,undefined,true,true);
        const t = (1700000000+26*step)*1000;
        assert.equal([...output.confirmed,...output.live].some(p=>p.t===t),false);
        assert.equal(output.evidence.anchors.some(a=>a.t===t),false);
      }
    });
  }
  it("rejects a short local reaction whose second candle retakes the wick", () => {
    const first = [...base,values[26]!,{...values[28]!,t:27}];
    const before = visibleLiveSwings(first,null,10,undefined,true,true);
    assert.equal(before.live.some(p=>p.t===26 && p.kind==="high"),false);
    const after = visibleLiveSwings([...first,{t:28,o:100,h:105,l:98,c:104}],null,10,undefined,true,true);
    assert.equal(after.live.some(p=>p.t===26 && p.kind==="high"),false);
  });
});
