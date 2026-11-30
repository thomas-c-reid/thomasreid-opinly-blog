"use client";

import { useState } from "react";
import type { Post, PostList } from "@opinly/backend";
import { PostCard } from "@/components/post-card";

export type FeedFilter = { category?: string; tag?: string; author?: string };

/**
 * The first page is server-rendered (static, crawlable); "Load more" pages
 * through the API's opaque cursor via our own /api/posts route, so the
 * Opinly key stays on the server. Every post is also in the sitemap and RSS,
 * so crawlers don't depend on this button.
 */
export function PostFeed({ initial, filter = {} }: { initial: PostList; filter?: FeedFilter }) {
  const [posts, setPosts] = useState<Post[]>(initial.data);
  const [cursor, setCursor] = useState(initial.has_more ? initial.next_cursor : null);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");

  async function loadMore() {
    if (!cursor) return;
    setStatus("loading");
    try {
      const params = new URLSearchParams({ cursor });
      for (const [key, value] of Object.entries(filter)) if (value) params.set(key, value);

      const res = await fetch(`/api/posts?${params}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const page: PostList = await res.json();

      setPosts((prev) => {
        const seen = new Set(prev.map((p) => p.slug));
        return [...prev, ...page.data.filter((p) => !seen.has(p.slug))];
      });
      setCursor(page.has_more ? page.next_cursor : null);
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  }

  if (posts.length === 0) {
    return <p className="text-neutral-500">No posts published yet.</p>;
  }

  return (
    <div className="flex flex-col gap-10">
      <div className="grid gap-10 sm:grid-cols-2">
        {posts.map((post) => (
          <PostCard key={post.slug} post={post} />
        ))}
      </div>
      {cursor ? (
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={loadMore}
            disabled={status === "loading"}
            className="rounded-full border border-neutral-300 px-5 py-2 text-sm font-medium hover:bg-neutral-100 disabled:opacity-50 dark:border-neutral-700 dark:hover:bg-neutral-900"
          >
            {status === "loading" ? "Loading…" : "Load more posts"}
          </button>
          {status === "error" ? (
            <p role="alert" className="text-sm text-red-600">
              Couldn&apos;t load more posts. Try again.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
