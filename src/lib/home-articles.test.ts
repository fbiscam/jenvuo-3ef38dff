import { test } from "node:test";

import { expect } from "./chart/test-expect";
import { HOME_ARTICLE_COUNT, HOME_ARTICLE_SLUGS } from "./home-articles";

// The homepage "Latest news" row must always show the same pinned set: the
// count drives the grid layout, so it can never drift from the slug list.
test("homepage pins five distinct articles", () => {
  expect(HOME_ARTICLE_SLUGS).toHaveLength(5);
  expect(HOME_ARTICLE_COUNT).toBe(HOME_ARTICLE_SLUGS.length);
  expect(new Set(HOME_ARTICLE_SLUGS).size).toBe(HOME_ARTICLE_SLUGS.length);
});

test("pinned set keeps the gold structure article", () => {
  expect(HOME_ARTICLE_SLUGS as readonly string[]).toContain(
    "how-to-trade-gold-structure-liquidity-and-risk",
  );
});
