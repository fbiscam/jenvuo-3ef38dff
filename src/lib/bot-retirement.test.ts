import { it } from 'node:test';
import assert from 'node:assert/strict';
import { botDistributionAllowed, botRegistrationAllowed } from './bot-retirement';
it('restores IP management without distributing an uncompiled M30 or the old H1 binary',()=>{
  assert.equal(botRegistrationAllowed(),true);
  assert.equal(botDistributionAllowed(),false);
});
