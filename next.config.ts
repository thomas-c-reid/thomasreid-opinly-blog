import type { NextConfig } from "next";
import { withOpinlyConfig } from "@opinly/next";

// Cache Components (create-next-app's default since 16.x) is deliberately off:
// the Opinly SDK's documented integration relies on the fetch data cache
// (`force-cache` + tags) invalidated by webhook. See README → Decisions.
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
  // Production URL in every environment, so canonical URLs and the address
  // Opinly records never point at localhost or a preview deployment.
  siteUrl: "https://thomasreid-opinly-blog.vercel.app",
})(nextConfig);
