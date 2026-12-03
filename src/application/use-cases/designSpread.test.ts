import { describe, expect, it } from "vitest";
import {
  FakeSpreadDesigner,
  SAMPLE_SPREAD_DESIGN,
} from "@/application/testing/fakeSpreadDesigner";
import { designSpread } from "@/application/use-cases/designSpread";
import { SPREAD_SHAPES } from "@/domain/spread/design/spreadShapes";

function counter() {
  let next = 0;
  return () => `id-${(next += 1)}`;
}

describe("designing a spread", () => {
  it("lays the design out as a fresh spread, ready to shuffle", async () => {
    const designer = new FakeSpreadDesigner();
    const outcome = await designSpread("  我在想要不要換工作  ", {
      designer,
      createId: counter(),
    });

    expect(designer.situations).toEqual(["我在想要不要換工作"]);
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.design).toBe(SAMPLE_SPREAD_DESIGN);
    expect(outcome.spread.mainQuestion).toBe(SAMPLE_SPREAD_DESIGN.mainQuestion);
    expect(outcome.spread.templateId).toBeUndefined();
    expect(
      outcome.spread.positions.map(({ index, name, x, y, drawResult }) => ({
        index,
        name,
        x,
        y,
        drawResult,
      })),
    ).toEqual(
      SPREAD_SHAPES.fork.place(3).map((place, order) => ({
        index: order + 1,
        name: SAMPLE_SPREAD_DESIGN.positions[order]?.name,
        ...place,
        drawResult: undefined,
      })),
    );
  });

  it("asks nothing of the designer when there is nothing to design from", async () => {
    const designer = new FakeSpreadDesigner();
    const deps = { designer, createId: counter() };
    expect(await designSpread("  ", deps)).toEqual({
      ok: false,
      failure: "empty-situation",
    });
    expect(await designSpread("字".repeat(501), deps)).toEqual({
      ok: false,
      failure: "situation-too-long",
    });
    expect(designer.situations).toEqual([]);
  });

  it("passes on why the designer could not answer", async () => {
    for (const reason of [
      "visitor-limit",
      "daily-limit",
      "unavailable",
    ] as const) {
      const designer = new FakeSpreadDesigner({ ok: false, reason });
      expect(
        await designSpread("換工作", { designer, createId: counter() }),
      ).toEqual({ ok: false, failure: reason });
    }
  });

  it("turns down a design that breaks the rules", async () => {
    const designer = new FakeSpreadDesigner({
      ok: true,
      design: { ...SAMPLE_SPREAD_DESIGN, shape: "cross" },
    });
    expect(
      await designSpread("換工作", { designer, createId: counter() }),
    ).toEqual({ ok: false, failure: "invalid-design" });
  });

  it("stops when the reader cancels", async () => {
    const controller = new AbortController();
    controller.abort();
    expect(
      await designSpread(
        "換工作",
        { designer: new FakeSpreadDesigner(), createId: counter() },
        controller.signal,
      ),
    ).toEqual({ ok: false, failure: "cancelled" });
  });

  it("treats a designer that fails unexpectedly as unavailable", async () => {
    const designer = new FakeSpreadDesigner();
    designer.design = () => Promise.reject(new Error("network down"));
    expect(
      await designSpread("換工作", { designer, createId: counter() }),
    ).toEqual({ ok: false, failure: "unavailable" });
  });
});
