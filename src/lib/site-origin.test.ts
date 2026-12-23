import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SITE_ORIGIN, safeSiteOrigin } from "./site-origin";

test("emailed links keep our own sites", () => {
  assert.equal(safeSiteOrigin("https://dash.jenvu.com"), "https://dash.jenvu.com");
  assert.equal(safeSiteOrigin("https://jenvu.com/some/path?x=1"), "https://jenvu.com");
  assert.equal(safeSiteOrigin("https://jenvuo.lovable.app"), "https://jenvuo.lovable.app");
});

test("emailed links never use an outside or disguised address", () => {
  for (const bad of ["https://evil.com", "https://jenvu.com.evil.com", "https://evil.com/jenvu.com", "https://jenvu.com@evil.com", "http://jenvu.com", "https://notjenvu.com", "javascript:alert(1)", "", undefined]) {
    assert.equal(safeSiteOrigin(bad), DEFAULT_SITE_ORIGIN);
  }
});
