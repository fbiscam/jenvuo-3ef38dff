import { QueryClient } from "@tanstack/react-query";
import { createRouter, ErrorComponent } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { rewriteInput, rewriteOutput } from "./lib/url-rewrite";

export const getRouter = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        gcTime: 5 * 60_000,
        refetchOnWindowFocus: false,
      },
    },
  });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: false,
    defaultPreload: "intent",
    defaultPreloadDelay: 100,
    defaultPreloadStaleTime: 0,
    defaultPendingMs: 200,
    defaultPendingMinMs: 100,
    defaultPendingComponent: () => null,
    defaultErrorComponent: ErrorComponent,
    // Clean URLs on the apex domain: /alerts, /billing, /admin/*, etc.
    // The internal route tree still lives at /dashboard/* for the dashboard section.
    rewrite: {
      input: ({ url }) => rewriteInput(url),
      output: ({ url }) => rewriteOutput(url),
    },
  });

  return router;
};



