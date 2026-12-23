import { it } from "node:test";
import assert from "node:assert/strict";
import { imageGenerationRequest, imagePreferencePrompt, useImageTool } from "./chat-image-options";
it("image requests default to the cost-efficient Gemini Flash Lite image model", () => {
  assert.deepEqual(imageGenerationRequest("A mountain"), {
    prompt: "A mountain",
    model: "google/gemini-3.1-flash-lite-image",
  });
});
it("selected Images sends a plain prompt to the image flow", () => {
  assert.equal(useImageTool(true, 0, false), true);
  assert.equal(useImageTool(false, 0, false), false);
});
it("photo attachments retain the existing attachment-aware chat flow", () => {
  assert.equal(useImageTool(true, 1, true), false);
});
it("image request keeps selected aspect ratio and format preferences", () => {
  assert.equal(imagePreferencePrompt("A mountain", { ratio: "3:4", format: "WebP" }), "A mountain\nPreferred aspect ratio: 3:4. Preferred format: WebP.");
});
it('image requests with only photos use image generation; mixed documents stay in text chat',()=>{assert.equal(useImageTool(true,1,true,true),true);assert.equal(useImageTool(true,2,true,false),false);assert.deepEqual(imageGenerationRequest('Restyle',['data:image/png;base64,AA==']).images,['data:image/png;base64,AA==']);});
