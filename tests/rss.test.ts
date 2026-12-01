import { describe, expect, it } from "vitest";
import { buildRssXml } from "@/lib/rss";

const channel = {
  title: "Tom & Jerry's blog",
  description: "Posts",
  link: "https://blog.test/blog",
  feedUrl: "https://blog.test/blog/rss.xml",
};

describe("buildRssXml", () => {
  const xml = buildRssXml(channel, [
    {
      title: 'Is <ChatGPT> "ignoring" you & your brand?',
      url: "https://blog.test/blog/llm-visibility",
      date: "2026-12-01T19:04:18.688Z",
      description: "A weekly check",
    },
    { title: "No description", url: "https://blog.test/blog/other", date: "2026-11-30T09:00:00.000Z" },
  ]);

  it("escapes markup in titles so the feed stays well-formed", () => {
    expect(xml).toContain("<title>Tom &amp; Jerry&#39;s blog</title>");
    expect(xml).toContain("<title>Is &lt;ChatGPT&gt; &quot;ignoring&quot; you &amp; your brand?</title>");
    expect(xml).not.toContain("<ChatGPT>");
  });

  it("writes one item per post with an RFC 822 pubDate and permalink guid", () => {
    expect(xml.match(/<item>/g)).toHaveLength(2);
    expect(xml).toContain("<pubDate>Tue, 01 Dec 2026 19:04:18 GMT</pubDate>");
    expect(xml).toContain('<guid isPermaLink="true">https://blog.test/blog/llm-visibility</guid>');
  });

  it("omits the description element when a post has none", () => {
    expect(xml.match(/<description>/g)).toHaveLength(2); // channel + first item only
  });

  it("declares its own feed URL for readers", () => {
    expect(xml).toContain('<atom:link href="https://blog.test/blog/rss.xml" rel="self" type="application/rss+xml"/>');
  });
});
