import { PAGE_SIZE, opinly } from "@/lib/opinly";

const SLUG = /^[a-z0-9][a-z0-9-]{0,199}$/i;
const MAX_CURSOR_LENGTH = 1000;

/**
 * Next page of posts for the "Load more" button. A thin proxy so the browser
 * never sees the Opinly API key; upstream responses still come from the
 * tagged data cache, so repeated clicks don't hit Opinly.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const cursor = params.get("cursor");
  const filters = {
    category: params.get("category") ?? undefined,
    tag: params.get("tag") ?? undefined,
    author: params.get("author") ?? undefined,
  };

  if (!cursor || cursor.length > MAX_CURSOR_LENGTH) {
    return Response.json({ error: "A valid cursor is required" }, { status: 400 });
  }
  if (Object.values(filters).some((value) => value !== undefined && !SLUG.test(value))) {
    return Response.json({ error: "Invalid filter" }, { status: 400 });
  }

  try {
    const page = await opinly.posts({ limit: PAGE_SIZE, cursor, ...filters });
    return Response.json(page);
  } catch (error) {
    // The SDK's error includes the API problem code; log it, don't leak it.
    console.error("[api/posts] Opinly request failed:", error);
    return Response.json({ error: "Could not load posts" }, { status: 502 });
  }
}
