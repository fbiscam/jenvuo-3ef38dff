import { it } from 'node:test';
import assert from 'node:assert/strict';
import { copierUsageDays, copierUsageWindow, copierProfitHistory } from './copier-usage';
it('Bot profit defaults to seven days and supports seven, nine, thirty and legacy forty',()=>{assert.equal(copierUsageDays(undefined),7);assert.equal(copierUsageDays(30),30);assert.equal(copierUsageDays(9),9);assert.equal(copierUsageDays('40'),40);});
it('seven UTC days include today and the six preceding days',()=>{assert.deepEqual(copierUsageWindow(7,Date.parse('2026-12-31T06:04Z')),{start:'2026-12-25T00:00:00.000Z',end:'2027-01-01T00:00:00.000Z'});});
it('forty UTC days retain older profits without overlapping next day',()=>{assert.deepEqual(copierUsageWindow(40,Date.parse('2026-12-31T23:59Z')),{start:'2026-11-22T00:00:00.000Z',end:'2027-01-01T00:00:00.000Z'});});

it('profit history always shows the last thirty UTC dates and preserves reported profit and loss',()=>{
 const days=copierProfitHistory([{day:'2026-12-01',net:99,deals:1},{day:'2026-12-02',net:12,deals:2},{day:'2026-12-31',net:-4,deals:1}],Date.parse('2026-12-31T23:59Z'));
 assert.equal(days.length,30);
 assert.deepEqual(days[0],{day:'2026-12-02',net:12,deals:2});
 assert.deepEqual(days[1],{day:'2026-12-03',net:0,deals:0});
 assert.deepEqual(days[29],{day:'2026-12-31',net:-4,deals:1});
 assert.equal(days.reduce((sum,d)=>sum+d.net,0),8);
});
