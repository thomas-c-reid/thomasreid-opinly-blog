import { describe, expect, it } from "vitest";
import type { ContentRouteChange } from "@opinly/backend";
import type { OpinlyConfig } from "@opinly/shared";
import { parseBlogSlug, pathsToRevalidate } from "@/lib/blog-routes";
import realDelivery from "./fixtures/routes-changed.json";

const config: OpinlyConfig = {
  imagesPrefix: "/images",
  siteUrl: "https://blog.test",
  blogPrefix: "/blog",
  siteName: "Test Blog",
};

const custom: OpinlyConfig = { ...config, categoryPrefix: "topics", authorPrefix: "writers", tagPrefix: "t" };

const change = (type: ContentRouteChange["type"], slug: string): ContentRouteChange => ({
  type,
  slug,
  lastModified: "2026-12-01T00:00:00.000Z",
});

describe("parseBlogSlug", () => {
  it.each([
    [undefined, { type: "home" }],
    [[], { type: "home" }],
    [["my-post"], { type: "post", slug: "my-post" }],
    [["category", "guides"], { type: "category", slug: "guides" }],
    [["tag", "seo"], { type: "tag", slug: "seo" }],
    [["authors"], { type: "authors" }],
    [["authors", "jane"], { type: "author", slug: "jane" }],
    [["my-post", "extra"], { type: "not-found" }],
    [["category", "guides", "extra"], { type: "not-found" }],
  ])("routes %j to %j", (slug, expected) => {
    expect(parseBlogSlug(slug, config)).toEqual(expected);
  });

  it("honours custom taxonomy prefixes", () => {
    expect(parseBlogSlug(["topics", "guides"], custom)).toEqual({ type: "category", slug: "guides" });
    expect(parseBlogSlug(["writers"], custom)).toEqual({ type: "authors" });
    expect(parseBlogSlug(["t", "seo"], custom)).toEqual({ type: "tag", slug: "seo" });
    // The default prefix is no longer special, so this is an unknown two-segment path.
    expect(parseBlogSlug(["category", "guides"], custom)).toEqual({ type: "not-found" });
  });
});

describe("pathsToRevalidate", () => {
  it("maps a real Opinly delivery to the post plus the index, feed and sitemap", () => {
    const changed = realDelivery.data.changed as ContentRouteChange[];
    expect(pathsToRevalidate(changed, config)).toEqual([
      "/blog",
      "/blog/rss.xml",
      "/sitemap.xml",
      "/blog/llm-visibility",
    ]);
  });

  it("maps every entity type to its archive path", () => {
    const paths = pathsToRevalidate(
      [change("category", "guides"), change("tag", "seo"), change("author", "jane")],
      config,
    );
    expect(paths).toEqual(
      expect.arrayContaining(["/blog/category/guides", "/blog/tag/seo", "/blog/authors/jane", "/blog/authors"]),
    );
  });

  it("follows custom prefixes instead of hardcoding them", () => {
    const paths = pathsToRevalidate(
      [change("category", "guides"), change("tag", "seo"), change("author", "jane")],
      custom,
    );
    expect(paths).toEqual(
      expect.arrayContaining(["/blog/topics/guides", "/blog/t/seo", "/blog/writers/jane", "/blog/writers"]),
    );
    expect(paths.some((p) => p.includes("/category/") || p.includes("/tag/"))).toBe(false);
  });

  it("refreshes listings even when only a post changed, without duplicates", () => {
    const paths = pathsToRevalidate([change("post", "a"), change("post", "a"), change("home", "")], config);
    expect(paths).toEqual(["/blog", "/blog/rss.xml", "/sitemap.xml", "/blog/a"]);
  });
});
