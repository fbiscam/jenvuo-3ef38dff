import { streamResponse, streamMessage, streamChatCompletion, GatewayError } from "@lovable.dev/ai-gateway";
import type { ChatMessage, CallChatOptions, UsageInfo } from "./ai-gateway";
import { AiGatewayError } from "./ai-gateway";
import { jenvuServiceError } from "./jenvu-api-errors";
import { shortLunaReasoning, TEXT_BUDGET_ERROR } from "./text-budget";

const text = (m: ChatMessage) => typeof m.content === "string" ? m.content : m.content.filter(p => p.type === "text").map(p => p.text).join("\n");
function finish(content: string, promptTokens: number, completionTokens: number, completed: boolean, truncated = false) {
  if (!completed || !content.trim() || promptTokens + completionTokens <= 0) throw new AiGatewayError(jenvuServiceError(502),502,true);
  return { content: content.trim(), usage: { promptTokens,completionTokens,totalTokens:promptTokens+completionTokens, ...(truncated ? { truncated: true } : {}) } satisfies UsageInfo };
}
/** Consume paid streams once and retain actual native usage; SDK controls safe retries. */
export async function callCurrentLovableText(model: string, opts: CallChatOptions) {
  try {
    if (model.startsWith("openai/")) return await openai(model,opts);
    if (model.startsWith("anthropic/")) return await claude(model,opts);
    if (model.startsWith("google/")) return await google(model,opts);
    throw new AiGatewayError(jenvuServiceError(400),400,true);
  } catch (error) {
    if (error instanceof AiGatewayError) { error.noReplay = true; throw error; }
    if (error instanceof GatewayError) console.error("[text-ai] Gateway failure", { code: error.code, status: error.httpStatus, outcome: error.outcome, ids: error.ids, model });
    const status = error instanceof GatewayError ? error.httpStatus || 503 : 503;
    // The SDK has already exhausted safe retries. Never automatically replay a billed/unknown generation.
    const failure = new AiGatewayError(jenvuServiceError(status),status,true);
    failure.noReplay = true;
    throw failure;
  }
}
async function openai(model: string, opts: CallChatOptions) {
  const input = opts.messages.map(m => m.role === "assistant" ? { role: "assistant" as const,content: [{type:"output_text" as const,text:text(m)}] } : {role:m.role,content: typeof m.content === "string" ? m.content : m.content.map(p => p.type === "text" ? {type:"input_text" as const,text:p.text} : {type:"input_image" as const,image_url:p.image_url.url,detail:"auto" as const})});
  const fields = { input, ...(opts.maxTokens ? { max_output_tokens: opts.maxTokens } : {}), ...(opts.jsonMode ? {text:{format:{type:"json_object" as const}}} : {}) };
  const stream = await (() => {
    switch(model) {
      case "openai/chat-latest": return streamResponse({model:"openai/chat-latest",...fields});
      case "openai/gpt-5.4": return streamResponse({model:"openai/gpt-5.4",...fields});
      case "openai/gpt-5.4-mini": return streamResponse({model:"openai/gpt-5.4-mini",...fields});
      case "openai/gpt-5.5": return streamResponse({model:"openai/gpt-5.5",...fields});
      case "openai/gpt-5.5-pro": return streamResponse({model:"openai/gpt-5.5-pro",...fields});
      case "openai/gpt-5.6-luna": return streamResponse({model:"openai/gpt-5.6-luna",...fields});
      case "openai/gpt-5.6-sol": return streamResponse({model:"openai/gpt-5.6-sol",...fields});
      case "openai/gpt-5.6-terra": return streamResponse({model:"openai/gpt-5.6-terra",...fields});
      case "openai/gpt-6-astra": return streamResponse({model:"openai/gpt-6-astra",...fields});
      case "openai/gpt-6-luna": return streamResponse({model:"openai/gpt-6-luna",...fields,...shortLunaReasoning(model, opts.maxTokens)});
      case "openai/gpt-6-sol": return streamResponse({model:"openai/gpt-6-sol",...fields});
      case "openai/gpt-6.1-sol": return streamResponse({model:"openai/gpt-6.1-sol",...fields});
      case "openai/gpt-6.1-terra": return streamResponse({model:"openai/gpt-6.1-terra",...fields});
      case "openai/gpt-6.2-astra": return streamResponse({model:"openai/gpt-6.2-astra",...fields});
      case "openai/gpt-6.2-sol": return streamResponse({model:"openai/gpt-6.2-sol",...fields});
      default: throw new AiGatewayError(jenvuServiceError(400),400,true);
    }
  })();
  let content="", prompt=0, completion=0, completed=false, truncated=false;
  for await(const event of stream) {
    if(event.type === "response.output_text.delta") content += event.delta;
    if(event.type === "response.completed") {completed=true;prompt=event.response.usage?.input_tokens ?? 0;completion=event.response.usage?.output_tokens ?? 0;}
    if(event.type === "response.incomplete") {
      const budget = event.response.incomplete_details?.reason === "max_output_tokens";
      if (!budget || opts.rejectTruncated || opts.jsonMode || !content.trim()) throw new AiGatewayError(budget ? TEXT_BUDGET_ERROR : jenvuServiceError(502),502,true);
      truncated=true; completed=true;
      prompt=event.response.usage?.input_tokens ?? 0; completion=event.response.usage?.output_tokens ?? 0;
    }
  }
  return finish(content,prompt,completion,completed,truncated);
}
async function claude(model: string, opts: CallChatOptions) {
  const messages=opts.messages.filter(m => m.role!=="system").map(m => ({role:m.role==="assistant" ? "assistant" as const : "user" as const,content: typeof m.content === "string" ? m.content : m.content.map(p => {
    if(p.type==="text")return {type:"text" as const,text:p.text};
    const hit=/^data:(image\/(?:png|jpeg|gif|webp));base64,(.+)$/i.exec(p.image_url.url);
    if(hit) {
      const media=hit[1];
      if(media!=="image/png" && media!=="image/jpeg" && media!=="image/gif" && media!=="image/webp")throw new AiGatewayError(jenvuServiceError(400),400,true);
      return {type:"image" as const,source:{type:"base64" as const,media_type:media as "image/png" | "image/jpeg" | "image/gif" | "image/webp",data:hit[2]}};
    }
    return {type:"image" as const,source:{type:"url" as const,url:p.image_url.url}};
  })}));
  const system=opts.messages.filter(m => m.role==="system").map(text).join("\n\n");
  const fields={messages,system,max_tokens:opts.maxTokens ?? 2000};
  const stream=await (() => {switch(model) {
    case "anthropic/claude-fable-5-1":return streamMessage({model:"anthropic/claude-fable-5-1",...fields});
    case "anthropic/claude-haiku-5-5":return streamMessage({model:"anthropic/claude-haiku-5-5",...fields});
    case "anthropic/claude-opus-5":return streamMessage({model:"anthropic/claude-opus-5",...fields});
    case "anthropic/claude-opus-5-5":return streamMessage({model:"anthropic/claude-opus-5-5",...fields});
    case "anthropic/claude-sonnet-5":return streamMessage({model:"anthropic/claude-sonnet-5",...fields});
    case "anthropic/claude-sonnet-5-5":return streamMessage({model:"anthropic/claude-sonnet-5-5",...fields});
    default:throw new AiGatewayError(jenvuServiceError(400),400,true);
  }})();
  let content="",prompt=0,completion=0,completed=false, truncated=false;
  for await(const event of stream) {
    if(event.type==="content_block_delta" && event.delta.type==="text_delta")content+=event.delta.text;
    if(event.type==="message_start")prompt=event.message.usage.input_tokens+(event.message.usage.cache_read_input_tokens ?? 0)+(event.message.usage.cache_creation_input_tokens ?? 0);
    if(event.type==="message_delta") {
      completion=event.usage.output_tokens;
      if(event.delta.stop_reason==="max_tokens") {
        if(opts.rejectTruncated || opts.jsonMode)throw new AiGatewayError(TEXT_BUDGET_ERROR,502,true);
        truncated=true;
      }
    }
    if(event.type==="message_stop")completed=true;
  }
  return finish(content,prompt,completion,completed,truncated);
}
async function google(model: string,opts: CallChatOptions) {
  const messages = opts.messages.map(m => {
    if(m.role==="assistant" || m.role==="system") return {role:m.role,content:text(m)};
    return {role:"user" as const,content: typeof m.content === "string" ? m.content : m.content.map(p => p.type === "text" ? {type:"text" as const,text:p.text} : {type:"image_url" as const,image_url:{url:p.image_url.url}})};
  });
  const fields={messages,stream_options:{include_usage:true},...(opts.maxTokens ? {max_tokens:opts.maxTokens} : {}),...(opts.jsonMode ? {response_format:{type:"json_object" as const}} : {})};
  const stream=await (() => {switch(model) {
    case "google/gemini-3-flash-preview":return streamChatCompletion({model:"google/gemini-3-flash-preview",...fields});
    case "google/gemini-3.1-flash-lite":return streamChatCompletion({model:"google/gemini-3.1-flash-lite",...fields});
    case "google/gemini-3.1-pro-preview":return streamChatCompletion({model:"google/gemini-3.1-pro-preview",...fields});
    case "google/gemini-3.8-flash":return streamChatCompletion({model:"google/gemini-3.8-flash",...fields});
    case "google/gemini-4-argon":return streamChatCompletion({model:"google/gemini-4-argon",...fields});
    case "google/gemini-4-carbon":return streamChatCompletion({model:"google/gemini-4-carbon",...fields});
    case "google/gemini-4-hydrogen":return streamChatCompletion({model:"google/gemini-4-hydrogen",...fields});
    case "google/gemini-4-neon":return streamChatCompletion({model:"google/gemini-4-neon",...fields});
    default:throw new AiGatewayError(jenvuServiceError(400),400,true);
  }})();
  let content="",prompt=0,completion=0,completed=false, truncated=false;
  for await(const event of stream) {
    for(const choice of event.choices ?? []) {
      if(typeof choice.delta.content === "string")content+=choice.delta.content;
      if(choice.finish_reason) {completed=true;if(choice.finish_reason==="length") { if(opts.rejectTruncated || opts.jsonMode)throw new AiGatewayError(TEXT_BUDGET_ERROR,502,true); truncated=true; }}
    }
    if(event.usage){prompt=event.usage.prompt_tokens;completion=event.usage.completion_tokens;}
  }
  return finish(content,prompt,completion,completed,truncated);
}
