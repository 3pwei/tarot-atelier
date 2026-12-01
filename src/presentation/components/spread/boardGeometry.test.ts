import { describe, expect, it } from "vitest";
import { BUILT_IN_TEMPLATES } from "@/domain/spread/templates";
import {
  BOARD_HEIGHT_CQW,
  cardsOverlap,
  FIELD_MARGIN_CQW,
  fitAbove,
  FULL_TABLE,
  keepOnTable,
  shownName,
  SLOT_NAME,
  slotNameRoomCqw,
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

describe("fitting the spread on the table", () => {
  const RESERVED = 24;
  const NAME_ROOM = 5;
  const room = BOARD_HEIGHT_CQW - RESERVED;

  type Shown = { x: number; y: number; rotation: number; name: string };
  const at = (x: number, y: number, name = ""): Shown => ({
    x,
    y,
    rotation: 0,
    name,
  });

  /** Top and bottom of the cards, and the names under them, as shown in `frame`. */
  function shownSpan(
    positions: readonly Shown[],
    slotWidth: number,
    nameRoom: number,
    frame: { zoom: number; shiftY: number },
  ) {
    const middle = BOARD_HEIGHT_CQW / 2;
    const show = (y: number) =>
      middle + frame.zoom * (y - middle) + frame.shiftY;
    const tops = positions.map((position) =>
      Math.min(...slotCorners(position, slotWidth).map((corner) => corner.y)),
    );
    const bottoms = positions.map((position) => {
      const card = Math.max(
        ...slotCorners(position, slotWidth).map((corner) => corner.y),
      );
      return position.name.trim() ? card + nameRoom : card;
    });
    return { top: show(Math.min(...tops)), bottom: show(Math.max(...bottoms)) };
  }

  describe("fitAbove", () => {
    it("leaves an empty table as it is", () => {
      expect(
        fitAbove(
          { positions: [], slotWidth: 14, nameRoom: NAME_ROOM },
          RESERVED,
        ),
      ).toEqual(FULL_TABLE);
    });

    it("keeps a low row of cards at full size, only lifting it clear of the wheel", () => {
      const three = template("three-card").positions;
      const slotWidth = slotWidthFor(three);
      const frame = fitAbove(
        { positions: three, slotWidth, nameRoom: NAME_ROOM },
        RESERVED,
      );
      const span = shownSpan(three, slotWidth, NAME_ROOM, frame);

      expect(frame.zoom).toBe(1);
      expect(span.bottom).toBeLessThanOrEqual(room);
      expect(span.top).toBeCloseTo(room - span.bottom);
    });

    it("shrinks a spread that fills the table just enough to clear the wheel, names included", () => {
      const tall = [at(0.5, 0), at(0.5, 1, "未見")];
      const frame = fitAbove(
        { positions: tall, slotWidth: 14, nameRoom: NAME_ROOM },
        RESERVED,
      );
      const span = shownSpan(tall, 14, NAME_ROOM, frame);

      expect(frame.zoom).toBeLessThan(1);
      expect(span.top).toBeCloseTo(FIELD_MARGIN_CQW);
      expect(span.bottom).toBeCloseTo(room - FIELD_MARGIN_CQW);
    });

    it("never grows a spread past full size", () => {
      expect(
        fitAbove(
          { positions: [at(0.5, 0.2)], slotWidth: 14, nameRoom: NAME_ROOM },
          RESERVED,
        ).zoom,
      ).toBe(1);
    });
  });

  describe("keepOnTable", () => {
    it("leaves a spread whose names fit at full size, unmoved", () => {
      const three = template("three-card").positions;
      expect(
        keepOnTable({
          positions: three,
          slotWidth: slotWidthFor(three),
          nameRoom: NAME_ROOM,
        }),
      ).toEqual(FULL_TABLE);
    });

    it("leaves a bottom card with no name at full size", () => {
      expect(
        keepOnTable({
          positions: [at(0.5, 0), at(0.5, 1, "  ")],
          slotWidth: 14,
          nameRoom: NAME_ROOM,
        }),
      ).toEqual(FULL_TABLE);
    });

    it("shrinks and lifts a spread just enough to keep a bottom name on the table", () => {
      const circle = template("circle").positions;
      const slotWidth = slotWidthFor(circle);
      const frame = keepOnTable({
        positions: circle,
        slotWidth,
        nameRoom: NAME_ROOM,
      });
      const span = shownSpan(circle, slotWidth, NAME_ROOM, frame);

      expect(frame.zoom).toBeLessThan(1);
      expect(frame.zoom).toBeGreaterThan(0.85);
      expect(span.bottom).toBeCloseTo(BOARD_HEIGHT_CQW - FIELD_MARGIN_CQW);
    });
  });
});

describe("slotNameRoomCqw", () => {
  it("is the name's gap and line, as a share of the board's width", () => {
    const heightRem =
      SLOT_NAME.gapRem + SLOT_NAME.lineHeight * SLOT_NAME.largestSizeRem;
    expect(slotNameRoomCqw(400, 16)).toBeCloseTo(
      ((heightRem * 16) / 400) * 100,
    );
  });

  it("takes more of a narrow board, and grows with the reader's font size", () => {
    expect(slotNameRoomCqw(300, 16)).toBeGreaterThan(slotNameRoomCqw(600, 16));
    expect(slotNameRoomCqw(400, 20)).toBeGreaterThan(slotNameRoomCqw(400, 16));
  });

  it("is nothing before the board is laid out", () => {
    expect(slotNameRoomCqw(0, 16)).toBe(0);
  });
});

describe("shownName", () => {
  it("is the trimmed short name, empty when there is none", () => {
    expect(shownName({ name: "  未見 " })).toBe("未見");
    expect(shownName({ name: "   " })).toBe("");
  });
});
