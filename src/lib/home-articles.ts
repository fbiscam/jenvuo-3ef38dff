import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

import { HOME_ARTICLE_SLUGS, selectHomeArticles } from "./home-article-policy";
export { HOME_ARTICLE_COUNT, HOME_ARTICLE_SLUGS } from "./home-article-policy";
export { shortTitle, HOME_TITLE_MAX_WORDS } from "./short-title";

export type HomeArticle = {
  id: string;
  title: string;
  slug: string;
  category: string | null;
  image_url: string | null;
  published_at: string;
};

export const homeArticlesQueryOptions = queryOptions({
  queryKey: ["home-articles", "pinned", ...HOME_ARTICLE_SLUGS],
  queryFn: async (): Promise<HomeArticle[]> => {
    const { data, error } = await supabase
      .from("insights")
      .select("id, title, slug, category, image_url, published_at")
      .in("slug", [...HOME_ARTICLE_SLUGS]);
    if (error) throw error;
    const rows = (data ?? []) as HomeArticle[];
    return selectHomeArticles(rows);
  },
  staleTime: 5 * 60_000,
});
