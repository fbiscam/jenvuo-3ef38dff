import { createFileRoute, redirect } from "@tanstack/react-router";
export const Route = createFileRoute("/jx-bot")({
  beforeLoad: () => { throw redirect({ to: "/pricing", statusCode: 301 }); },
});
