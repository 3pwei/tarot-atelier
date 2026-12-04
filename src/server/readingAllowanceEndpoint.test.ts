// @vitest-environment node
import { describe, expect, it } from "vitest";
import { validRequest } from "@/application/reading/testing/readingDoubles";
import { readingAllowanceResponseSchema } from "@/application/reading/readingsApi";
import {
  draftFor,
  fakeWorkersAi,
} from "@/infrastructure/reading/ai/testing/aiDoubles";
import { sqliteD1 } from "@/infrastructure/reading/usage/testing/sqliteD1";
import { handleReadingAllowanceRequest } from "@/server/readingAllowanceEndpoint";
import { handleReadingsRequest } from "@/server/readingsEndpoint";
import { standardRegistry } from "@/domain/reading/testing/readingFixtures";

const ORIGIN = "https://games.example";
const NOW = () => new Date("2026-11-07T10:00:00Z");

function setUp(answer: () => Promise<unknown>) {
  const logs: Record<string, unknown>[] = [];
  const { ai } = fakeWorkersAi(answer);
  const env = {
    AI: ai,
    USAGE_DB: sqliteD1(),
    VISITOR_SALT: "a-long-random-secret-for-the-tests!",
    VISITOR_DAILY_AI_READINGS: "3",
  };
  const headers = { "cf-connecting-ip": "203.0.113.7" };
  const allowance = async () => {
    const response = await handleReadingAllowanceRequest(
      new Request(`${ORIGIN}/tarot/api/v1/reading-allowance`, { headers }),
      env,
      { now: NOW, log: (event) => logs.push({ ...event }) },
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    return readingAllowanceResponseSchema.parse(await response.json())
      .allowance;
  };
  const read = () =>
    handleReadingsRequest(
      new Request(`${ORIGIN}/tarot/api/v1/readings`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: ORIGIN,
          ...headers,
        },
        body: JSON.stringify(validRequest),
      }),
      env,
      {
        registry: standardRegistry,
        now: NOW,
        clock: () => 0,
        log: (event) => logs.push({ ...event }),
      },
    );
  return { allowance, read, logs };
}

describe("handleReadingAllowanceRequest", () => {
  it("starts a visitor's day with every free reading", async () => {
    const { allowance } = setUp(async () => ({ response: "" }));
    expect(await allowance()).toEqual({ limit: 3, remaining: 3 });
  });

  it("counts down with each reading served, and reading it counts nothing", async () => {
    const { allowance, read } = setUp(async () => ({
      response: draftFor(validRequest),
    }));
    expect((await read()).status).toBe(200);
    expect(await allowance()).toEqual({ limit: 3, remaining: 2 });
    expect(await allowance()).toEqual({ limit: 3, remaining: 2 });
  });

  it("keeps the reading when the AI fails", async () => {
    const { allowance, read } = setUp(async () => {
      throw new Error("model down");
    });
    expect((await read()).status).toBe(503);
    expect(await allowance()).toEqual({ limit: 3, remaining: 3 });
  });

  it("answers 503 and says what to fix when the project is misconfigured", async () => {
    const logs: Record<string, unknown>[] = [];
    const response = await handleReadingAllowanceRequest(
      new Request(`${ORIGIN}/tarot/api/v1/reading-allowance`),
      {},
      { now: NOW, log: (event) => logs.push({ ...event }) },
    );
    expect(response.status).toBe(503);
    expect(logs[0]?.event).toBe("reading-allowance.misconfigured");
  });
});
