import { it } from "node:test";
import assert from "node:assert/strict";
import { isCsrfRequestAllowed } from "@tanstack/react-start";

it("server requests refuse cross-site origins and accept same-origin browser actions", async () => {
  const ctx = (site: string) => ({ request: new Request("https://jenvu.com/_serverFn/test", { headers: { "sec-fetch-site": site } }) });
  // The validator consumes only request headers; other middleware context is irrelevant here.
  assert.equal(await isCsrfRequestAllowed({}, ctx("cross-site") as Parameters<typeof isCsrfRequestAllowed>[1]), false);
  assert.equal(await isCsrfRequestAllowed({}, ctx("same-origin") as Parameters<typeof isCsrfRequestAllowed>[1]), true);
});