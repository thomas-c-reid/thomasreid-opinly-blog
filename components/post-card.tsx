import Link from "next/link";
import type { Post } from "@opinly/backend";
import { opinlyConfig } from "@opinly/next";
import { categoryPath, imageUrl, postPath } from "@opinly/shared";
import { formatDate } from "@/lib/format";

export function PostCard({ post }: { post: Post }) {
  const href = postPath(opinlyConfig, post);

  return (
    <article className="flex flex-col gap-3">
      {post.image?.fileKey ? (
        // Decorative duplicate of the title link, so it's hidden from screen readers.
        <Link href={href} tabIndex={-1} aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element -- Opinly CDN via rewrite; see README */}
          <img
            src={imageUrl(post.image.fileKey, opinlyConfig)}
            alt=""
            loading="lazy"
            className="aspect-video w-full rounded-lg bg-neutral-100 object-cover dark:bg-neutral-900"
          />
        </Link>
      ) : null}
      <div className="flex flex-wrap items-center gap-x-2 text-sm text-neutral-500">
        <time dateTime={post.firstPublishedAt}>{formatDate(post.firstPublishedAt)}</time>
        {post.category ? (
          <>
            <span aria-hidden="true">·</span>
            <Link href={categoryPath(opinlyConfig, post.category.slug)} className="hover:underline">
              {post.category.name}
            </Link>
          </>
        ) : null}
      </div>
      <h2 className="text-xl font-semibold leading-snug">
        <Link href={href} className="hover:underline">
          {post.title}
        </Link>
      </h2>
      <p className="line-clamp-3 text-neutral-600 dark:text-neutral-400">{post.description}</p>
    </article>
  );
}
