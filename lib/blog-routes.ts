import type { ContentRouteChange } from "@opinly/backend";
import {
  authorPath,
  blogPath,
  categoryPath,
  postPath,
  tagPath,
  type OpinlyConfig,
} from "@opinly/shared";

/**
 * What a URL under the blog points at. Parsing is kept separate from fetching
 * so the routing rules can be unit-tested without the network.
 */
export type BlogRoute =
  | { type: "home" }
  | { type: "post"; slug: string }
  | { type: "category"; slug: string }
  | { type: "tag"; slug: string }
  | { type: "authors" }
  | { type: "author"; slug: string }
  | { type: "not-found" };

type Prefixes = Pick<OpinlyConfig, "categoryPrefix" | "tagPrefix" | "authorPrefix">;

const prefixesOf = (config: Prefixes) => ({
  category: config.categoryPrefix ?? "category",
  tag: config.tagPrefix ?? "tag",
  author: config.authorPrefix ?? "authors",
});

/**
 * Route the catch-all `[[...slug]]` segments. Taxonomy archives are prefixed
 * (`/blog/category/x`); posts are flat (`/blog/my-post`), so a single segment
 * that isn't a known prefix is a post.
 */
export function parseBlogSlug(slug: string[] | undefined, config: Prefixes): BlogRoute {
  const segments = slug ?? [];
  const prefix = prefixesOf(config);
  const [first, second, ...rest] = segments;

  if (segments.length === 0) return { type: "home" };
  if (rest.length > 0) return { type: "not-found" };

  if (first === prefix.author) {
    return second ? { type: "author", slug: second } : { type: "authors" };
  }
  if (first === prefix.category && second) return { type: "category", slug: second };
  if (first === prefix.tag && second) return { type: "tag", slug: second };

  return second === undefined ? { type: "post", slug: first } : { type: "not-found" };
}

/**
 * Rendered paths to refresh for a `content.routes-changed` webhook. Built from
 * the same config-aware helpers as our links, so custom prefixes can't drift.
 *
 * The blog index, feed and sitemap are always included: any post edit can
 * change a title or excerpt shown in a listing, and refreshing three cached
 * pages is cheaper than reasoning about which edits are "structural".
 */
export function pathsToRevalidate(changes: ContentRouteChange[], config: OpinlyConfig): string[] {
  const paths = new Set<string>([blogPath(config), blogPath(config, "rss.xml"), "/sitemap.xml"]);

  for (const change of changes) {
    switch (change.type) {
      case "post":
        paths.add(postPath(config, change));
        break;
      case "category":
        paths.add(categoryPath(config, change.slug));
        break;
      case "tag":
        paths.add(tagPath(config, change.slug));
        break;
      case "author":
        paths.add(authorPath(config, change.slug));
        paths.add(blogPath(config, prefixesOf(config).author));
        break;
      case "home":
        break;
    }
  }

  return [...paths];
}
