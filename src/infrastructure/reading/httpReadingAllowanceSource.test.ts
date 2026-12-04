import { describe, expect, it } from "vitest";
import { HttpReadingAllowanceSource } from "@/infrastructure/reading/httpReadingAllowanceSource";

const ENDPOINT = "/tarot/api/v1/reading-allowance";

function sourceAnswering(status: number, body: unknown) {
  const calls: { input: string; init: RequestInit }[] = [];
  const source = new HttpReadingAllowanceSource({
    endpoint: ENDPOINT,
    fetch: async (input, init) => {
      calls.push({ input, init });
      return { status, json: async () => body };
    },
  });
  return { source, calls };
}

describe("HttpReadingAllowanceSource", () => {
  it("reads the allowance from the endpoint, never from a cache", async () => {
    const { source, calls } = sourceAnswering(200, {
      allowance: { limit: 5, remaining: 2 },
    });
    expect(await source.current()).toEqual({ limit: 5, remaining: 2 });
    expect(calls[0]?.input).toBe(ENDPOINT);
    expect(calls[0]?.init).toMatchObject({ method: "GET", cache: "no-store" });
  });

  it("shows no count when the endpoint refuses or answers nonsense", async () => {
    expect(
      await sourceAnswering(503, { reason: "unavailable" }).source.current(),
    ).toBeUndefined();
    expect(
      await sourceAnswering(200, {
        allowance: { limit: 5, remaining: 9 },
      }).source.current(),
    ).toBeUndefined();
  });

  it("shows no count when the endpoint cannot be reached", async () => {
    const source = new HttpReadingAllowanceSource({
      endpoint: ENDPOINT,
      fetch: async () => {
        throw new TypeError("offline");
      },
    });
    expect(await source.current()).toBeUndefined();
  });
});
