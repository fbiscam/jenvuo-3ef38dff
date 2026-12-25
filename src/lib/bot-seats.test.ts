import { describe, it } from "node:test";
import { expect } from "./chart/test-expect";
import { botOffer, holdsBotSeat, priceFor } from "./bot-seats";

describe("Retired bot distribution", () => {
  it("preserves historical Pro/Elite prices and prices Terminal at $199", () => {
    expect([priceFor("pro"), priceFor("elite"), priceFor("ultra")]).toEqual([29, 49, 199]);
  });

  it("charges the same price with or without the bot flag", () => {
    expect(priceFor("pro", false)).toBe(29);
  });

  it("does not distribute a bot with any purchase", () => {
    expect(botOffer({ holder: false })).toEqual({ withBot: false, newSeat: false });
    expect(botOffer({ holder: true })).toEqual({ withBot: false, newSeat: false });
  });

  it("does not sell bot seats", () => {
    const sub = { plan_id: "pro", status: "active", is_trial: false, bot_included: true };
    expect(holdsBotSeat(sub)).toBe(false);
    expect(holdsBotSeat({ ...sub, plan_id: "free" })).toBe(false);
    expect(holdsBotSeat({ ...sub, is_trial: true })).toBe(false);
    expect(holdsBotSeat(null)).toBe(false);
  });
});
