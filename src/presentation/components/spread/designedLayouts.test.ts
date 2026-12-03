import { describe, expect, it } from "vitest";
import {
  SPREAD_SHAPE_IDS,
  SPREAD_SHAPES,
} from "@/domain/spread/design/spreadShapes";
import {
  overlappingPairs,
  STANDARD_SLOT_WIDTH_CQW,
} from "@/presentation/components/spread/boardGeometry";

describe("designed spreads on the table", () => {
  it("never lay one card over another, at any count a shape takes", () => {
    for (const id of SPREAD_SHAPE_IDS) {
      const { minPositions, maxPositions, place } = SPREAD_SHAPES[id];
      for (let count = minPositions; count <= maxPositions; count += 1) {
        const placements = place(count).map((point) => ({
          ...point,
          rotation: 0,
        }));
        expect(
          overlappingPairs(placements, STANDARD_SLOT_WIDTH_CQW),
          `${id} × ${count}`,
        ).toEqual([]);
      }
    }
  });
});
