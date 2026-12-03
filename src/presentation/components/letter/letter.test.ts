import { describe, expect, it } from "vitest";
import { SAMPLE_SPREAD_DESIGN } from "@/application/testing/fakeSpreadDesigner";
import { createSpreadFromLayout } from "@/domain/spread/templates";
import {
  letterReducer,
  FIRST_LETTER_STATE,
  type LetterAction,
  type LetterState,
} from "@/presentation/components/letter/letter";

const spread = createSpreadFromLayout({
  layout: [{ name: "核心", question: "？", x: 0.5, y: 0.5, rotation: 0 }],
  createId: () => "id",
});

const run = (...actions: LetterAction[]): LetterState =>
  actions.reduce(letterReducer, FIRST_LETTER_STATE);

const designed = (): LetterAction => ({
  type: "answer",
  outcome: { ok: true, design: SAMPLE_SPREAD_DESIGN, spread },
});

describe("the letter's page", () => {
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
      opened: false,
    });
  });

  it("opens a reply once, and keeps it open through the table and back", () => {
    const arrived = run({ type: "design" }, designed());
    const opened = letterReducer(arrived, { type: "open" });
    expect(opened).toMatchObject({ phase: "designed", opened: true });
    expect(letterReducer(opened, { type: "open" })).toBe(opened);
    const back = run(
      { type: "design" },
      designed(),
      { type: "read" },
      {
        type: "leave-table",
      },
    );
    expect(back).toMatchObject({ phase: "designed", opened: true });
  });

  it("opens nothing before a reply has come", () => {
    const waiting = run({ type: "design" });
    expect(letterReducer(waiting, { type: "open" })).toBe(waiting);
  });

  it("says what is wrong with the situation, until it is edited", () => {
    const refused = run({ type: "refuse", problem: "empty" });
    expect(refused).toEqual({
      phase: "describing",
      situation: "",
      problem: "empty",
    });
    expect(letterReducer(refused, { type: "edit", situation: "我" })).toEqual({
      phase: "describing",
      situation: "我",
    });
  });

  it("reads with the design, and returns to it from the table", () => {
    const reading = run({ type: "design" }, designed(), { type: "read" });
    expect(reading.phase).toBe("reading");
    expect(letterReducer(reading, { type: "leave-table" }).phase).toBe(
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
    expect(letterReducer(cancelled, designed())).toBe(cancelled);
    expect(letterReducer(cancelled, { type: "read" })).toBe(cancelled);
  });
});
