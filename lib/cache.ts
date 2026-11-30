/**
 * Every Opinly fetch carries this tag, so the webhook can drop them all at
 * once. Kept apart from the client so the webhook route doesn't need the API key.
 */
export const OPINLY_CACHE_TAG = "opinly";

/** Posts per page on every listing (blog home, category, tag, author). */
export const PAGE_SIZE = 12;
