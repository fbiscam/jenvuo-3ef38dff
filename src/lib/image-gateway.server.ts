import { generateImage } from "@lovable.dev/ai-gateway";
import { DEFAULT_IMAGE_MODEL } from "./chat-image-options";
import { chargeExtensionUsage, getExtensionEntitlement } from "./extension-billing.server";
import { actualImageUsage } from "./image-usage";

/** Finish one native generation, settle reported tokens, then release the image. */
export async function createMeteredImage(userId: string, prompt: string) {
  const entitlement = await getExtensionEntitlement(userId);
  if (!entitlement.allowed) return { ok: false as const, status: entitlement.status, error: entitlement.error ?? "Image access unavailable." };
  const result = await generateImage({ model: DEFAULT_IMAGE_MODEL, prompt });
  const image = result.data.find(item => item.b64_json)?.b64_json;
  const usage = actualImageUsage(result.usage);
  if (!image || !usage) return { ok: false as const, status: 502, error: "The image service returned no image or billable usage. Please try again later." };
  const charged = await chargeExtensionUsage({ userId, keyId: "chat-images", keyName: "Images", requestId: crypto.randomUUID(), action: "image-generation", calls: [{ model: DEFAULT_IMAGE_MODEL, usage, stage: "chat-image" }] });
  if (!charged.ok) return { ok: false as const, status: 402, error: charged.error ?? "Image usage could not be settled." };
  return { ok: true as const, image, usage, cost: charged.charged };
}
