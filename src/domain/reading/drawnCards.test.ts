import { describe, expect, it } from "vitest";
import { buildReadingRequest } from "@/domain/reading/buildReadingRequest";
import { drawnPositionsOf } from "@/domain/reading/drawnCards";
import {
  MAJOR,
  spreadOf,
  standardRegistry,
} from "@/domain/reading/testing/readingFixtures";
import type { ReadingRequest } from "@/domain/reading/types";

function requestOf(spread: Parameters<typeof spreadOf>[0]): ReadingRequest {
  const build = buildReadingRequest(spreadOf(spread), standardRegistry);
  if (!build.ok) throw new Error("the test spread cannot be read");
  return build.request;
}

describe("drawnPositionsOf", () => {
  it("names each position's card as it lies, in order, with its jumper", () => {
    const request = requestOf([
      { name: "現況", question: "現況？", draw: { card: MAJOR(17) } },
      {
        question: "阻礙？",
        draw: {
          card: MAJOR(16),
          orientation: "reversed",
          jumper: { card: "atelier-standard.cups.three" },
        },
      },
    ]);
    const drawn = drawnPositionsOf(request, standardRegistry);
    expect(drawn.map((position) => position.index)).toEqual([1, 2]);
    expect(drawn[0]?.name).toBe("現況");
    expect(drawn[1]?.name).toBeUndefined();
    expect(drawn[0]?.primary).toEqual({ name: "星星", orientation: "upright" });
    expect(drawn[1]?.primary).toEqual({
      name: "高塔",
      orientation: "reversed",
    });
    expect(drawn[1]?.jumper?.name).toBe("聖杯三");
  });

  it("guesses nothing for a deck it does not know", () => {
    const request = requestOf([
      { question: "現況？", draw: { card: MAJOR(1) } },
    ]);
    expect(
      drawnPositionsOf({ ...request, deckId: "nope" }, standardRegistry),
    ).toEqual([]);
  });
});
