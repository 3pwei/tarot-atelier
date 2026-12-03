import { describe, expect, it } from "vitest";
import { SAMPLE_SPREAD_DESIGN } from "@/application/testing/fakeSpreadDesigner";
import { createSpreadFromLayout } from "@/domain/spread/templates";
import {
  crystalBallReducer,
  FIRST_CRYSTAL_BALL_STATE,
  type CrystalBallAction,
  type CrystalBallState,
} from "@/presentation/components/crystal-ball/crystalBall";

const spread = createSpreadFromLayout({
  layout: [{ name: "核心", question: "？", x: 0.5, y: 0.5, rotation: 0 }],
  createId: () => "id",
});

const run = (...actions: CrystalBallAction[]): CrystalBallState =>
  actions.reduce(crystalBallReducer, FIRST_CRYSTAL_BALL_STATE);

const designed = (): CrystalBallAction => ({
  type: "answer",
  outcome: { ok: true, design: SAMPLE_SPREAD_DESIGN, spread },
});

describe("the crystal ball's page", () => {
  it("goes from describing, to designing, to a design", () => {
    expect(
      run(
        { type: "edit", situation: "換工作" },
        { type: "design" },
        designed(),
      ),
    ).toEqual({
      phase: "designed",
      situation: "換工作",
      design: SAMPLE_SPREAD_DESIGN,
      spread,
    });
  });

  it("says what is wrong with the situation, until it is edited", () => {
    const refused = run({ type: "refuse", problem: "empty" });
    expect(refused).toEqual({
      phase: "describing",
      situation: "",
      problem: "empty",
    });
    expect(
      crystalBallReducer(refused, { type: "edit", situation: "我" }),
    ).toEqual({ phase: "describing", situation: "我" });
  });

  it("reads with the design, and returns to it from the table", () => {
    const reading = run({ type: "design" }, designed(), { type: "read" });
    expect(reading.phase).toBe("reading");
    expect(crystalBallReducer(reading, { type: "leave-table" }).phase).toBe(
      "designed",
    );
  });

  it("keeps what the reader wrote when they describe again", () => {
    expect(
      run(
        { type: "edit", situation: "換工作" },
        { type: "design" },
        designed(),
        { type: "describe-again" },
      ),
    ).toEqual({ phase: "describing", situation: "換工作" });
  });

  it("says why no design came, folding unusable designs into unavailable", () => {
    for (const [failure, shown] of [
      ["visitor-limit", "visitor-limit"],
      ["daily-limit", "daily-limit"],
      ["unavailable", "unavailable"],
      ["invalid-design", "unavailable"],
    ] as const) {
      expect(
        run(
          { type: "design" },
          { type: "answer", outcome: { ok: false, failure } },
        ),
      ).toEqual({ phase: "failed", situation: "", failure: shown });
    }
  });

  it("returns to describing when the reader cancels", () => {
    expect(run({ type: "design" }, { type: "cancel" })).toEqual({
      phase: "describing",
      situation: "",
    });
    expect(
      run(
        { type: "design" },
        { type: "answer", outcome: { ok: false, failure: "cancelled" } },
      ).phase,
    ).toBe("describing");
  });

  it("ignores what does not fit the moment, such as an answer after a cancel", () => {
    const cancelled = run({ type: "design" }, { type: "cancel" });
    expect(crystalBallReducer(cancelled, designed())).toBe(cancelled);
    expect(crystalBallReducer(cancelled, { type: "read" })).toBe(cancelled);
  });
});
