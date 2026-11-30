import { opinlyConfig } from "@opinly/next";
import { blogUrl, buildRssItems } from "@opinly/shared";
import { opinly } from "@/lib/opinly";
import { buildRssXml } from "@/lib/rss";

// Backstop only: the webhook revalidates this path on every content change.
export const revalidate = 3600;

export async function GET() {
  const records = await opinly.rss({ limit: 50 });
  const xml = buildRssXml(
    {
      title: opinlyConfig.siteName,
      description: "Posts written in Opinly, rendered with the Opinly SDK.",
      link: blogUrl(opinlyConfig),
      feedUrl: blogUrl(opinlyConfig, "rss.xml"),
    },
    buildRssItems(records, opinlyConfig),
  );

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
