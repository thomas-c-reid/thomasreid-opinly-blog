import { revalidatePath, revalidateTag } from "next/cache";
import { Webhook } from "svix";
import type { OpinlyWebhookEvent } from "@opinly/backend";
import { opinlyConfig } from "@opinly/next";
import { pathsToRevalidate } from "@/lib/blog-routes";
import { OPINLY_CACHE_TAG } from "@/lib/cache";

/**
 * Opinly webhook (delivered by Svix). Verifies the signature, then busts both
 * caches: the data cache via the tag every Opinly fetch carries, and the
 * rendered pages that changed. Svix also rejects stale timestamps, so a
 * captured request can't be replayed later.
 */
export async function POST(request: Request) {
  const secret = process.env.OPINLY_WEBHOOK_SIGNING_SECRET;
  if (!secret) {
    console.error("[opinly webhook] OPINLY_WEBHOOK_SIGNING_SECRET is not set");
    return new Response("Webhook not configured", { status: 500 });
  }

  const svixHeaders = {
    "svix-id": request.headers.get("svix-id") ?? "",
    "svix-timestamp": request.headers.get("svix-timestamp") ?? "",
    "svix-signature": request.headers.get("svix-signature") ?? "",
  };
  if (Object.values(svixHeaders).some((value) => !value)) {
    return new Response("Missing signature headers", { status: 400 });
  }

  // Verify against the raw body: re-serialised JSON would break the signature.
  const payload = await request.text();
  try {
    // svix v2's verify() throws on a bad signature and returns undefined
    // otherwise (v1 returned the parsed body, which the Opinly docs rely on).
    new Webhook(secret).verify(payload, svixHeaders);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  const event = JSON.parse(payload) as OpinlyWebhookEvent;

  // Opinly also emits the legacy `content.paths-invalidated` for each change.
  // Acknowledge anything we don't handle, or Svix will keep retrying it.
  if (event.type !== "content.routes-changed") {
    return new Response("Ignored", { status: 200 });
  }

  const { changed } = event.data;
  // `{ expire: 0 }` drops cached responses now; a named profile would keep
  // serving stale posts while revalidating in the background.
  revalidateTag(OPINLY_CACHE_TAG, { expire: 0 });
  const paths = pathsToRevalidate(changed, opinlyConfig);
  for (const path of paths) revalidatePath(path);

  console.info("[opinly webhook]", { id: svixHeaders["svix-id"], changed, paths });
  return Response.json({ revalidated: paths });
}
