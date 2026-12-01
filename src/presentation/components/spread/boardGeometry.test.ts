import { describe, expect, it } from "vitest";
import { BUILT_IN_TEMPLATES } from "@/domain/spread/templates";
import {
  BOARD_HEIGHT_CQW,
  cardsOverlap,
  FIELD_MARGIN_CQW,
  fitAbove,
  FULL_TABLE,
  slotCorners,
  LARGEST_SLOT_WIDTH_CQW,
  LAYOUT_SLOT_WIDTH_CQW,
  overlappingPairs,
  slotWidthFor,
  STANDARD_SLOT_WIDTH_CQW,
} from "@/presentation/components/spread/boardGeometry";

function template(id: string) {
  const found = BUILT_IN_TEMPLATES.find((item) => item.id === id);
  if (!found) throw new Error(`no built-in template ${id}`);
  return found;
}

describe("board geometry", () => {
  it("tells overlapping cards from cards side by side", () => {
    const centre = { x: 0.5, y: 0.5, rotation: 0 };
    expect(cardsOverlap(centre, { x: 0.52, y: 0.5, rotation: 0 }, 14)).toBe(
      true,
    );
    expect(cardsOverlap(centre, { x: 0.8, y: 0.5, rotation: 0 }, 14)).toBe(
      false,
    );
  });

  it("accounts for rotation", () => {
    // Side by side upright, but a quarter turn reaches across.
    const left = { x: 0.4, y: 0.5, rotation: 0 };
    const right = { x: 0.52, y: 0.5, rotation: 0 };
    expect(cardsOverlap(left, right, 10)).toBe(false);
    expect(cardsOverlap(left, { ...right, rotation: 90 }, 10)).toBe(true);
  });

  it.each(BUILT_IN_TEMPLATES.map((template) => [template.name, template]))(
    "makes no new overlaps in the built-in %s spread at its card size",
    (_, spread) => {
      const before = overlappingPairs(spread.positions, LAYOUT_SLOT_WIDTH_CQW);
      const now = overlappingPairs(
        spread.positions,
        slotWidthFor(spread.positions),
      );
      expect(now.filter((pair) => !before.includes(pair))).toEqual([]);
    },
  );
});

describe("slotWidthFor", () => {
  it("enlarges cards 1.5 times when the spread has room", () => {
    expect(slotWidthFor(template("three-card").positions)).toBe(
      LARGEST_SLOT_WIDTH_CQW,
    );
    expect(LARGEST_SLOT_WIDTH_CQW).toBe(STANDARD_SLOT_WIDTH_CQW * 1.5);
  });

  it("shrinks cards just enough when the spread has no room for 1.5 times", () => {
    const cross = template("five-card").positions;
    const width = slotWidthFor(cross);
    expect(width).toBeLessThan(LARGEST_SLOT_WIDTH_CQW);
    expect(width).toBeGreaterThanOrEqual(STANDARD_SLOT_WIDTH_CQW);
    expect(slotWidthFor(cross)).toBe(width);
  });

  it("never goes below the standard size, even for a crowded layout", () => {
    const stacked = [
      { x: 0.5, y: 0.5, rotation: 0 },
      { x: 0.53, y: 0.5, rotation: 0 },
    ];
    expect(slotWidthFor(stacked)).toBeGreaterThanOrEqual(
      STANDARD_SLOT_WIDTH_CQW,
    );
  });

  it("keeps a single card at the largest size", () => {
    expect(slotWidthFor([{ x: 0.5, y: 0.5, rotation: 0 }])).toBe(
      LARGEST_SLOT_WIDTH_CQW,
    );
  });
});

describe("fitAbove", () => {
  const RESERVED = 24;
  const room = BOARD_HEIGHT_CQW - RESERVED;

  /** Top and bottom of the positions as shown in `frame`. */
  function shownSpan(
    placements: readonly { x: number; y: number; rotation: number }[],
    slotWidth: number,
    frame: { zoom: number; shiftY: number },
  ) {
    const middle = BOARD_HEIGHT_CQW / 2;
    const ys = placements
      .flatMap((placement) => slotCorners(placement, slotWidth))
      .map(
        (corner) => middle + frame.zoom * (corner.y - middle) + frame.shiftY,
      );
    return { top: Math.min(...ys), bottom: Math.max(...ys) };
  }

  it("leaves an empty table as it is", () => {
    expect(fitAbove([], 14, RESERVED)).toEqual(FULL_TABLE);
  });

  it("keeps a low row of cards at full size, only lifting it clear of the wheel", () => {
    const three = template("three-card").positions;
    const width = slotWidthFor(three);
    const frame = fitAbove(three, width, RESERVED);
    const span = shownSpan(three, width, frame);

    expect(frame.zoom).toBe(1);
    expect(span.bottom).toBeLessThanOrEqual(room);
    expect(span.top).toBeCloseTo(room - span.bottom);
  });

  it("shrinks a spread that fills the table just enough to clear the wheel", () => {
    const tall = [
      { x: 0.5, y: 0, rotation: 0 },
      { x: 0.5, y: 1, rotation: 0 },
    ];
    const frame = fitAbove(tall, 14, RESERVED);
    const span = shownSpan(tall, 14, frame);

    expect(frame.zoom).toBeLessThan(1);
    expect(span.top).toBeCloseTo(FIELD_MARGIN_CQW);
    expect(span.bottom).toBeCloseTo(room - FIELD_MARGIN_CQW);
  });

  it("never grows a spread past full size", () => {
    const one = [{ x: 0.5, y: 0.2, rotation: 0 }];
    expect(fitAbove(one, 14, RESERVED).zoom).toBe(1);
  });
});
