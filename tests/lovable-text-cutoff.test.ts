import { mock, test, expect } from "bun:test";
let events: unknown[] = [];
let calls = 0;
const stream = async () => { calls++; return (async function*(){for(const e of events)yield e;})(); };
mock.module("@lovable.dev/ai-gateway",()=>({streamResponse:stream,streamMessage:stream,streamChatCompletion:stream,GatewayError:class extends Error{}}));
const {callCurrentLovableText}=await import("../src/lib/lovable-text.server");
const opts={models:[],messages:[{role:"user" as const,content:"Explain risk"}],maxTokens:2400};
test("Claude cutoff preserves all paid text and usage without replay",async()=>{
 calls=0;events=[{type:"message_start",message:{usage:{input_tokens:20}}},{type:"content_block_delta",delta:{type:"text_delta",text:"Useful risk review. If you t"}},{type:"message_delta",delta:{stop_reason:"max_tokens"},usage:{output_tokens:2400}},{type:"message_stop"}];
 const r=await callCurrentLovableText("anthropic/claude-fable-5-1",opts);expect(r.content).toBe("Useful risk review. If you t");expect(r.usage.truncated).toBe(true);expect(r.usage.totalTokens).toBe(2420);expect(calls).toBe(1);
});
test("Responses cutoff preserves partial text and actual usage",async()=>{
 events=[{type:"response.output_text.delta",delta:"Risk is real."},{type:"response.incomplete",response:{incomplete_details:{reason:"max_output_tokens"},usage:{input_tokens:11,output_tokens:16}}}];
 const r=await callCurrentLovableText("openai/gpt-6-luna",opts);expect(r.content).toBe("Risk is real.");expect(r.usage.truncated).toBe(true);expect(r.usage.totalTokens).toBe(27);
});
test("complete replies are never labelled truncated",async()=>{
 events=[{type:"response.output_text.delta",delta:"Complete answer."},{type:"response.completed",response:{usage:{input_tokens:10,output_tokens:3}}}];expect((await callCurrentLovableText("openai/gpt-6-luna",opts)).usage.truncated).toBeUndefined();
});
test("filtered or partial structured responses are rejected without replay",async()=>{
 events=[{type:"response.output_text.delta",delta:"Partial"},{type:"response.incomplete",response:{incomplete_details:{reason:"content_filter"}}}];await expect(callCurrentLovableText("openai/gpt-6-luna",opts)).rejects.toMatchObject({noReplay:true});
 events=[{type:"response.output_text.delta",delta:'{"partial":'},{type:"response.incomplete",response:{incomplete_details:{reason:"max_output_tokens"}}}];await expect(callCurrentLovableText("openai/gpt-6-luna",{...opts,jsonMode:true})).rejects.toMatchObject({noReplay:true});
});
