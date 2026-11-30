import Link from "next/link";
import type { FullPost } from "@opinly/backend";
import { OpinlyJsonLd, buildBlogPostingJsonLd, buildFaqJsonLd, opinlyConfig } from "@opinly/next";
import { OpinlyContent } from "@opinly/react";
import {
  authorPath,
  blogPath,
  blogUrl,
  buildBreadcrumbJsonLd,
  calculateReadingTime,
  categoryPath,
  categoryUrl,
  extractHeadings,
  imageUrl,
  postUrl,
  tagPath,
  type OpinlyNode,
} from "@opinly/shared";
import { formatDate } from "@/lib/format";

const renderConfig = {
  imagesPrefix: opinlyConfig.imagesPrefix,
  siteUrl: opinlyConfig.siteUrl,
  blogPrefix: opinlyConfig.blogPrefix,
  siteName: opinlyConfig.siteName,
};

export function PostArticle({ post }: { post: FullPost }) {
  const content = post.content as OpinlyNode;
  const headings = extractHeadings(content).filter((h) => h.level <= 3);
  const faqs = post.faqs ?? [];
  const wasUpdated = post.modifiedAt.slice(0, 10) !== post.firstPublishedAt.slice(0, 10);

  return (
    <article className="flex flex-col gap-8">
      <OpinlyJsonLd data={buildBlogPostingJsonLd(post)} />
      {faqs.length > 0 ? <OpinlyJsonLd data={buildFaqJsonLd(faqs)} /> : null}
      <OpinlyJsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Blog", url: blogUrl(opinlyConfig) },
          ...(post.category
            ? [{ name: post.category.name, url: categoryUrl(opinlyConfig, post.category.slug) }]
            : []),
          { name: post.title, url: postUrl(opinlyConfig, post) },
        ])}
      />

      <header className="flex flex-col gap-4">
        <nav aria-label="Breadcrumb" className="text-sm text-neutral-500">
          <Link href={blogPath(opinlyConfig)} className="hover:underline">
            ← All posts
          </Link>
        </nav>
        <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{post.title}</h1>
        <p className="flex flex-wrap items-center gap-x-2 text-sm text-neutral-500">
          {post.author ? (
            <>
              <Link href={authorPath(opinlyConfig, post.author.slug)} className="hover:underline">
                {post.author.name}
              </Link>
              <span aria-hidden="true">·</span>
            </>
          ) : null}
          <time dateTime={post.firstPublishedAt}>{formatDate(post.firstPublishedAt)}</time>
          {wasUpdated ? (
            <>
              <span aria-hidden="true">·</span>
              <span>
                Updated <time dateTime={post.modifiedAt}>{formatDate(post.modifiedAt)}</time>
              </span>
            </>
          ) : null}
          <span aria-hidden="true">·</span>
          <span>{calculateReadingTime(content)} min read</span>
          {post.category ? (
            <>
              <span aria-hidden="true">·</span>
              <Link href={categoryPath(opinlyConfig, post.category.slug)} className="hover:underline">
                {post.category.name}
              </Link>
            </>
          ) : null}
        </p>
        {post.titleFile?.fileKey ? (
          // eslint-disable-next-line @next/next/no-img-element -- Opinly CDN via rewrite; see README
          <img
            src={imageUrl(post.titleFile.fileKey, opinlyConfig)}
            alt={post.titleFile.altText ?? ""}
            fetchPriority="high"
            className="aspect-video w-full rounded-xl bg-neutral-100 object-cover dark:bg-neutral-900"
          />
        ) : null}
      </header>

      {headings.length >= 3 ? (
        <nav aria-label="Table of contents" className="rounded-lg border border-neutral-200 p-5 text-sm dark:border-neutral-800">
          <p className="mb-2 font-semibold">On this page</p>
          <ol className="flex flex-col gap-1">
            {headings.map((h) => (
              <li key={h.slug} className={h.level === 3 ? "pl-4" : undefined}>
                <a href={`#${h.slug}`} className="text-neutral-600 hover:underline dark:text-neutral-400">
                  {h.text}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      ) : null}

      <div className="prose prose-neutral max-w-none dark:prose-invert prose-headings:scroll-mt-20 prose-img:rounded-lg">
        <OpinlyContent content={content} config={renderConfig} />
      </div>

      {faqs.length > 0 ? (
        // Rendered visibly as well as in JSON-LD: FAQ structured data must match on-page content.
        <section aria-labelledby="faqs" className="flex flex-col gap-4">
          <h2 id="faqs" className="text-2xl font-bold">
            Frequently asked questions
          </h2>
          {faqs.map((faq) => (
            <details key={faq.question} className="rounded-lg border border-neutral-200 p-4 dark:border-neutral-800">
              <summary className="cursor-pointer font-medium">{faq.question}</summary>
              <p className="mt-2 text-neutral-600 dark:text-neutral-400">{faq.answer}</p>
            </details>
          ))}
        </section>
      ) : null}

      {post.tags.length > 0 ? (
        <footer className="flex flex-wrap gap-2 border-t border-neutral-200 pt-6 dark:border-neutral-800">
          {post.tags.map((tag) => (
            <Link
              key={tag.slug}
              href={tagPath(opinlyConfig, tag.slug)}
              className="rounded-full bg-neutral-100 px-3 py-1 text-sm hover:bg-neutral-200 dark:bg-neutral-900 dark:hover:bg-neutral-800"
            >
              #{tag.name}
            </Link>
          ))}
        </footer>
      ) : null}
    </article>
  );
}
