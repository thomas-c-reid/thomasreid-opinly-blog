import type { Metadata, ResolvingMetadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { PostList } from "@opinly/backend";
import { generateOpinlyMetadata, opinlyConfig } from "@opinly/next";
import { authorPath, routeParams, type SeoResolved } from "@opinly/shared";
import { PostArticle } from "@/components/post-article";
import { PostFeed, type FeedFilter } from "@/components/post-feed";
import { parseBlogSlug } from "@/lib/blog-routes";
import { PAGE_SIZE, opinly } from "@/lib/opinly";

// Backstop only: the Opinly webhook revalidates changed pages immediately.
export const revalidate = 3600;

type Props = PageProps<"/blog/[[...slug]]">;

/** Fetch everything a blog URL needs. Shared by the page and generateMetadata (fetches are deduped). */
async function loadRoute(slug: string[] | undefined) {
  const route = parseBlogSlug(slug, opinlyConfig);

  switch (route.type) {
    case "home": {
      const posts = await opinly.posts({ limit: PAGE_SIZE });
      return { type: "home" as const, posts };
    }
    case "post": {
      const post = await opinly.post(route.slug);
      return post ? { type: "post" as const, post } : null;
    }
    case "category": {
      const [categories, posts] = await Promise.all([
        opinly.categories(),
        opinly.posts({ category: route.slug, limit: PAGE_SIZE }),
      ]);
      const category = categories.find((c) => c.slug === route.slug);
      return category ? { type: "category" as const, category, posts } : null;
    }
    case "tag": {
      const [tags, posts] = await Promise.all([
        opinly.tags(),
        opinly.posts({ tag: route.slug, limit: PAGE_SIZE }),
      ]);
      const tag = tags.find((t) => t.slug === route.slug);
      return tag ? { type: "tag" as const, tag, posts } : null;
    }
    case "authors": {
      const authors = await opinly.authors();
      return { type: "authors" as const, authors: authors.data };
    }
    case "author": {
      const [author, posts] = await Promise.all([
        opinly.author(route.slug),
        opinly.posts({ author: route.slug, limit: PAGE_SIZE }),
      ]);
      return author.type === "author" ? { type: "author" as const, author: author.data, posts } : null;
    }
    case "not-found":
      return null;
  }
}

type LoadedRoute = NonNullable<Awaited<ReturnType<typeof loadRoute>>>;

function toSeo(route: LoadedRoute | null): SeoResolved {
  if (!route) return { type: "not-found" };
  switch (route.type) {
    case "post":
      return { type: "post", data: route.post };
    case "category":
      return { type: "category", data: { ...route.category, name: route.category.title } };
    case "tag":
      return { type: "tag", data: route.tag };
    case "author":
      return { type: "author", data: route.author };
    default:
      return { type: route.type };
  }
}

/** Prerender every known route at build time; new posts render on first request, then cache. */
export async function generateStaticParams() {
  try {
    const routes = await opinly.routes();
    return routes.map((route) => ({ slug: routeParams(opinlyConfig, route) }));
  } catch (error) {
    // Don't let an Opinly outage block unrelated deploys: pages still render on demand.
    console.warn("[blog] Could not prerender Opinly routes:", error);
    return [];
  }
}

export async function generateMetadata(props: Props, parent: ResolvingMetadata): Promise<Metadata> {
  const { slug } = await props.params;
  return generateOpinlyMetadata(toSeo(await loadRoute(slug)), parent);
}

export default async function BlogPage(props: Props) {
  const { slug } = await props.params;
  const route = await loadRoute(slug);
  if (!route) notFound();

  switch (route.type) {
    case "post":
      return <PostArticle post={route.post} />;
    case "home":
      return <Listing title="Blog" posts={route.posts} />;
    case "category":
      return (
        <Listing
          eyebrow="Category"
          title={route.category.title}
          description={route.category.description}
          posts={route.posts}
          filter={{ category: route.category.slug }}
        />
      );
    case "tag":
      return (
        <Listing
          eyebrow="Tag"
          title={`#${route.tag.name}`}
          description={route.tag.description}
          posts={route.posts}
          filter={{ tag: route.tag.slug }}
        />
      );
    case "author":
      return (
        <Listing
          eyebrow="Author"
          title={route.author.name}
          description={route.author.bio}
          posts={route.posts}
          filter={{ author: route.author.slug }}
        />
      );
    case "authors":
      return (
        <section className="flex flex-col gap-8">
          <h1 className="text-3xl font-bold tracking-tight">Authors</h1>
          {route.authors.length === 0 ? (
            <p className="text-neutral-500">No authors yet.</p>
          ) : (
            <ul className="flex flex-col gap-4">
              {route.authors.map((author) => (
                <li key={author.slug}>
                  <Link href={authorPath(opinlyConfig, author.slug)} className="text-lg font-semibold hover:underline">
                    {author.name}
                  </Link>
                  {author.bio ? <p className="text-neutral-600 dark:text-neutral-400">{author.bio}</p> : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      );
  }
}

function Listing(props: {
  eyebrow?: string;
  title: string;
  description?: string | null;
  posts: PostList;
  filter?: FeedFilter;
}) {
  return (
    <section className="flex flex-col gap-10">
      <header className="flex flex-col gap-2">
        {props.eyebrow ? (
          <p className="text-sm font-medium uppercase tracking-wide text-neutral-500">{props.eyebrow}</p>
        ) : null}
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{props.title}</h1>
        {props.description ? <p className="text-lg text-neutral-600 dark:text-neutral-400">{props.description}</p> : null}
      </header>
      <PostFeed initial={props.posts} filter={props.filter} />
    </section>
  );
}
