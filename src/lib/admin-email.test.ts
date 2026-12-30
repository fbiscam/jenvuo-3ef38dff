import { describe, it } from "node:test";
import { expect } from "./chart/test-expect";
import { adminRecipientAllowed, ADMIN_EMAIL_HOURLY_LIMIT, ADMIN_EMAIL_LIMIT_MESSAGE, adminEmailInput, boxSender } from "./admin-email";

const base = { box: "support", subject: "Hi", body: "Hello" };

describe("admin email box", () => {
  it("support replies go to support@jenvu.com", () => {
    expect(boxSender("support").replyTo).toBe("support@jenvu.com");
  });
  it("sales replies go to sales@jenvu.com", () => {
    expect(boxSender("sales").replyTo).toBe("sales@jenvu.com");
  });
  it("accepts one address", () => {
    expect(adminEmailInput.safeParse({ ...base, to: "A@Example.com" }).success).toBe(true);
  });
  it("rejects several addresses in one send", () => {
    expect(adminEmailInput.safeParse({ ...base, to: "a@x.com, b@y.com" }).success).toBe(false);
  });
  it("rejects an unknown box", () => {
    expect(adminEmailInput.safeParse({ ...base, box: "billing", to: "a@x.com" }).success).toBe(false);
  });
  it("each team member may send 30 emails per hour", () => {
    expect(ADMIN_EMAIL_HOURLY_LIMIT).toBe(30);
    expect(ADMIN_EMAIL_LIMIT_MESSAGE.includes("30 emails per hour")).toBe(true);
  });
  it("refuses an address Jenvu does not know", () => {
    expect(adminRecipientAllowed({ to: "stranger@x.com", known: false })).toBe(false);
  });
  it("allows an address Jenvu already knows", () => {
    expect(adminRecipientAllowed({ to: "member@x.com", known: true })).toBe(true);
  });
  it("a reply goes only to the person who wrote the message", () => {
    expect(adminRecipientAllowed({ to: "A@x.com", known: true, replyEmail: "a@x.com" })).toBe(true);
    expect(adminRecipientAllowed({ to: "other@x.com", known: true, replyEmail: "a@x.com" })).toBe(false);
    expect(adminRecipientAllowed({ to: "a@x.com", known: true, replyEmail: null })).toBe(false);
  });
});
