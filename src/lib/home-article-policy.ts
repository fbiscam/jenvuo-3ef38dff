/** Fixed homepage selection: generated blog posts never replace these three. */
export const HOME_ARTICLE_COUNT = 3;
export const HOME_ARTICLE_SLUGS = [
  "streaming-replies-with-the-jenvu-api",
  "build-a-gold-analysis-agent",
  "choosing-the-right-model-per-task",
] as const;
export function selectHomeArticles<T extends { slug: string }>(rows: T[]): T[] {
  return HOME_ARTICLE_SLUGS.map(slug => rows.find(row => row.slug === slug)).filter((row): row is T => !!row);
}
