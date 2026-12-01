import { randomBytes } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { Webhook } from "svix";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/opinly/route";
import realDelivery from "./fixtures/routes-changed.json";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));

const SECRET = `whsec_${randomBytes(24).toString("base64")}`;

function signedRequest(
  body: unknown,
  { secret = SECRET, timestamp = new Date(), tamper }: { secret?: string; timestamp?: Date; tamper?: string } = {},
) {
  const payload = JSON.stringify(body);
  const id = "msg_test";
  return new Request("https://blog.test/api/opinly", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "svix-id": id,
      "svix-timestamp": String(Math.floor(timestamp.getTime() / 1000)),
      "svix-signature": new Webhook(secret).sign(id, timestamp, payload),
    },
    body: tamper ?? payload,
  });
}

beforeEach(() => {
  process.env.OPINLY_WEBHOOK_SIGNING_SECRET = SECRET;
  vi.clearAllMocks();
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  delete process.env.OPINLY_WEBHOOK_SIGNING_SECRET;
});

describe("POST /api/opinly", () => {
  it("drops the data cache and revalidates changed paths for a real delivery", async () => {
    const res = await POST(signedRequest(realDelivery));

    expect(res.status).toBe(200);
    expect(revalidateTag).toHaveBeenCalledExactlyOnceWith("opinly", { expire: 0 });
    const expected = ["/blog", "/blog/rss.xml", "/sitemap.xml", "/blog/llm-visibility"];
    expect(vi.mocked(revalidatePath).mock.calls.map(([path]) => path)).toEqual(expected);
    expect(await res.json()).toEqual({ revalidated: expected });
  });

  it("acknowledges the legacy paths-invalidated event without revalidating", async () => {
    const res = await POST(signedRequest({ type: "content.paths-invalidated", data: { paths: ["/x"] } }));

    expect(res.status).toBe(200);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it.each([
    ["a tampered body", () => signedRequest(realDelivery, { tamper: '{"type":"content.routes-changed","data":{"changed":[]}}' })],
    ["the wrong secret", () => signedRequest(realDelivery, { secret: `whsec_${randomBytes(24).toString("base64")}` })],
    ["a replayed (stale) timestamp", () => signedRequest(realDelivery, { timestamp: new Date(Date.now() - 10 * 60_000) })],
    ["no signature headers", () => new Request("https://blog.test/api/opinly", { method: "POST", body: "{}" })],
  ])("rejects %s with 400 and touches no cache", async (_, makeRequest) => {
    const res = await POST(makeRequest());

    expect(res.status).toBe(400);
    expect(revalidateTag).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("fails loudly with 500 when the signing secret isn't configured", async () => {
    delete process.env.OPINLY_WEBHOOK_SIGNING_SECRET;
    const res = await POST(signedRequest(realDelivery));

    expect(res.status).toBe(500);
    expect(revalidateTag).not.toHaveBeenCalled();
  });
});
