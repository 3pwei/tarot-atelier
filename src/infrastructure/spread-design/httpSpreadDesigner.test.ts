import { describe, expect, it } from "vitest";
import { SAMPLE_SPREAD_DESIGN } from "@/application/testing/fakeSpreadDesigner";
import {
  HttpSpreadDesigner,
  UnavailableSpreadDesigner,
} from "@/infrastructure/spread-design/httpSpreadDesigner";
import type { Fetch } from "@/infrastructure/reading/httpReadingProvider";

function answering(status: number, body: unknown) {
  const sent: { input: string; init: RequestInit }[] = [];
  const fetch: Fetch = async (input, init) => {
    sent.push({ input, init });
    return { status, json: async () => body };
  };
  return { fetch, sent };
}

const designerWith = (fetch: Fetch) =>
  new HttpSpreadDesigner({
    endpoint: "/tarot/api/v1/spread-designs",
    timeoutMs: 1_000,
    fetch,
  });

describe("HttpSpreadDesigner", () => {
  it("posts the situation and returns the design", async () => {
    const { fetch, sent } = answering(200, { design: SAMPLE_SPREAD_DESIGN });
    expect(await designerWith(fetch).design("換工作")).toEqual({
      ok: true,
      design: SAMPLE_SPREAD_DESIGN,
    });
    expect(sent[0]?.input).toBe("/tarot/api/v1/spread-designs");
    expect(sent[0]?.init.method).toBe("POST");
    expect(JSON.parse(String(sent[0]?.init.body))).toEqual({
      situation: "換工作",
    });
  });

  it("passes on the server's reason", async () => {
    const { fetch } = answering(429, { reason: "visitor-limit" });
    expect(await designerWith(fetch).design("換工作")).toEqual({
      ok: false,
      reason: "visitor-limit",
    });
  });

  it("is unavailable when the answer is not one it knows", async () => {
    for (const [status, body] of [
      [200, { design: { shape: "spiral" } }],
      [500, "oops"],
      [400, { error: "invalid-request" }],
    ] as const) {
      const { fetch } = answering(status, body);
      expect(await designerWith(fetch).design("換工作")).toEqual({
        ok: false,
        reason: "unavailable",
      });
    }
  });

  it("is unavailable when the endpoint cannot be reached", async () => {
    const fetch: Fetch = () => Promise.reject(new TypeError("offline"));
    expect(await designerWith(fetch).design("換工作")).toEqual({
      ok: false,
      reason: "unavailable",
    });
  });

  it("rejects only when the caller cancels", async () => {
    const controller = new AbortController();
    const fetch: Fetch = () => {
      controller.abort();
      return Promise.reject(new DOMException("aborted", "AbortError"));
    };
    await expect(
      designerWith(fetch).design("換工作", controller.signal),
    ).rejects.toThrow();
  });
});

describe("UnavailableSpreadDesigner", () => {
  it("always says it is unavailable", async () => {
    expect(await new UnavailableSpreadDesigner().design()).toEqual({
      ok: false,
      reason: "unavailable",
    });
  });
});
