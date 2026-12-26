import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { historicalImpact } from "./news-history-impact";
import { isVisibleNewsEvent } from "../components/news/upcoming-news";
const now = Date.parse("2026-12-26T12:00:00Z");
const event = { title: "Core CPI m/m", country: "USD", date: "2026-12-27T12:00:00Z" };
describe("history-based news impact", () => {
  it("promotes low-labelled news with the same prior measured movement", () => {
    assert.equal(historicalImpact(event, new Map([["Core Inflation Rate MoM", now - 1000]]), now), "High");
  });
  it("downgrades high-labelled news without history", () => {
    assert.equal(historicalImpact(event, new Map(), now), "Low");
  });
  it("never borrows a different event or country's US history", () => {
    const history = new Map([["PPI MoM", now - 1000], ["Core Inflation Rate MoM", now - 1000]]);
    assert.equal(historicalImpact({ ...event, title: "Untracked release" }, history, now), "Low");
    assert.equal(historicalImpact({ ...event, country: "EUR" }, history, now), "Low");
  });
  it("does not use the current release or future movement as past evidence", () => {
    assert.equal(historicalImpact(event, new Map([["Core Inflation Rate MoM", now]]), now), "Low");
    assert.equal(historicalImpact({ ...event, date: new Date(now - 2000).toISOString() }, new Map([["Core Inflation Rate MoM", now - 1000]]), now), "Low");
  });
  it("the News page filters corrected impact, not the raw feed label", () => {
    const impact = historicalImpact(event, new Map([["Core Inflation Rate MoM", now - 1000]]), now);
    assert.equal(isVisibleNewsEvent({ ...event, impact }, now), true);
    assert.equal(isVisibleNewsEvent({ ...event, impact: historicalImpact(event, new Map(), now) }, now), false);
  });
});