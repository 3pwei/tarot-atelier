// @vitest-environment node
import { describe, expect, it } from "vitest";
import { spreadDesignsSuccessSchema } from "@/application/spread-design/spreadDesignsApi";
import { SAMPLE_SPREAD_DESIGN } from "@/application/testing/fakeSpreadDesigner";
import { fakeWorkersAi } from "@/infrastructure/reading/ai/testing/aiDoubles";
import { sqliteD1 } from "@/infrastructure/reading/usage/testing/sqliteD1";
import { handleSpreadDesignsRequest } from "@/server/spreadDesignsEndpoint";

const ORIGIN = "https://games.example";
const ENDPOINT = `${ORIGIN}/tarot/api/v1/spread-designs`;
const SITUATION =
  "我在公司五年了，有新創找我，薪水高但不穩定，家人希望我留下。";

function setUp(
  answers: readonly unknown[] = [
    {
      response: JSON.stringify(SAMPLE_SPREAD_DESIGN),
      usage: { prompt_tokens: 1_400, completion_tokens: 500 },
    },
  ],
  overrides: Record<string, unknown> = {},
) {
  const logs: Record<string, unknown>[] = [];
  const db = sqliteD1();
  let next = 0;
  const { ai, calls } = fakeWorkersAi(async () => {
    const answer = answers[Math.min(next, answers.length - 1)];
    next += 1;
    if (answer instanceof Error) throw answer;
    return answer;
  });
  const env = {
    AI: ai,
    USAGE_DB: db,
    VISITOR_SALT: "a-long-random-secret-for-the-tests!",
    VISITOR_DAILY_SPREAD_DESIGNS: "2",
    ...overrides,
  };
  const call = (
    body: unknown = { situation: SITUATION },
    headers: Record<string, string> = {},
  ) =>
    handleSpreadDesignsRequest(
      new Request(ENDPOINT, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: ORIGIN,
          "cf-connecting-ip": "203.0.113.7",
          ...headers,
        },
        body: typeof body === "string" ? body : JSON.stringify(body),
      }),
      env,
      {
        now: () => new Date("2026-12-03T10:00:00Z"),
        clock: () => 0,
        log: (event) => logs.push({ ...event }),
      },
    );
  return { call, logs, calls, db };
}

describe("handleSpreadDesignsRequest", () => {
  it("answers a situation with a checked design", async () => {
    const { call, calls } = setUp();
    const response = await call();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(spreadDesignsSuccessSchema.parse(await response.json())).toEqual({
      design: SAMPLE_SPREAD_DESIGN,
    });
    expect(calls[0]?.inputs).toMatchObject({
      max_tokens: 1_800,
      chat_template_kwargs: { enable_thinking: false },
    });
  });

  it("limits each visitor's designs per day, apart from their readings", async () => {
    const { call, db } = setUp();
    expect((await call()).status).toBe(200);
    expect((await call()).status).toBe(200);
    const third = await call();
    expect(third.status).toBe(429);
    expect(await third.json()).toEqual({ reason: "visitor-limit" });
    const rows = db.sqlite
      .prepare("SELECT subject FROM reading_usage ORDER BY subject")
      .all() as { subject: string }[];
    expect(
      rows.every(({ subject }) => subject.startsWith("spread-design:")),
    ).toBe(true);
  });

  it("asks the model once more when its first design breaks the rules", async () => {
    const { call, calls, logs } = setUp([
      { response: JSON.stringify({ ...SAMPLE_SPREAD_DESIGN, shape: "cross" }) },
      { response: JSON.stringify(SAMPLE_SPREAD_DESIGN) },
    ]);
    expect((await call()).status).toBe(200);
    expect(calls).toHaveLength(2);
    expect(logs).toContainEqual({
      event: "spread-design.rejected-attempt",
      attempt: 1,
      problem: "design-rules",
    });
  });

  it("answers 503 when no attempt makes a usable design", async () => {
    const { call, calls } = setUp([{ response: "不是 JSON" }]);
    const response = await call();
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ reason: "unavailable" });
    expect(calls).toHaveLength(2);
  });

  it("refuses other sites, oversized bodies and invalid situations", async () => {
    const { call, calls } = setUp();
    expect(
      (await call(undefined, { origin: "https://evil.example" })).status,
    ).toBe(403);
    expect((await call({ situation: "字".repeat(2_000) })).status).toBe(413);
    expect((await call({ situation: "字".repeat(501) })).status).toBe(400);
    expect((await call({ situation: " " })).status).toBe(400);
    expect((await call("not json")).status).toBe(400);
    expect(calls).toHaveLength(0);
  });

  it("answers 503 and logs what to set up when misconfigured", async () => {
    const { call, logs } = setUp(undefined, { VISITOR_SALT: undefined });
    expect((await call()).status).toBe(503);
    expect(logs[0]).toMatchObject({ event: "spread-design.misconfigured" });
  });

  it("logs outcomes and token usage but never the situation or the design", async () => {
    const { call, logs } = setUp();
    await call();
    const logged = JSON.stringify(logs);
    expect(logged).toContain('"outcome":"ok"');
    expect(logged).toContain('"outputTokens":500');
    expect(logged).not.toContain("新創");
    expect(logged).not.toContain(SAMPLE_SPREAD_DESIGN.rationale);
  });
});
