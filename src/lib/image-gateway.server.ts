import { generateImage, type GeminiChatMessage } from "@lovable.dev/ai-gateway";
import { DEFAULT_IMAGE_MODEL } from "./chat-image-options";
import { getExtensionEntitlement } from "./extension-billing.server";
import { actualImageUsage } from "./image-usage";
import { reservedImageFlow } from "./image-credit-flow";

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
  const run = await reservedImageFlow({
    reserve: async () => {
      const reserved = await db.rpc("reserve_image_credit", { _user_id: userId, _id: requestId });
      return reserved.error ? reserved.error.message.includes("IMAGE_ALREADY_PENDING") ? "An image request is still being reconciled. Please do not submit another." : "Keep at least $0.67 available for an image request. Only actual tokens are charged; unused reserved credit is returned." : null;
    },
    generate: () => images.length ? generateImage({ model: DEFAULT_IMAGE_MODEL, messages }) : generateImage({ model: DEFAULT_IMAGE_MODEL, prompt }),
    settle: async result => {
  const image = result.data.find(item => item.b64_json)?.b64_json;
  const usage = actualImageUsage(result.usage);
  if (!image || !usage) return { ok: false as const, status: 502, error: "The image request needs reconciliation. Its credit reservation is kept; please do not submit another." };
  const settled = await db.rpc("settle_image_credit", { _user_id: userId, _id: requestId, _input: usage.promptTokens, _output: usage.completionTokens, _metadata: { model: DEFAULT_IMAGE_MODEL, api_key_id: "chat-images", api_key_name: "Images" } });
  if (settled.error) return { ok: false as const, status: 502, error: "Image usage is being reconciled. Your reserved credit is protected; please do not submit another." };
  return { ok: true as const, image, usage, cost: Number(settled.data) };
    },
  });
  return run.ok ? run.result : { ok: false as const, status: 402, error: run.error };
}
