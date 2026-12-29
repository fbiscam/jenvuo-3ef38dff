import { afterEach, expect, mock, test } from "bun:test";

class MockEmailAPIError extends Error {
  rule = "external_url";
  constructor(code) { super(code); this.code = code; }
}
let failure = null;
const send = mock(async (_message, _options) => {
  if (failure) throw new MockEmailAPIError(failure);
  return { status: "sent" };
});
mock.module("@lovable.dev/email-js", () => ({
  EmailAPIError: MockEmailAPIError,
  sendLovableEmail: send,
  cancelLovableEmail: mock(async () => ({ cancelled: false })),
}));
const { sendTemplateEmail } = await import("./send-email");
const originalKey = process.env["LOVABLE_API_KEY"];
afterEach(() => {
  failure = null;
  send.mockClear();
  if (originalKey === undefined) delete process.env["LOVABLE_API_KEY"];
  else process.env["LOVABLE_API_KEY"] = originalKey;
});

test("managed sender is selected without from/domain while preserving recipient and reply-to", async () => {
  process.env["LOVABLE_API_KEY"] = "test-only-not-a-real-key";
  expect(await sendTemplateEmail("admin-message", "reader@example.test", {
    templateData: { subject: "Test", body: "Test message" },
    idempotencyKey: "test-admin-message",
    replyTo: "support@jenvu.com",
    from: { name: "Jenvu", local: "support" },
  })).toEqual({ sent: true });
  const message = send.mock.calls[0]?.[0];
  expect(message["from"]).toBeUndefined();
  expect(message["sender_domain"]).toBeUndefined();
  expect(message["reply_to"]).toBe("support@jenvu.com");
  expect(message["idempotency_key"]).toBe("test-admin-message");
  expect(message["html"]).toContain("reader@example.test");
});

test("outside-app refusal returns a failed outcome, never successful delivery", async () => {
  process.env["LOVABLE_API_KEY"] = "test-only-not-a-real-key";
  failure = "link_outside_app";
  expect(await sendTemplateEmail("admin-message", "reader@example.test")).toEqual({
    sent: false, reason: "link_outside_app", rule: "external_url", message: "link_outside_app",
  });
  expect(send).toHaveBeenCalledTimes(1);
});

test("suppressed recipients are not retried", async () => {
  process.env["LOVABLE_API_KEY"] = "test-only-not-a-real-key";
  failure = "recipient_suppressed";
  expect(await sendTemplateEmail("admin-message", "reader@example.test")).toEqual({
    sent: false, reason: "recipient_suppressed",
  });
  expect(send).toHaveBeenCalledTimes(1);
});