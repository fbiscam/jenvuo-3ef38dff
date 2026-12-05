import { describe, it } from "node:test";
import { expect } from "./chart/test-expect";
import { approvedSocialEmailMatches, isSocialLogin } from "./social-login";

const user = { id: "member-1", email: "approved@example.com", email_confirmed_at: "2026-12-05T04:53:00Z" };
const application = { email: "approved@example.com", status: "approved", user_id: "member-1" };

describe("approved Google and Lovable mailbox", () => {
  for (const provider of ["google", "lovable"]) {
    it(`${provider} requires the approved mailbox`, () => {
      expect(isSocialLogin({ app_metadata: { provider } })).toBe(true);
      expect(approvedSocialEmailMatches(user, application)).toBe(true);
      expect(approvedSocialEmailMatches({ ...user, email: "different@example.com" }, application)).toBe(false);
    });
  }
  it("matches case and whitespace but never folds aliases", () => {
    expect(approvedSocialEmailMatches({ ...user, email: " Approved@Example.com " }, application)).toBe(true);
    expect(approvedSocialEmailMatches({ ...user, email: "approved+other@example.com" }, application)).toBe(false);
  });
  it("rejects missing, pending and rejected approval", () => {
    expect(approvedSocialEmailMatches(user, null)).toBe(false);
    for (const status of ["pending", "rejected", "waitlisted"]) {
      expect(approvedSocialEmailMatches(user, { ...application, status })).toBe(false);
    }
  });
  it("requires a confirmed email and the correct account", () => {
    expect(approvedSocialEmailMatches({ ...user, email_confirmed_at: null }, application)).toBe(false);
    expect(approvedSocialEmailMatches(user, { ...application, user_id: "another-member" })).toBe(false);
    expect(approvedSocialEmailMatches(user, { ...application, user_id: null })).toBe(true);
  });
  it("keeps active and graduated members eligible", () => {
    for (const status of ["approved", "active", "graduated", "verified"]) {
      expect(approvedSocialEmailMatches(user, { ...application, status })).toBe(true);
    }
  });
  it("detects OAuth on an existing email account without changing password sign-in", () => {
    const linked = { app_metadata: { provider: "email", providers: ["email", "google", "lovable"] } };
    expect(isSocialLogin(linked, ["oauth"])).toBe(true);
    expect(isSocialLogin(linked, ["password"])).toBe(false);
  });
});