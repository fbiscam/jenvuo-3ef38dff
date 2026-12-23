import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { entriesForOrigin, requestHost, sitemapOriginForHost } from "@/lib/sitemap-hosts";

const BASE_URL = "https://jenvu.com";
const BLOG_URL = "https://blogs.jenvu.com";
const SUPPORT_URL = "https://support.jenvu.com";

interface SitemapEntry {
  path: string;
  origin?: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
  lastmod?: string;
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const entries: SitemapEntry[] = [
          { path: "/", changefreq: "weekly", priority: "1.0" },
          { path: "/founding", changefreq: "daily", priority: "0.95" },
          // /app, /signal and /auth are auth-gated: they render a thin sign-in
          // shell to crawlers, which Google reports as Soft 404. Excluded on purpose.

          { path: "/download", changefreq: "weekly", priority: "0.8" },
          { path: "/models", changefreq: "weekly", priority: "0.8" },
          { path: "/pricing", changefreq: "weekly", priority: "0.9" },
          { path: "/", origin: BLOG_URL, changefreq: "daily", priority: "0.9" },
          { path: "/about", changefreq: "monthly", priority: "0.7" },
          { path: "/contact", changefreq: "monthly", priority: "0.7" },
          { path: "/docs", changefreq: "monthly", priority: "0.8" },
          { path: "/products", changefreq: "monthly", priority: "0.7" },
          { path: "/", origin: "https://status.jenvu.com", changefreq: "hourly", priority: "0.6" },
          { path: "/platform", changefreq: "monthly", priority: "0.8" },
          { path: "/scam-check", changefreq: "monthly", priority: "0.7" },
          { path: "/founder", changefreq: "monthly", priority: "0.6" },
          { path: "/llm", changefreq: "monthly", priority: "0.6" },
          { path: "/development", changefreq: "monthly", priority: "0.5" },
          { path: "/privacy", changefreq: "yearly", priority: "0.3" },
          { path: "/terms", changefreq: "yearly", priority: "0.3" },
          { path: "/disclaimer", changefreq: "yearly", priority: "0.3" },
          { path: "/cancellation", changefreq: "yearly", priority: "0.3" },
          { path: "/refund", changefreq: "yearly", priority: "0.3" },
          { path: "/killzones", changefreq: "daily", priority: "0.7" },
          { path: "/", origin: SUPPORT_URL, changefreq: "weekly", priority: "0.6" },
        ];

        // Append Help Center pages
        try {
          const { collections } = await import("@/lib/help-content");
          for (const c of collections) {
            entries.push({ path: `/${c.slug}`, origin: SUPPORT_URL, changefreq: "monthly", priority: "0.5" });
            for (const a of c.articles) {
              entries.push({
                path: `/${c.slug}/${a.slug}`,
                origin: SUPPORT_URL,
                changefreq: "monthly",
                priority: "0.5",
                lastmod: a.updatedAt,
              });
            }
          }
        } catch {
          // ignore
        }


        // Append every published insight
        try {
          const supa = createClient(
            process.env['SUPABASE_URL']!,
            process.env['SUPABASE_PUBLISHABLE_KEY']!,
            { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (input, init) => {
              const key = process.env['SUPABASE_PUBLISHABLE_KEY']!;
              const headers = new Headers(init?.headers);
              if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
              headers.set('apikey',key);
              return fetch(input,{...init,headers});
            } } },
          );
          for (let offset=0; ; offset+=1000) {
            const {data: posts,error} = await supa.from('insights').select('slug,published_at')
              .lte('published_at',new Date().toISOString()).order('published_at',{ascending:false}).order('id').range(offset,offset+999);
            if (error) throw error;
            for (const p of posts ?? []) {
              entries.push({ path:`/${p.slug}`,origin:BLOG_URL,changefreq:'weekly',priority:'0.7',
                lastmod:new Date(p.published_at).toISOString().slice(0,10) });
            }
            if (!posts || posts.length<1000) break;
          }
        } catch (error) {
          console.error('[sitemap] Could not list published articles',error);
          return new Response('Sitemap temporarily unavailable',{status:503});
        }

        const origin = sitemapOriginForHost(requestHost(request));
        const urls = entriesForOrigin(entries, origin).map((e) =>
          [
            `  <url>`,
            `    <loc>${e.origin ?? BASE_URL}${e.path}</loc>`,
            e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>` : null,
            e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
            e.priority ? `    <priority>${e.priority}</priority>` : null,
            `  </url>`,
          ]
            .filter(Boolean)
            .join("\n"),
        );

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
          ...urls,
          `</urlset>`,
        ].join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml",
            "Cache-Control": "public, max-age=1800",
          },
        });
      },
    },
  },
});
