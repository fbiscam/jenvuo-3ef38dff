import { it } from "node:test";
import assert from "node:assert/strict";
import { LOVABLE_TEXT_MODELS } from "./lovable-text-models";
import { gatewayChainFor, resolvePublicModel, publicIdForRoute } from "./public-api-models";
import { getCatalogModel } from "./model-catalog";
for (const m of LOVABLE_TEXT_MODELS) {
  it(`${m.id} resolves exactly to the selected workspace model with matching catalog`, () => {
    assert.equal(resolvePublicModel(m.id),m.id);
    assert.ok(gatewayChainFor(m.id,{viaLovable:true}).includes(`lovable/${m.sdkId}`));
    assert.equal(publicIdForRoute(`lovable/${m.sdkId}`),m.id);
    assert.equal(getCatalogModel(m.id)?.name,m.name);
  });
}
it("image, video and audio-only models are not exposed as text completion models", () => {
  for (const id of ["gpt-image-2.5-sunburst","veo-3.1","gpt-transcribe","lyria-3-pro-preview"])assert.equal(resolvePublicModel(id),null);
});
it("current-model failures prevent fallback replay after the SDK boundary", async () => {
  const { callCurrentLovableText } = await import("./lovable-text.server");
  await assert.rejects(callCurrentLovableText("invalid/model", { models: [], messages: [{ role: "user", content: "test" }] }), (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal((error as { noReplay?: boolean }).noReplay, true);
    return true;
  });
});
