import { afterAll, expect, mock, test } from "bun:test";

// Run in an isolated Bun process: exercise the real submission handler without writes.
mock.module("@tanstack/react-start", () => ({
  createServerFn: () => {
    const builder = {
      middleware: () => builder,
      inputValidator: (validate) => {
        builder.validate = validate;
        return builder;
      },
      handler: (handler) => (input = {}) => handler({ data: builder.validate ? builder.validate(input.data) : input.data }),
    };
    return builder;
  },
}));
mock.module("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
const foundingSeats = await import("./founding-seats");
mock.module("@/lib/founding-seats", () => ({
  ...foundingSeats,
  FOUNDING_APPLICATIONS_OPEN: false,
  FOUNDING_CLOSED_MESSAGE: "Founding applications are closed for now.",
}));
const createClient = mock(() => { throw new Error("Closed applications must not access the database"); });
mock.module("@supabase/supabase-js", () => ({ createClient }));
afterAll(() => mock.restore());

test("closed Founding intake rejects direct submissions before any database access", async () => {
  const { submitFoundingApplication } = await import("./founding.functions");
  const result = await submitFoundingApplication({ data: {
    full_name: "Test Applicant",
    email: "applicant@example.com",
    whatsapp_number: "+12025550123",
    why_joining: "I want to explore the Terminal.",
    requested_plan: "pro",
  } });
  expect(result.ok).toBe(false);
  expect(result.error).toContain("applications are closed");
  expect(createClient).not.toHaveBeenCalled();
});