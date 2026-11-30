import Link from "next/link";
import { opinlyConfig } from "@opinly/next";
import { blogPath } from "@opinly/shared";

export default function NotFound() {
  return (
    <section className="flex flex-col items-start gap-4">
      <p className="text-sm font-medium uppercase tracking-wide text-neutral-500">404</p>
      <h1 className="text-3xl font-bold tracking-tight">Page not found</h1>
      <p className="text-neutral-600 dark:text-neutral-400">
        This post may have been unpublished or moved.
      </p>
      <Link href={blogPath(opinlyConfig)} className="font-medium underline">
        Back to all posts
      </Link>
    </section>
  );
}
