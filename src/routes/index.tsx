import { createFileRoute } from "@tanstack/react-router";

import { SourceHome } from "@/components/home/SourceHome";
import { homeArticlesQueryOptions, type HomeArticle } from "@/lib/home-articles";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Jenvu: AI Trading Platform | Terminal, API & News" },
      {
        name: "description",
        content: "One platform. Endless market intelligence. Ask the AI, read live charts in the Terminal, follow high-impact News, check scams before you pay and connect the developer API, all in one workspace.",
      },
      { property: "og:title", content: "Jenvu: AI Trading Platform | Terminal, API & News" },
      {
        property: "og:description",
        content: "Ask the AI, read live charts in the Terminal, follow high-impact News, check scams before you pay and connect the developer API, all in one workspace.",
      },
      { property: "og:url", content: "https://jenvu.com/" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://jenvu.com/" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "Jenvu AI",
          applicationCategory: "FinanceApplication",
          operatingSystem: "Web",
          description: "AI trading platform with a live Terminal, News and a developer API.",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        }),
      },
    ],
  }),
  loader: async ({ context }) => {
    const articles = await context.queryClient
      .ensureQueryData(homeArticlesQueryOptions)
      .catch(() => [] as HomeArticle[]);
    return { articles };
  },
  errorComponent: ({ error }) => (
    <div role="alert" className="p-8 text-sm text-muted-foreground">
      {error instanceof Error ? error.message : "Something went wrong."}
    </div>
  ),
  component: HomePage,
});

function HomePage() {
  const { articles } = Route.useLoaderData();
  return <SourceHome articles={articles} />;
}
