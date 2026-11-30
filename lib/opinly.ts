import "server-only";
import { createOpinlyClient } from "@opinly/backend";

/** Every Opinly fetch carries this tag, so the webhook can drop them all at once. */
export const OPINLY_CACHE_TAG = "opinly";

/** Posts per page on every listing (blog home, category, tag, author). */
export const PAGE_SIZE = 12;

// Reads OPINLY_API_KEY from the environment. `server-only` makes importing this
// from a Client Component a build error, so the key can never reach the browser.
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
