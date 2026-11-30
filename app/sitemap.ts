import type { MetadataRoute } from "next";
import { opinlyConfig } from "@opinly/next";
import { buildSitemapEntries } from "@opinly/shared";
import { opinly } from "@/lib/opinly";

// Backstop only: the webhook revalidates /sitemap.xml on every content change.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // The same routes() call feeds generateStaticParams, so the sitemap and the
  // prerendered pages can't disagree.
  const routes = await opinly.routes();
  return buildSitemapEntries(routes, opinlyConfig).map((entry) => ({
    url: entry.url,
    lastModified: new Date(entry.lastModified),
  }));
}
