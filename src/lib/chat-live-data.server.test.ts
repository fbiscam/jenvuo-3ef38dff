import { test } from "node:test";
import assert from "node:assert/strict";
import { liveDataFor } from "./chat-live-data.server";

test("failed website/web lookups return explicit unavailable evidence, never an empty success", async () => {
  const originalFetch = globalThis.fetch;
  const oldKey = process.env["FIRECRAWL_API_KEY"];
  const oldLovable = process.env["LOVABLE_API_KEY"];
  process.env["FIRECRAWL_API_KEY"] = "test-fixture";
  process.env["LOVABLE_API_KEY"] = "test-fixture";
  globalThis.fetch = (async () => new Response("unavailable", { status: 503 })) as typeof fetch;
  try {
    const website = await liveDataFor("SEO report for jenvu.com", "");
    const web = await liveDataFor("search the web for the latest browser releases", "");
    assert.equal(website?.source, "website");
    assert.equal(web?.source, "web");
    for (const result of [website, web]) {
      assert.ok(result?.block.includes("could not be verified"));
      assert.ok(!result?.block.startsWith("[Live"));
    }
    assert.equal(await liveDataFor("Explain a JavaScript closure", ""), null);
  } finally {
    globalThis.fetch = originalFetch;
    if (oldKey === undefined) delete process.env["FIRECRAWL_API_KEY"]; else process.env["FIRECRAWL_API_KEY"] = oldKey;
    if (oldLovable === undefined) delete process.env["LOVABLE_API_KEY"]; else process.env["LOVABLE_API_KEY"] = oldLovable;
  }
});