import { describe, expect, it } from "vitest";
import { ReadingUnavailableError } from "@/application/ports/readingProvider";
import type { TextGenerator } from "@/application/ports/textGenerator";
import { SAMPLE_SPREAD_DESIGN } from "@/application/testing/fakeSpreadDesigner";
import {
  AiSpreadDesigner,
  designFromAnswer,
  SPREAD_DESIGN_ATTEMPTS,
} from "@/infrastructure/spread-design/aiSpreadDesigner";

const GOOD = JSON.stringify(SAMPLE_SPREAD_DESIGN);
const BROKEN_RULES = JSON.stringify({
  ...SAMPLE_SPREAD_DESIGN,
  shape: "cross",
});

/** A generator that gives `answers` in turn and counts its calls. */
function scripted(...answers: (string | Error)[]) {
  let calls = 0;
  const generator: TextGenerator = {
    generate: async () => {
      const answer = answers[Math.min(calls, answers.length - 1)];
      calls += 1;
      if (answer instanceof Error) throw answer;
      return answer ?? "";
    },
  };
  return { generator, calls: () => calls };
}

describe("a model's answer as a design", () => {
  it("is found inside a code fence or chatter", () => {
    expect(designFromAnswer(`好的：\n\`\`\`json\n${GOOD}\n\`\`\``)).toEqual({
      ok: true,
      design: SAMPLE_SPREAD_DESIGN,
    });
  });

  it("says what is wrong, without quoting it", () => {
    expect(designFromAnswer("沒有 JSON")).toEqual({
      ok: false,
      problem: "no-json",
    });
    expect(designFromAnswer('{"shape":"spiral"}')).toEqual({
      ok: false,
      problem: "invalid-shape",
    });
    expect(designFromAnswer(BROKEN_RULES)).toEqual({
      ok: false,
      problem: "design-rules",
    });
  });
});

describe("AiSpreadDesigner", () => {
  it("designs from the model's answer", async () => {
    const { generator, calls } = scripted(GOOD);
    expect(await new AiSpreadDesigner(generator).design("換工作")).toEqual({
      ok: true,
      design: SAMPLE_SPREAD_DESIGN,
    });
    expect(calls()).toBe(1);
  });

  it("asks once more when the first answer breaks the rules, and logs why", async () => {
    const { generator, calls } = scripted(BROKEN_RULES, GOOD);
    const log: unknown[] = [];
    const designer = new AiSpreadDesigner(generator, {
      log: (record) => log.push(record),
    });
    expect((await designer.design("換工作")).ok).toBe(true);
    expect(calls()).toBe(2);
    expect(log).toEqual([{ attempt: 1, problem: "design-rules" }]);
  });

  it("gives up after its attempts", async () => {
    const { generator, calls } = scripted("nope");
    expect(await new AiSpreadDesigner(generator).design("換工作")).toEqual({
      ok: false,
      reason: "unavailable",
    });
    expect(calls()).toBe(SPREAD_DESIGN_ATTEMPTS);
  });

  it("says when the model's daily allocation is used up", async () => {
    const { generator, calls } = scripted(
      new ReadingUnavailableError("daily-limit", "4006"),
    );
    expect(await new AiSpreadDesigner(generator).design("換工作")).toEqual({
      ok: false,
      reason: "daily-limit",
    });
    expect(calls()).toBe(1);
  });

  it("treats any other failure as unavailable", async () => {
    const { generator } = scripted(new Error("timeout"));
    expect(await new AiSpreadDesigner(generator).design("換工作")).toEqual({
      ok: false,
      reason: "unavailable",
    });
  });

  it("stops when the caller cancels", async () => {
    const controller = new AbortController();
    controller.abort();
    const { generator } = scripted(new DOMException("aborted", "AbortError"));
    await expect(
      new AiSpreadDesigner(generator).design("換工作", controller.signal),
    ).rejects.toThrow();
  });
});
