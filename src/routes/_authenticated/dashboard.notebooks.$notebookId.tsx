import { createFileRoute, redirect } from "@tanstack/react-router";
export const Route = createFileRoute("/_authenticated/dashboard/notebooks/$notebookId")({
  beforeLoad: () => { throw redirect({ to: "/dashboard/chat", replace: true }); },
});
