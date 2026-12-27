import {it} from 'node:test';
import assert from 'node:assert/strict';
import {conversationTitle,fullConversation,historySections} from './chat-history';
const base={workspace:[],activeFile:0,doc:null,docOpen:false};
it('keeps every message in a named cloud conversation',()=>{const turns=Array.from({length:90},(_,i)=>({id:String(i),role:'user' as const,content:`message ${i}`}));assert.equal(fullConversation({...base,turns}).turns.length,90);assert.equal(conversationTitle({...base,turns}),'message 0');});
it('lists pinned chats separately and searches real titles',()=>{const a={id:'a',title:'Gold notes',pinned:true,updated_at:''},b={id:'b',title:'Study notes',pinned:false,updated_at:''};assert.deepEqual(historySections([a,b], 'notes'),{pinned:[a],recent:[b]});assert.deepEqual(historySections([a,b], 'study'),{pinned:[],recent:[b]});});

it('cloud conversation retains uploaded and generated images on refresh',()=>{const s=fullConversation({...base,turns:[{id:'1',role:'user',content:'Look',files:[{name:'a.png',kind:'image',url:'data:image/png;base64,AAAA'}]},{id:'2',role:'assistant',content:'Done',image:'https://example.com/created.png',imageFinal:true}]});assert.equal(s.turns[0]?.files?.[0]?.url,'data:image/png;base64,AAAA');assert.equal(s.turns[1]?.image,'https://example.com/created.png');});
it('does not store expired browser object URLs',()=>{const s=fullConversation({...base,turns:[{id:'1',role:'user',content:'Look',files:[{name:'a.png',kind:'image',url:'blob:gone'}]}]});assert.equal(s.turns[0]?.files?.[0]?.url,undefined);});
