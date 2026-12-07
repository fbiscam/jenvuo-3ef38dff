import { createFileRoute, redirect } from "@tanstack/react-router";
export const Route = createFileRoute("/_authenticated/dashboard/jx-bot")({
  beforeLoad: () => { throw redirect({ to: "/dashboard/terminal", statusCode: 301 }); },
});
