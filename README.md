# Opinly SDK blog

A small blog that renders posts from my Opinly account through the Opinly SDK, built for Opinly's pre-interview exercise.

- **Live:** https://thomasreid-opinly-blog-six.vercel.app/blog
- **Stack:** Next.js 16 (App Router) on Vercel, `@opinly/backend` · `@opinly/next` · `@opinly/react` · `@opinly/shared` 1.10
- **Time:** about 1¼ hours of build time across two sessions, well inside the 3-hour limit ([breakdown](#time-spent))

## What it does

- **Browse and read:** a blog index, post pages, and category, tag and author archives. Pagination is cursor-based, with a "Load more" button.
- **Post pages:** cover image served through the Opinly CDN, reading time, table of contents, visible FAQs, and the "updated" date.
- **SEO:** Opinly metadata (canonical URL, Open Graph), `BlogPosting` / `FAQPage` / `BreadcrumbList` JSON-LD, sitemap, RSS feed, and robots.txt.
- **Instant updates:** a signed webhook from Opinly invalidates exactly what changed. Pages stay static and cached until then.
- **Draft preview:** Vercel preview deployments show unpublished posts. Production never does.
- **Quality:** 25 tests, plus lint, type check and tests in GitHub Actions on every push and PR.

## Running it

Requires Node 22+ and pnpm 9.

```bash
pnpm install
cp .env.example .env.local   # then add your OPINLY_API_KEY
pnpm dev                     # http://localhost:3000 (redirects to /blog)
```

| Command | What it does |
|---|---|
| `pnpm test` | Vitest suite (about 1 s, no network) |
| `pnpm typecheck` | Generates Next route types, then `tsc --noEmit` |
| `pnpm lint` | ESLint |
| `pnpm build && pnpm start` | Production build. Prerenders every route from the live API, so it needs the key |

| Env var | Where | Purpose |
|---|---|---|
| `OPINLY_API_KEY` | all | Server-side only. The build fails without it, on purpose |
| `OPINLY_WEBHOOK_SIGNING_SECRET` | production, preview | Verifies Opinly's Svix-signed webhooks |
| `OPINLY_SHOW_DRAFT` | **preview only** | `true` shows unpublished posts. The build refuses it on production |
| `ALLOW_INDEXING` | optional | `true` lets search engines index the site. The default is `noindex` |

The site URL isn't an env var. It comes from Vercel's `VERCEL_PROJECT_PRODUCTION_URL`, so canonical URLs always point at production, including on preview deployments.

## How it works

```mermaid
sequenceDiagram
    participant E as Editor (Opinly)
    participant O as Opinly API + Svix
    participant W as /api/opinly (webhook)
    participant N as Next.js on Vercel
    participant V as Visitor
    V->>N: GET /blog/my-post
    N-->>V: static HTML from the edge cache
    E->>O: publish an edit
    O->>W: content.routes-changed (signed)
    W->>W: verify Svix signature
    W->>N: revalidateTag('opinly', {expire:0}) + revalidatePath(changed paths)
    V->>N: GET /blog/my-post
    N->>O: refetch (tagged, cached)
    N-->>V: fresh HTML, cached again
```

| File | Responsibility |
|---|---|
| `lib/opinly.ts` | The SDK client. It's `server-only`, so the key can't reach a browser bundle. Every fetch is tagged `opinly` and cached |
| `lib/blog-routes.ts` | Pure functions: URL segments to route type, and webhook changes to paths to revalidate. Both use the config's prefixes |
| `app/blog/[[...slug]]/page.tsx` | One catch-all route: load, render, `generateMetadata`, and `generateStaticParams` from `opinly.routes()` |
| `app/api/opinly/route.ts` | Webhook: verify, drop the data cache, revalidate changed pages |
| `app/api/posts/route.ts` | The "Load more" endpoint. A validated proxy, so the browser never needs the key |
| `app/sitemap.ts`, `app/blog/rss.xml/route.ts`, `app/robots.ts` | Discovery |
| `components/` | Post card, feed (the only client component), post article |

The "backend" is the Next.js server: Server Components fetch from Opinly, and route handlers serve the webhook and pagination. A separate API service would add a network hop and a second deploy target with no benefit at this scale.

## Decisions and trade-offs

1. **Static pages, refreshed by webhook, with time-based expiry as a backstop.** Pages are prerendered and served from Vercel's edge cache. When content changes, Opinly's webhook drops the tagged data cache (`revalidateTag`, which works for static and dynamic routes) and the affected rendered pages (`revalidatePath`). A one-hour `revalidate` covers any missed delivery. The cost is a secret to manage and a public endpoint, which is signature-verified and protected against replays by Svix's timestamp check. Revalidation is idempotent, so duplicate or out-of-order deliveries are harmless.
2. **Any change refreshes the listings too.** A post edit can change a title shown on the index. Refreshing the index, feed and sitemap every time is cheaper than reasoning about which edits are "structural".
3. **Cache Components are turned off.** `create-next-app` 16.4 enables them by default, but the SDK's documented integration uses the classic fetch cache (`force-cache` plus tags). I followed the documented path rather than mixing models. Migrating to `'use cache'` plus `cacheTag` is listed under "With more time".
4. **Routing logic separate from fetching.** `parseBlogSlug` and `pathsToRevalidate` are pure and unit-tested. Both take prefixes from config, so custom `categoryPrefix` and similar settings can't drift. The docs' webhook example hardcodes them.
5. **"Load more" rather than numbered pages.** The API's cursors are opaque, so "page 4" would mean walking three cursors. The first page is static and crawlable. Older posts load through `/api/posts`, and every post is still in the sitemap and RSS for crawlers. The trade-off: there's no deep link to page 2, and it doesn't work without JavaScript.
6. **Failure modes are chosen deliberately.** A missing API key **fails the build**, because shipping a broken blog is worse. An Opinly outage during the build **doesn't**: `generateStaticParams` falls back to on-demand rendering, so unrelated deploys aren't blocked. `/api/posts` validates its input and returns a generic 502 rather than the upstream error.
7. **Search indexing is off by default.** A throwaway demo shouldn't compete in search results. All the SEO is wired up, but an `X-Robots-Tag: noindex` header is sent unless `ALLOW_INDEXING=true`. I used a header so it also covers the feed and sitemap and can't be overridden by page metadata. robots.txt still allows crawling, otherwise crawlers would never see the `noindex`.
8. **Drafts are controlled by environment, not code paths.** `OPINLY_SHOW_DRAFT=true` is set only in Vercel's Preview environment, and preview URLs sit behind Vercel's deployment protection. A build-time guard throws if it's ever set on production, and previews show a banner.
9. **Plain `<img>` through the CDN rewrite.** Images arrive as WebP from Opinly's CDN via the `/images` rewrite. I didn't use `next/image`, to save time, which means no responsive `srcset`. That's listed below.
10. **FAQs are rendered visibly, not only in JSON-LD,** because FAQ structured data is meant to match content on the page.

## How I verified it

- **Every route, locally and live:** status codes (including 404s for unknown and too-deep paths), the redirect, canonical and Open Graph URLs, which JSON-LD types are present, the image rewrite, and bad `/api/posts` input.
- **Webhook end to end:** I published an edit in Opinly. The Svix delivery log showed `200` with `{"revalidated": ["/blog", "/blog/rss.xml", "/sitemap.xml", "/blog/llm-visibility"]}`, and the live page updated. That real payload is now the test fixture.
- **Tests that can fail:** the webhook tests sign requests with real Svix signatures. To check they catch regressions, I planted the bug the docs warn about (`'max'` instead of `{ expire: 0 }`) and confirmed the suite failed.
- **CI** runs lint, type check and tests on every push. It doesn't run `next build`, because that prerenders from the live API and needs the key. Vercel builds every push and PR with the key, so a broken build still never reaches production.

## SDK feedback

Most severe first. The spec invites notes on SDK problems, and these are the ones I hit or confirmed:

1. **The webhook example breaks with the current `svix` (v2).** `wh.verify()` now returns `undefined` and only throws on a bad signature. The docs' `evt = wh.verify(...)` followed by `evt.type` throws on every delivery. I confirmed this at runtime. Fix: verify, then `JSON.parse` the raw body, or pin `svix@1` in the docs.
2. **The blog address is easy to get silently wrong.** Onboarding stored my marketing website (`opinly.ai/blog`) as the blog address. The address the SDK reports only fills an empty value and never replaces a stored one, so the real blog was ignored until I corrected it under Settings → Content → Integration. A dashboard warning when the reported and stored addresses differ would catch this.
3. **No mention of Cache Components,** which a fresh `create-next-app` now enables. A new customer starting today is immediately off the documented path.
4. **Contradictory freshness guidance.** The route example sets `revalidate = 3600`, while "Keep content fresh" says routes use `revalidate: false`.
5. **The webhook example hardcodes `/category/`, `/authors/`, `/tag/` and omits the RSS feed,** even though `@opinly/shared` ships config-aware `postPath`, `categoryPath`, `tagPath` and `authorPath`.
6. **The method table omits `posts({ tag })`,** which the types and API support.
7. **Inconsistent field names across shapes:** `image.alt` (list) vs `titleFile.altText` (full post), category `title` vs `name`, and the docs say tags have `count` where the API returns `postCount`.
8. **A stale JSDoc:** `generateOpinlyMetadata` refers to `opinly.lookup(slug)`, which doesn't exist.

## With more time

- **Analytics pixel:** Opinly's setup prompt suggests it. It sets no cookies, but it does store a visitor ID in localStorage, so I'd agree a consent approach under PECR/GDPR first. I'd also track one real conversion rather than "as much signal as possible".
- **Live draft preview.** Preview deployments cache content the same way production does, and the webhook only targets production. A preview therefore shows drafts as they were at build time, and later edits can take up to an hour to appear. The fix is to make the client use `no-store` and render each request on demand whenever `OPINLY_SHOW_DRAFT` is on.
- **`next/image` for post images** via the renderer's `components` prop, with `cdn.opinly.ai` as a remote pattern, for responsive sizes.
- **A post-deploy Playwright smoke test** against the preview URL, plus alerting on failed webhook deliveries.
- **Cache Components migration** (`'use cache'`, `cacheTag('opinly')`, `cacheLife`), once the SDK documents it.
- **Rate limiting** on `/api/posts` (a Vercel firewall rule), a custom domain, and a Lighthouse and accessibility pass.
- **Search:** the API has no search endpoint, so this would need a build-time index or API support.

## Time spent

About **1 hour 15 minutes** of build time against the 3-hour limit. The commit timestamps show the timeline.

| Session | Work | Time |
|---|---|---|
| 30 Nov, 21:20–22:00 | Read the SDK docs and types, set up the project, built the listing, post and archive pages, deployed to Vercel, fixed the production URL, and added the webhook, RSS, sitemap and robots | ~40 min |
| 1 Dec, 19:00–19:35 | Tested the webhook end to end with a real publish, then added tests, CI, draft preview and this README | ~35 min |

Not counted: creating the Opinly account and onboarding, and waiting for access to be granted.

## How I worked with AI

I used **Claude Code** in the terminal as a pair programmer, working in the repo. The split:

- **I set the direction and owned the platform side.** I decided the scope (go beyond the baseline, but stay inside the 3-hour box), set up the Opinly workspace and content, created the API key and webhook endpoint, ran the GitHub and Vercel setup and environment configuration, chose to keep the repo private while building, and questioned constraints such as whether a `vercel.app` host was acceptable.
- **Claude wrote most of the code,** in small phases, with a commit per phase. I reviewed each phase before moving on.
- **Docs first, then types.** Before any code, we read Opinly's full docs (`llms-full.txt`) and the installed type definitions. Where they disagreed, the types won. That's how several items in the SDK feedback surfaced. We used Opinly's own "AI setup prompt" as a reference rather than a script, and departed from it where it didn't fit (the analytics instructions, for example).
- **Secrets stayed out of the AI session.** I put the API key and webhook secret into `.env.local` and Vercel myself. Claude checked the configuration with scripts that print only yes/no answers and lengths.

**How I checked the output:** type check, lint and build at every step; curl smoke tests against local and live; the real publish-to-webhook test in the Opinly delivery log; and the deliberate bug that confirmed the tests can fail.

**Where it went wrong, and how we caught it:**
- The first deploy assumed Vercel would assign `thomasreid-opinly-blog.vercel.app`. Vercel added a `-six` suffix, so canonical URLs pointed at a domain that didn't exist. The live smoke test caught it, and `siteUrl` now comes from Vercel's production-URL variable instead of being hardcoded.
- Following the docs' webhook pattern produced a type error. Rather than casting it away, we checked at runtime and found the `svix` v2 behaviour change (SDK feedback item 1).
- Automated polling of the live site tripped Vercel's firewall. We verified through Opinly's delivery logs instead, which also confirmed that real webhook traffic isn't affected.
