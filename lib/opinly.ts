import "server-only";
import { createOpinlyClient } from "@opinly/backend";
import { OPINLY_CACHE_TAG } from "@/lib/cache";

export { OPINLY_CACHE_TAG, PAGE_SIZE } from "@/lib/cache";

// Reads OPINLY_API_KEY from the environment and throws without it, so a
// misconfigured deploy fails at build rather than shipping a broken blog.
// `server-only` makes importing this from a Client Component a build error,
// so the key can never reach the browser.
//
// Responses go into Next's data cache under one tag. The webhook is what keeps
// content fresh; the hour-long revalidate is only a backstop for a missed
// delivery. (The docs pair `cache: 'force-cache'` with tags; a numeric
// `revalidate` implies caching, and Next warns if both are set.)
export const opinly = createOpinlyClient({
  fetch: (url, init) =>
    fetch(url, {
      ...init,
      next: { tags: [OPINLY_CACHE_TAG], revalidate: 3600 },
    }),
});
