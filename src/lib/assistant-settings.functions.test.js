import {afterAll,beforeEach,expect,mock,test} from 'bun:test';
let preferences={memory_enabled:true,memory_summary:'Physics student',instructions:'Write concise answers',task_enabled:true,web_access:false};
const supabase={from:(table)=>{const q={select:()=>q,eq:()=>q,order:()=>q,maybeSingle:async()=>({data:preferences,error:null}),limit:async()=>({data:[{data:{turns:[{role:'user',display:'My exam is in June',content:'private attachment'}]}}],error:null})};return q;}};
mock.module('@tanstack/react-start',()=>({createServerFn:()=>({middleware(){return this;},inputValidator(validate){return {handler:handler=>input=>handler({data:validate(input.data),context:{userId:'owner',supabase}})};}})}));
mock.module('@/integrations/supabase/auth-middleware',()=>({requireSupabaseAuth:{}}));
mock.module('@/lib/id-gate.server',()=>({idActionBlock:async()=>null}));
mock.module('@/lib/extension-billing.server',()=>({getExtensionEntitlement:async()=>({allowed:true}),chargeExtensionUsage:async()=>({charged:0})}));
const live=mock(async()=>({block:'Live source data'}));
const completion=mock(async()=>({content:'done',model:'model',usage:{input_tokens:1,output_tokens:1,total_tokens:2}}));
mock.module('@/lib/chat-live-data.server',()=>({liveDataFor:live}));
class AiGatewayError extends Error {}
mock.module('@/lib/ai-gateway',()=>({callChatCompletion:completion,AiGatewayError}));
const {playgroundChat}=await import('./playground.functions');
const ask=(extra={})=>playgroundChat({data:{model:'claude-opus-5.5',turns:[{role:'user',content:'Help me study'}],...extra}});
beforeEach(()=>{live.mockClear();completion.mockClear();preferences={memory_enabled:true,memory_summary:'Physics student',instructions:'Write concise answers',task_enabled:true,web_access:false};});
afterAll(()=>mock.restore());
test('web research off skips live sources on the server',async()=>{expect((await ask()).ok).toBe(true);expect(live).not.toHaveBeenCalled();expect(JSON.stringify(completion.mock.calls[0][0].messages)).toContain('Live web research is turned off');});
test('web research on includes real source data',async()=>{preferences.web_access=true;expect((await ask()).ok).toBe(true);expect(live).toHaveBeenCalledTimes(1);expect(JSON.stringify(completion.mock.calls[0][0].messages)).toContain('Live source data');});
test('server uses owner instructions and opted-in memory',async()=>{expect((await ask()).ok).toBe(true);const messages=JSON.stringify(completion.mock.calls[0][0].messages);expect(messages).toContain('Write concise answers');expect(messages).toContain('Physics student');expect(messages).toContain('My exam is in June');expect(messages).not.toContain('private attachment');});
test('temporary request excludes memory and earlier conversations',async()=>{expect((await ask({temporary:true})).ok).toBe(true);const messages=JSON.stringify(completion.mock.calls[0][0].messages);expect(messages).not.toContain('Physics student');expect(messages).not.toContain('My exam is in June');});
test('disabled tasks are rejected before model calls',async()=>{preferences.task_enabled=false;const reply=await ask({taskMode:true});expect(reply.ok).toBe(false);expect(reply.error).toContain('Task mode is turned off');expect(completion).not.toHaveBeenCalled();});
test('enabled task instructs AI to prepare work without claiming execution',async()=>{expect((await ask({taskMode:true})).ok).toBe(true);expect(JSON.stringify(completion.mock.calls[0][0].messages)).toContain('cannot run code');});
test('website-report path also respects web research off before any scrape',async()=>{const {inspectSite}=await import('./site-inspect.functions');const report=await inspectSite({data:{domain:'example.com'}});expect(report.error).toContain('Web research access is turned off');expect(live).not.toHaveBeenCalled();expect(completion).not.toHaveBeenCalled();});

test("trusted forex and crypto guidance reaches the model before user text",async()=>{expect((await ask()).ok).toBe(true);const messages=completion.mock.calls[0][0].messages;expect(messages[0].role).toBe("system");expect(messages[0].content).toContain("forex and crypto");expect(messages[0].content).toContain("Never invent live quotes");expect(messages.slice(1).every(m=>m.role==="user")).toBe(true);});
