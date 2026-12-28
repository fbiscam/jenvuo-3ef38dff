import { describe, it } from "node:test";
import { expect } from "./chart/test-expect";
import { mayRememberDevice, needsEmailSecondStep, secondStepOffer, secondStepOwed, readTokenClaims, securityHoldUntil, sessionMethods, SECURITY_HOLD_MS } from "./two-factor";

const now = Date.parse("2026-11-16T12:00:00Z");

describe("security hold after a suspicious sign-in", () => {
  it("lasts 24 hours from a new-device sign-in", () => {
    expect(SECURITY_HOLD_MS).toBe(24 * 60 * 60 * 1000);
    const until = securityHoldUntil([{ is_new: true, created_at: "2026-11-16T02:00:00Z" }], now);
    expect(until).toBe(Date.parse("2026-11-17T02:00:00Z"));
  });
  it("is over once 24 hours have passed", () => {
    expect(securityHoldUntil([{ is_new: true, created_at: "2026-11-15T11:59:00Z" }], now)).toBe(null);
  });
  it("ignores normal (known device) sign-ins", () => {
    expect(securityHoldUntil([{ is_new: false, created_at: "2026-11-16T11:00:00Z" }], now)).toBe(null);
  });
});

describe("email second step", () => {
  it("asks the code on a password sign-in when email codes are on", () => {
    expect(needsEmailSecondStep({ emailCodeOn: true, methods: ["password"], sessionVerified: false })).toBe(true);
  });
  it("is done once the session passed the code", () => {
    expect(needsEmailSecondStep({ emailCodeOn: true, methods: ["password"], sessionVerified: true })).toBe(false);
  });
  it("does not repeat a one-time email code but asks after Google sign-in", () => {
    expect(needsEmailSecondStep({ emailCodeOn: true, methods: ["otp"], sessionVerified: false })).toBe(false);
    expect(needsEmailSecondStep({ emailCodeOn: true, methods: ["oauth"], sessionVerified: false })).toBe(true);
  });
  it("never asks when email codes are off", () => {
    expect(needsEmailSecondStep({ emailCodeOn: false, methods: ["password"], sessionVerified: false })).toBe(false);
  });
  it("reads sign-in methods from a token", () => {
    const payload = Buffer.from(JSON.stringify({ amr: [{ method: "password", timestamp: 1 }], session_id: "s1" })).toString("base64url");
    const claims = readTokenClaims(`h.${payload}.sig`);
    expect(sessionMethods(claims)).toEqual(["password"]);
    expect(claims?.session_id).toBe("s1");
  });
});

describe("choice of second step", () => {
  const base = { emailCodeOn: true, authenticatorOn: true, methods: ["password"], aal2: false, emailVerified: false, trustedDevice: false };
  it("offers only the method that is on, or a choice when both are on", () => {
    expect(secondStepOffer({ emailCodeOn: false, authenticatorOn: false })).toBe("none");
    expect(secondStepOffer({ emailCodeOn: true, authenticatorOn: false })).toBe("email");
    expect(secondStepOffer({ emailCodeOn: false, authenticatorOn: true })).toBe("authenticator");
    expect(secondStepOffer({ emailCodeOn: true, authenticatorOn: true })).toBe("choose");
  });
  it("with both on, a password alone is not enough", () => {
    expect(secondStepOwed(base)).toBe(true);
    expect(secondStepOwed({ ...base, trustedDevice: true })).toBe(true);
  });
  it("with both on, either the email code or the app code finishes sign-in", () => {
    expect(secondStepOwed({ ...base, emailVerified: true })).toBe(false);
    expect(secondStepOwed({ ...base, aal2: true })).toBe(false);
  });
  it("still asks the app code after a one-time-code or Google sign-in", () => {
    expect(secondStepOwed({ ...base, methods: ["otp"], emailVerified: true })).toBe(true);
    expect(secondStepOwed({ ...base, methods: ["oauth"] })).toBe(true);
    expect(secondStepOwed({ ...base, methods: ["otp"], trustedDevice: true })).toBe(false);
  });
  it("with one method on, only that method is asked", () => {
    expect(secondStepOwed({ ...base, authenticatorOn: false })).toBe(true);
    expect(secondStepOwed({ ...base, authenticatorOn: false, emailVerified: true })).toBe(false);
    expect(secondStepOwed({ ...base, emailCodeOn: false })).toBe(true);
    expect(secondStepOwed({ ...base, emailCodeOn: false, aal2: true })).toBe(false);
    expect(secondStepOwed({ ...base, emailCodeOn: false, authenticatorOn: false })).toBe(false);
  });
});


describe("Google second step", () => {
  const google = { emailCodeOn: true, authenticatorOn: true, methods: ["oauth"], aal2: false, emailVerified: false, trustedDevice: false };
  it("requires the email code when only email is enabled", () => {
    expect(secondStepOwed({ ...google, authenticatorOn: false })).toBe(true);
    expect(secondStepOwed({ ...google, authenticatorOn: false, emailVerified: true })).toBe(false);
  });
  it("accepts either enrolled method when both are enabled", () => {
    expect(secondStepOwed(google)).toBe(true);
    expect(secondStepOwed({ ...google, emailVerified: true })).toBe(false);
    expect(secondStepOwed({ ...google, aal2: true })).toBe(false);
  });
  it("does not bypass the email step with a remembered device", () => {
    expect(secondStepOwed({ ...google, trustedDevice: true })).toBe(true);
  });
  it("requires authenticator when it is the only enabled method", () => {
    expect(secondStepOwed({ ...google, emailCodeOn: false })).toBe(true);
    expect(secondStepOwed({ ...google, emailCodeOn: false, aal2: true })).toBe(false);
  });
});

describe("remember this device", () => {
  it("is refused until the authenticator step is passed", () => {
    expect(mayRememberDevice({ aal: "aal1" })).toBe(false);
    expect(mayRememberDevice({})).toBe(false);
    expect(mayRememberDevice(null)).toBe(false);
  });
  it("is allowed for a session that passed it", () => {
    expect(mayRememberDevice({ aal: "aal2" })).toBe(true);
  });
});
