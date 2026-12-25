import { generateImage, GatewayError, type GeminiChatMessage } from "@lovable.dev/ai-gateway";
import { DEFAULT_IMAGE_MODEL } from "./chat-image-options";
import { getExtensionEntitlement } from "./extension-billing.server";
import { actualImageUsage } from "./image-usage";
import { reservedImageFlow } from "./image-credit-flow";
import { imageReserveFailure, imageGatewayFailure } from "./image-errors";

/** Finish one native generation, settle reported tokens, then release the image. */
export async function createMeteredImage(userId: string, prompt: string, images: string[] = []) {
  const { idActionBlock } = await import("./id-gate.server");
  const blocked = await idActionBlock(userId);
  if (blocked) return { ok: false as const, status: 403, error: blocked };
  const entitlement = await getExtensionEntitlement(userId);
  if (!entitlement.allowed) return { ok: false as const, status: entitlement.status, error: entitlement.error ?? "Image access unavailable." };
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const requestId = crypto.randomUUID();
  const messages: GeminiChatMessage[] = [{ role: "user", content: [{ type: "text", text: prompt }, ...images.map(url => ({ type: "image_url" as const, image_url: { url } }))] }];
  let reserveStatus = 503;
  try {
  const run = await reservedImageFlow({
    reserve: async () => {
      const reserved = await db.rpc("reserve_image_credit", { _user_id: userId, _id: requestId });
      if (reserved.error) { const failure = imageReserveFailure(reserved.error.message); reserveStatus = failure.status; return failure.error; }
      if (reserved.data !== true) { reserveStatus = 409; return "This image request is already reserved. No duplicate generation was started."; }
      return null;
    },
    // The reservation ID follows the paid call into Gateway logs for exact reconciliation.
    generate: () => images.length ? generateImage({ model: DEFAULT_IMAGE_MODEL, messages }, { runId: requestId }) : generateImage({ model: DEFAULT_IMAGE_MODEL, prompt }, { runId: requestId }),
    settle: async result => {
  const image = result.data.find(item => item.b64_json)?.b64_json;
  const usage = actualImageUsage(result.usage);
  if (!image || !usage) return { ok: false as const, status: 502, error: "This image request needs reconciliation. Its credit reservation is kept separately; other images can be created with your remaining API credit." };
  const settled = await db.rpc("settle_image_credit", { _user_id: userId, _id: requestId, _input: usage.promptTokens, _output: usage.completionTokens, _metadata: { model: DEFAULT_IMAGE_MODEL, api_key_id: "chat-images", api_key_name: "Images" } });
  if (settled.error) return { ok: false as const, status: 502, error: "This image's usage needs reconciliation. Its reservation is protected separately; your remaining API credit is available for other images." };
  return { ok: true as const, image, usage, cost: Number(settled.data) };
    },
  });
  return run.ok ? run.result : { ok: false as const, status: reserveStatus, error: run.error };
  } catch (error) {
    if (!(error instanceof GatewayError)) throw error;
    console.error("[chat-image] Gateway failure", { code: error.code, status: error.httpStatus, outcome: error.outcome, ids: error.ids });
    const failure = imageGatewayFailure(error.code, error.outcome);
    if (failure.release) {
      const released = await db.rpc("release_unstarted_image_credit", { _user_id: userId, _id: requestId });
      if (released.error) return { ok: false as const, status: 502, error: "This image did not start, but its reservation needs reconciliation. Other images can use your remaining API credit." };
    }
    return { ok: false as const, status: failure.status, error: failure.error };
  }
}
