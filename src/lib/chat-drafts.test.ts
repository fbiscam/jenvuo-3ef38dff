import {it} from 'node:test';import assert from 'node:assert/strict';import {parseChatDraft,draftCanSave} from './chat-drafts';
it('draft text and image data round-trip without a sent message',()=>{const draft={text:'Keep this',files:[{id:'1',name:'copied.png',kind:'image',url:'data:image/png;base64,AAAA'}]};assert.deepEqual(parseChatDraft(JSON.parse(JSON.stringify(draft))),draft);});
it('temporary chats never save drafts',()=>assert.equal(draftCanSave('u','chat',true,true),false));
it('drafts cannot save before owner and restore are ready',()=>{assert.equal(draftCanSave(undefined,'chat',false,true),false);assert.equal(draftCanSave('u','chat',false,false),false);assert.equal(draftCanSave('u','chat',false,true),true);});
it('broken and expired image drafts are ignored',()=>{assert.deepEqual(parseChatDraft(null),{text:'',files:[]});assert.deepEqual(parseChatDraft({text:'hello',files:[{id:'1',name:'a.png',kind:'image',url:'blob:expired'}]}),{text:'hello',files:[]});});
