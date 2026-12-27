import { describe, it } from "node:test";
import { expect } from "./chart/test-expect";
import { canReplaceApplication, foundingReapplyDecision, REAPPLY_MESSAGES } from "./founding-reapply";

describe("foundingReapplyDecision", () => {
  it("new email is inserted", () => {
    expect(foundingReapplyDecision(null, false).action).toBe("insert");
  });
  it("pending application blocks a second one", () => {
    const d = foundingReapplyDecision({ status: "pending" }, false);
    expect(d.action === "block" && d.error).toBe(REAPPLY_MESSAGES.underReview);
  });
  it("rejected applicant can apply again", () => {
    expect(foundingReapplyDecision({ status: "rejected" }, true).action).toBe("reopen");
  });
  it("member whose account was removed can apply again", () => {
    expect(foundingReapplyDecision({ status: "active" }, false).action).toBe("reopen");
    expect(foundingReapplyDecision({ status: "graduated" }, false).action).toBe("reopen");
  });
  it("active member with an account is told to sign in", () => {
    const d = foundingReapplyDecision({ status: "active" }, true);
    expect(d.action === "block" && d.error).toBe(REAPPLY_MESSAGES.member);
  });
  it("finished member with an account cannot take a second free month", () => {
    const d = foundingReapplyDecision({ status: "graduated" }, true);
    expect(d.action === "block" && d.error).toBe(REAPPLY_MESSAGES.used);
  });
});

describe("canReplaceApplication", () => {
  const base = { callerId: "u1", verifiedEmail: "a@x.com", applicationEmail: "A@x.com", priorUserId: null, priorAccountExists: false };
  it("a confirmed owner of the email can replace their own application", () => {
    expect(canReplaceApplication(base)).toBe(true);
  });
  it("an unconfirmed email never replaces an application", () => {
    expect(canReplaceApplication({ ...base, verifiedEmail: null })).toBe(false);
  });
  it("a signed-out visitor never replaces an application", () => {
    expect(canReplaceApplication({ ...base, callerId: null })).toBe(false);
  });
  it("a different confirmed email is refused", () => {
    expect(canReplaceApplication({ ...base, verifiedEmail: "b@x.com" })).toBe(false);
  });
  it("an application linked to another live account is refused", () => {
    expect(canReplaceApplication({ ...base, priorUserId: "u2", priorAccountExists: true })).toBe(false);
    expect(canReplaceApplication({ ...base, priorUserId: "u1", priorAccountExists: true })).toBe(true);
  });
});
