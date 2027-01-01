import { it } from 'node:test';
import assert from 'node:assert/strict';
import { copierDailyLoss } from './copier-daily-loss';
it('owner $120 per $2500 scales with day-start capital, not an intraday peak', () => {
  for (const [start, limit] of [[2500,120],[5000,240],[10000,480],[100000,4800]] as const) {
    assert.equal(copierDailyLoss(start, start + 500).limit, limit);
    assert.equal(copierDailyLoss(start, start - limit).locked, true);
    assert.equal(copierDailyLoss(start, start - limit + .01).locked, false);
  }
});
it('floating equity loss triggers even without a closed loss; recovery cannot unlock', () => {
  assert.equal(copierDailyLoss(2500,2380).locked, true);
  assert.equal(copierDailyLoss(2500,2600,true).locked, true);
  assert.equal(copierDailyLoss(2500,2400).remaining,20);
  assert.equal(copierDailyLoss(2500,2600,true).remaining,0);
});
it('missing or invalid accounting cannot authorize a new entry', () => {
  for (const start of [0,-1,NaN,Infinity]) assert.equal(copierDailyLoss(start,2500).ready,false);
  assert.equal(copierDailyLoss(2500,NaN).ready,false);
});