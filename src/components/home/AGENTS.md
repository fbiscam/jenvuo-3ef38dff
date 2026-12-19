# Home components

- The homepage (`src/routes/index.tsx`) renders `SourceHome.tsx` with the shared `src/components/site/` primitives: source-inspired XVF typography, HeroWave, platform/model logos, four real Jenvu product cards, pinned Latest news, verified model facts, About/API cards and current sign-in/support actions. Never import source-company claims, customer counts, unsupported models or profit promises.
- Latest news comes from the loader (`home-articles.ts`, pinned to `HOME_ARTICLE_SLUGS` so generated posts never replace it). Keep real article titles, dates and links; artwork is decorative and must respect reduced motion.
- Older section files in this folder are kept unused for quick rollback. `HomeMetricsBar.tsx` is not on the homepage; any stats must be checkable facts (no profit or win-rate claims).
