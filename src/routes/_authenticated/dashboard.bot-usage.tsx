import { createFileRoute, redirect } from "@tanstack/react-router";
export const Route = createFileRoute("/_authenticated/dashboard/bot-usage")({
  beforeLoad: () => { throw redirect({ to: "/dashboard/usage", statusCode: 301 }); },
});
