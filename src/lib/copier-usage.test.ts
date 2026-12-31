import { it } from 'node:test';
import assert from 'node:assert/strict';
import { copierUsageDays, copierUsageWindow } from './copier-usage';
it('Bot profit defaults to seven days and supports forty only',()=>{assert.equal(copierUsageDays(undefined),7);assert.equal(copierUsageDays(30),7);assert.equal(copierUsageDays('40'),40);});
it('seven UTC days include today and the six preceding days',()=>{assert.deepEqual(copierUsageWindow(7,Date.parse('2026-12-31T06:04Z')),{start:'2026-12-25T00:00:00.000Z',end:'2027-01-01T00:00:00.000Z'});});
it('forty UTC days retain older profits without overlapping next day',()=>{assert.deepEqual(copierUsageWindow(40,Date.parse('2026-12-31T23:59Z')),{start:'2026-11-22T00:00:00.000Z',end:'2027-01-01T00:00:00.000Z'});});
