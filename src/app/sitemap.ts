import { demoPages } from "@/data/demo-pages";
import type { MetadataRoute } from "next";
import { blogPosts, getBlogHref } from "@/data/blog-posts";
import { SITE_ORIGIN } from "@/lib/site-metadata";

export default function sitemap(): MetadataRoute.Sitemap {
  const mainRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_ORIGIN}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE_ORIGIN}/demo`, changeFrequency: "monthly", priority: 0.9 },
    ...demoPages.map(({ href }) => ({
      url: SITE_ORIGIN + href, changeFrequency: "monthly" as const, priority: 0.8,
    })),
    { url: `${SITE_ORIGIN}/blog`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_ORIGIN}/about/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_ORIGIN}/about`, changeFrequency: "yearly", priority: 0.6 },
    {
      url: `${SITE_ORIGIN}/demo/ai-hub`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
  ];

  const articleRoutes: MetadataRoute.Sitemap = blogPosts.map((post) => ({
    url: `${SITE_ORIGIN}${getBlogHref(post.slug)}`,
    lastModified: post.date,
    changeFrequency: "yearly",
    priority: 0.7,
  }));

  return [...mainRoutes, ...articleRoutes].map(entry => {
    const en = entry.url.endsWith(".html") && !entry.url.endsWith("/selfiecat.html")
      ? entry.url.replace(/\.html$/, ".en.html") : entry.url + "?lang=en";
    return { ...entry, alternates: { languages: { "zh-Hant": entry.url + "?lang=zh", en } } };
  });
}
