import type { NextConfig } from "next";
import { withOpinlyConfig } from "@opinly/next";

// Cache Components (create-next-app's default since 16.x) is deliberately off:
// the Opinly SDK's documented integration relies on the fetch data cache
// (`force-cache` + tags) invalidated by webhook. See README → Decisions.
// Canonical URLs and the address Opinly records must always be production.
// Vercel sets VERCEL_PROJECT_PRODUCTION_URL on every build, previews included
// (and it follows a custom domain if one is added); locally we use the same.
const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "https://thomasreid-opinly-blog-six.vercel.app";

// Draft preview: OPINLY_SHOW_DRAFT=true is set only in Vercel's Preview
// environment, so branch deploys show unpublished posts (behind Vercel's
// deployment protection). Fail the build rather than leak drafts to production.
if (process.env.VERCEL_ENV === "production" && process.env.OPINLY_SHOW_DRAFT === "true") {
  throw new Error("OPINLY_SHOW_DRAFT must never be enabled on production: it publishes every draft.");
}

const nextConfig: NextConfig = {
  // The site is only a blog; a real customer's homepage would live here.
  async redirects() {
    return [{ source: "/", destination: "/blog", permanent: false }];
  },
  // A throwaway demo shouldn't compete in search results. SEO is fully wired
  // (metadata, JSON-LD, sitemap); set ALLOW_INDEXING=true to go live. A header
  // rather than a meta tag, so it also covers the feed and sitemap and can't be
  // overridden by page metadata. (Vercel already noindexes preview URLs.)
  async headers() {
    if (process.env.ALLOW_INDEXING === "true") return [];
    return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withOpinlyConfig({
  blogPath: "/blog",
  imagesPath: "/images",
  companyName: "Thomas Reid – Opinly SDK demo",
  // Public: it appears in every image URL, so it's safe to commit.
  cdnNamespace: "EamzreufDJ107FdVL6HMe",
  siteUrl,
})(nextConfig);
