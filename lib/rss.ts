import { escapeHtml, type RssItem } from "@opinly/shared";

type Channel = { title: string; description: string; link: string; feedUrl: string };

/** RSS 2.0 document for a list of absolute-URL items (see `buildRssItems`). */
export function buildRssXml(channel: Channel, items: RssItem[]): string {
  const entries = items
    .map(
      (item) => `
    <item>
      <title>${escapeHtml(item.title)}</title>
      <link>${escapeHtml(item.url)}</link>
      <guid isPermaLink="true">${escapeHtml(item.url)}</guid>
      <pubDate>${new Date(item.date).toUTCString()}</pubDate>${
        item.description ? `\n      <description>${escapeHtml(item.description)}</description>` : ""
      }
    </item>`,
    )
    .join("");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeHtml(channel.title)}</title>
    <link>${escapeHtml(channel.link)}</link>
    <description>${escapeHtml(channel.description)}</description>
    <language>en-GB</language>
    <atom:link href="${escapeHtml(channel.feedUrl)}" rel="self" type="application/rss+xml"/>${entries}
  </channel>
</rss>
`;
}
