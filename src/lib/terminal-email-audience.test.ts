import { it } from 'node:test';import assert from 'node:assert/strict';
import {terminalEmailAudience} from './terminal-email-audience';
const now=Date.parse('2026-12-23T09:00:00Z');
const live={plan_id:'ultra',status:'active',current_period_end:'2027-01-01T00:00:00Z'};
it('active eligible accounts default to emails without a preference row',()=>assert.equal(terminalEmailAudience(live,null,now),true));
it('existing explicit OFF prevents sending',()=>assert.equal(terminalEmailAudience(live,{enabled:false,enabled_at:null},now),false));
it('expired, cancelled and Free accounts cannot receive strategy emails',()=>{assert.equal(terminalEmailAudience({...live,current_period_end:'2026-12-23T09:00:00Z'},null,now),false);assert.equal(terminalEmailAudience({...live,status:'cancelled'},null,now),false);assert.equal(terminalEmailAudience({...live,plan_id:'free'},null,now),false);});
