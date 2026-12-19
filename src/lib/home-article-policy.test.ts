import { it } from "node:test";
import assert from "node:assert/strict";
import { HOME_ARTICLE_COUNT, HOME_ARTICLE_SLUGS, selectHomeArticles } from "./home-article-policy";
it("homepage keeps exactly the three pinned posts and excludes the removed fourth", () => {
  const expected = ["streaming-replies-with-the-jenvu-api", "build-a-gold-analysis-agent", "choosing-the-right-model-per-task"];
  assert.equal(HOME_ARTICLE_COUNT, 3);
  assert.deepEqual([...HOME_ARTICLE_SLUGS], expected);
  const rows = ["new-generated-post", "handling-api-errors-and-rate-limits", ...[...expected].reverse()].map(slug => ({slug}));
  assert.deepEqual(selectHomeArticles(rows).map(row => row.slug), expected);
  assert.deepEqual(selectHomeArticles([...rows, ...rows]).map(row => row.slug), expected);
});
