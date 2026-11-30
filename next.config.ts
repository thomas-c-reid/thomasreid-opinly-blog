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

const nextConfig: NextConfig = {
  // The site is only a blog; a real customer's homepage would live here.
  async redirects() {
    return [{ source: "/", destination: "/blog", permanent: false }];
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
