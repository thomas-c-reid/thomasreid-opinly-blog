import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Mirror tsconfig's "@/*" without catching scoped packages like "@opinly/...".
    alias: [{ find: /^@\//, replacement: fileURLToPath(new URL("./", import.meta.url)) }],
  },
  test: {
    environment: "node",
    // What withOpinlyConfig injects at build time; @opinly/next reads it on import.
    env: {
      OPINLY_SITE_URL: "https://blog.test",
      OPINLY_BLOG_PREFIX: "/blog",
      OPINLY_IMAGES_PREFIX: "/images",
      OPINLY_SITE_NAME: "Test Blog",
    },
  },
});
