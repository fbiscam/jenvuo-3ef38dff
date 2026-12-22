import { it } from "node:test";
import assert from "node:assert/strict";
import { documentWatermarkHtml, watermarkedMarkdown } from "./media-watermark";
import { defaultAssistantPreferences } from "./assistant-preferences";
it("new accounts leave media watermark off", () => assert.equal(defaultAssistantPreferences.media_watermark, false));
it("Off preserves the document without a logo", () => {
  assert.equal(watermarkedMarkdown("# Report", false), "# Report");
  assert.equal(documentWatermarkHtml(false), "");
});
it("On includes the Jenvu logo in visual document exports", () => {
  assert.match(watermarkedMarkdown("# Report", true), /!\[Jenvu\]\(data:image\/svg\+xml/);
  assert.match(documentWatermarkHtml(true), /alt="Jenvu"/);
});