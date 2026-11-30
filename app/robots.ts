import type { MetadataRoute } from "next";
import { opinlyConfig } from "@opinly/next";

// Crawling stays allowed even while indexing is off: a crawler blocked by
// robots.txt never sees the `X-Robots-Tag: noindex` header (next.config.ts).
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${opinlyConfig.siteUrl}/sitemap.xml`,
  };
}
