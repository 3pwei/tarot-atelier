import { describe, expect, it } from "vitest";
import {
  MAX_DESIGN_RATIONALE_LENGTH,
  MAX_POSITION_REASON_LENGTH,
  MAX_SITUATION_LENGTH,
} from "@/domain/spread/design/designLimits";
import {
  checkSituation,
  layOutDesign,
  spreadDesignIssues,
  type SpreadDesign,
} from "@/domain/spread/design/spreadDesign";
import { SPREAD_SHAPES } from "@/domain/spread/design/spreadShapes";

const position = (name: string) => ({
  name,
  question: `${name}的問題是什麼？`,
  reason: `因為你提到${name}。`,
});

const design = (change: Partial<SpreadDesign> = {}): SpreadDesign => ({
  mainQuestion: "我該怎麼做？",
  shape: "line",
  rationale: "時間從左到右。",
  positions: [position("過去"), position("現在"), position("未來")],
  ...change,
});

describe("a reader's situation", () => {
  it("is trimmed, and must say something", () => {
    expect(checkSituation("  我想換工作  ")).toEqual({
      ok: true,
      situation: "我想換工作",
    });
    expect(checkSituation(" \n ")).toEqual({ ok: false, code: "empty" });
  });

  it("is at most 500 characters, counted as readers count them", () => {
    expect(checkSituation("字".repeat(MAX_SITUATION_LENGTH)).ok).toBe(true);
    expect(checkSituation("字".repeat(MAX_SITUATION_LENGTH + 1))).toEqual({
      ok: false,
      code: "too-long",
    });
  });
});

describe("a spread design", () => {
  it("is laid out in its shape, in the shape's reading order", () => {
    const laidOut = layOutDesign(design({ shape: "circle" }));
    expect(laidOut.ok).toBe(true);
    if (!laidOut.ok) return;
    expect(laidOut.layout.map(({ x, y }) => ({ x, y }))).toEqual(
      SPREAD_SHAPES.circle.place(3),
    );
    expect(laidOut.layout[0]).toMatchObject({
      name: "過去",
      question: "過去的問題是什麼？",
      rotation: 0,
    });
  });

  it("trims what it says", () => {
    const laidOut = layOutDesign(
      design({ positions: [{ ...position("指引"), name: " 指引 " }] }),
    );
    expect(laidOut.ok && laidOut.layout[0]?.name).toBe("指引");
  });

  it("must have as many cards as its shape takes", () => {
    expect(spreadDesignIssues(design({ shape: "cross" }))).toEqual([
      { code: "count-does-not-fit-shape" },
    ]);
    const eight = Array.from({ length: 8 }, (_, n) => position(`第${n}`));
    expect(spreadDesignIssues(design({ positions: eight }))).toContainEqual({
      code: "count-does-not-fit-shape",
    });
    expect(spreadDesignIssues(design({ positions: [] }))).toEqual([
      { code: "count-does-not-fit-shape" },
    ]);
  });

  it("must fill every field within its length, naming the position", () => {
    expect(
      spreadDesignIssues(
        design({
          mainQuestion: " ",
          rationale: "說".repeat(MAX_DESIGN_RATIONALE_LENGTH + 1),
          positions: [
            { ...position("過去"), name: "太長的名字" },
            { ...position("現在"), question: "" },
            {
              ...position("未來"),
              reason: "因".repeat(MAX_POSITION_REASON_LENGTH + 1),
            },
          ],
        }),
      ),
    ).toEqual([
      { code: "main-question-length" },
      { code: "rationale-length" },
      { code: "name-length", index: 1 },
      { code: "question-length", index: 2 },
      { code: "reason-length", index: 3 },
    ]);
  });

  it("is not laid out when anything is wrong with it", () => {
    expect(layOutDesign(design({ rationale: "" }))).toEqual({
      ok: false,
      issues: [{ code: "rationale-length" }],
    });
  });
});
