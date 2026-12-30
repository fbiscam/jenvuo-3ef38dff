import { it } from 'node:test';
import assert from 'node:assert/strict';
import { isLocalBotVersion } from './bot-engine-version';
it('M30 gets the clean license/report protocol without changing legacy versions',()=>{
  for(const version of ['8.09','8.10','m30-1.00'])assert.equal(isLocalBotVersion(version),true);
  for(const version of ['8.08','m30-2.00','',null,{}])assert.equal(isLocalBotVersion(version),false);
});
