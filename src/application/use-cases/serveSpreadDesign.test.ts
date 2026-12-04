import { describe, expect, it } from "vitest";
import type { SpreadDesignAnswer } from "@/application/ports/spreadDesigner";
import type { UsageClaim } from "@/application/ports/usageLimiter";
import {
  FakeSpreadDesigner,
  SAMPLE_SPREAD_DESIGN,
} from "@/application/testing/fakeSpreadDesigner";
import { serveSpreadDesign } from "@/application/use-cases/serveSpreadDesign";

const VISITOR = { key: "visitor-hash", day: "2026-12-03" };

function depsWith(
  answer: SpreadDesignAnswer = { ok: true, design: SAMPLE_SPREAD_DESIGN },
  claim: UsageClaim = "granted",
) {
  const claims: string[] = [];
  const designer = new FakeSpreadDesigner(answer);
  return {
    claims,
    designer,
    deps: {
      designer,
      limiter: {
        claim: async (key: string, day: string) => {
          claims.push(`${key}@${day}`);
          return claim;
        },
        release: async () => undefined,
      },
    },
  };
}

describe("serving a spread design", () => {
  it("counts the visitor and serves a whole, safe design", async () => {
    const { deps, claims, designer } = depsWith();
    expect(
      await serveSpreadDesign({ situation: " 換工作 " }, VISITOR, deps),
    ).toEqual({ ok: true, design: SAMPLE_SPREAD_DESIGN });
    expect(claims).toEqual(["visitor-hash@2026-12-03"]);
    expect(designer.situations).toEqual(["換工作"]);
  });

  it("refuses a request without a situation it can design from, counting nothing", async () => {
    const { deps, claims } = depsWith();
    for (const body of [
      undefined,
      {},
      { situation: 3 },
      { situation: "  " },
      { situation: "字".repeat(501) },
      { situation: "換工作", extra: true },
    ]) {
      expect(await serveSpreadDesign(body, VISITOR, deps)).toEqual({
        ok: false,
        failure: "invalid-request",
      });
    }
    expect(claims).toEqual([]);
  });

  it("stops at the visitor's or the site's daily limit", async () => {
    for (const claim of ["visitor-limit", "daily-limit"] as const) {
      const { deps, designer } = depsWith(undefined, claim);
      expect(
        await serveSpreadDesign({ situation: "換工作" }, VISITOR, deps),
      ).toEqual({ ok: false, failure: claim });
      expect(designer.situations).toEqual([]);
    }
  });

  it("passes on why the designer could not answer", async () => {
    const { deps } = depsWith({ ok: false, reason: "daily-limit" });
    expect(
      await serveSpreadDesign({ situation: "換工作" }, VISITOR, deps),
    ).toEqual({ ok: false, failure: "daily-limit" });
  });

  it("refuses a design that breaks the rules, saying which without quoting it", async () => {
    const { deps } = depsWith({
      ok: true,
      design: { ...SAMPLE_SPREAD_DESIGN, shape: "cross" },
    });
    expect(
      await serveSpreadDesign({ situation: "換工作" }, VISITOR, deps),
    ).toEqual({
      ok: false,
      failure: "unavailable",
      detail: "design-rules (count-does-not-fit-shape)",
    });
  });

  it("refuses a design that states certainty", async () => {
    const { deps } = depsWith({
      ok: true,
      design: {
        ...SAMPLE_SPREAD_DESIGN,
        rationale: "這個牌陣保證讓你找到答案。",
      },
    });
    const outcome = await serveSpreadDesign(
      { situation: "換工作" },
      VISITOR,
      deps,
    );
    expect(outcome).toMatchObject({ ok: false, failure: "unavailable" });
    expect(!outcome.ok && outcome.detail).toMatch(/^certainty-phrases/u);
  });

  it("treats a designer that fails unexpectedly as unavailable", async () => {
    const { deps, designer } = depsWith();
    designer.design = () => Promise.reject(new Error("boom"));
    expect(
      await serveSpreadDesign({ situation: "換工作" }, VISITOR, deps),
    ).toEqual({ ok: false, failure: "unavailable", detail: "designer-error" });
  });
});
