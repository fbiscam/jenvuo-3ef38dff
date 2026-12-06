import { describe, it as test } from "node:test";
import { expect } from "./chart/test-expect";
import { DISPLAY_MODEL_CATALOG, MIXED_DISPLAY_CATALOG, MIXED_CATALOG, MODEL_CATALOG, PRICE_PER_MILLION, missingCatalogIds, mixByProvider } from "./model-catalog";
import { PUBLIC_API_MODEL_IDS } from "./public-api-models";
import { LOVABLE_TEXT_MODELS } from "./lovable-text-models";

describe("Models page catalogue", () => {
  test("both page lists contain only Lovable models that Jenvu serves", () => {
    const expected = LOVABLE_TEXT_MODELS.filter(model => PUBLIC_API_MODEL_IDS.includes(model.id)).map(model => model.id).sort();
    expect(DISPLAY_MODEL_CATALOG.map(model => model.id).sort()).toEqual(expected);
    expect(MIXED_DISPLAY_CATALOG.map(model => model.id).sort()).toEqual(expected);
    expect(DISPLAY_MODEL_CATALOG.some(model => model.id === "qwen3-coder-480b")).toBe(false);
    expect(DISPLAY_MODEL_CATALOG.some(model => model.id === "claude-opus-5.5")).toBe(true);
  });
  test("shows exactly the models the Jenvu API offers", () => {
    expect(missingCatalogIds()).toEqual([]);
    expect(MODEL_CATALOG.length).toBe(PUBLIC_API_MODEL_IDS.length);
    expect(new Set(MODEL_CATALOG.map((m) => m.id)).size).toBe(MODEL_CATALOG.length);
  });
  test("price matches the $9.57 per million token rate", () => {
    expect(PRICE_PER_MILLION).toBe(9.57);
  });
  test("all-models list mixes companies: no two from the same company in a row", () => {
    expect(MIXED_CATALOG.length).toBe(MODEL_CATALOG.length);
    expect(new Set(MIXED_CATALOG.map((m) => m.id)).size).toBe(MODEL_CATALOG.length);
    const repeats = MIXED_CATALOG.filter((m, i) => i > 0 && MIXED_CATALOG[i - 1].provider === m.provider);
    expect(repeats.length).toBe(0);
  });
  test("mixing keeps each company's own model order", () => {
    const claude = MIXED_CATALOG.filter((m) => m.provider === "anthropic").map((m) => m.id);
    expect(claude).toEqual(MODEL_CATALOG.filter((m) => m.provider === "anthropic").map((m) => m.id));
  });
  test("a single-company list stays intact", () => {
    const only = MODEL_CATALOG.filter((m) => m.provider === "google");
    expect(mixByProvider(only).map((m) => m.id)).toEqual(only.map((m) => m.id));
  });
});
