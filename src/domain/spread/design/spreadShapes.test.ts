import { describe, expect, it } from "vitest";
import { MAX_DESIGNED_POSITIONS } from "@/domain/spread/design/designLimits";
import {
  fitsShape,
  isSpreadShapeId,
  SPREAD_SHAPE_IDS,
  SPREAD_SHAPES,
} from "@/domain/spread/design/spreadShapes";

const countsOf = (id: (typeof SPREAD_SHAPE_IDS)[number]) => {
  const { minPositions, maxPositions } = SPREAD_SHAPES[id];
  return Array.from(
    { length: maxPositions - minPositions + 1 },
    (_, offset) => minPositions + offset,
  );
};

describe("spread shapes", () => {
  it("place every count they accept on the table, one place a position", () => {
    for (const id of SPREAD_SHAPE_IDS) {
      for (const count of countsOf(id)) {
        const places = SPREAD_SHAPES[id].place(count);
        expect(places, `${id} × ${count}`).toHaveLength(count);
        for (const { x, y } of places) {
          expect(x).toBeGreaterThanOrEqual(0);
          expect(x).toBeLessThanOrEqual(1);
          expect(y).toBeGreaterThanOrEqual(0);
          expect(y).toBeLessThanOrEqual(1);
        }
        const distinct = new Set(places.map(({ x, y }) => `${x},${y}`));
        expect(distinct.size, `${id} × ${count}`).toBe(count);
      }
    }
  });

  it("never take more cards than a design may have", () => {
    for (const id of SPREAD_SHAPE_IDS) {
      expect(SPREAD_SHAPES[id].maxPositions).toBeLessThanOrEqual(
        MAX_DESIGNED_POSITIONS,
      );
      expect(fitsShape(SPREAD_SHAPES[id], MAX_DESIGNED_POSITIONS + 1)).toBe(
        false,
      );
    }
    expect(fitsShape(SPREAD_SHAPES.line, 1)).toBe(true);
    expect(fitsShape(SPREAD_SHAPES.cross, 3)).toBe(false);
    expect(fitsShape(SPREAD_SHAPES.line, 2.5)).toBe(false);
  });

  it("read a line left to right", () => {
    const xs = SPREAD_SHAPES.line.place(4).map(({ x }) => x);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(SPREAD_SHAPES.line.place(1)).toEqual([{ x: 0.5, y: 0.5 }]);
  });

  it("read a fork from its start, then path by path, closing an odd one out", () => {
    const [start, upper, lower, close] = SPREAD_SHAPES.fork.place(4);
    expect(start?.y).toBe(0.5);
    expect(upper?.y).toBeLessThan(0.5);
    expect(lower?.y).toBeGreaterThan(0.5);
    expect(upper?.x).toBe(lower?.x);
    expect(close?.y).toBe(0.5);
    expect(close?.x).toBeGreaterThan(upper?.x ?? 1);
  });

  it("read facing columns in turn, with an odd one out between them", () => {
    const [left, right, between] = SPREAD_SHAPES.facing.place(3);
    expect(left?.x).toBeLessThan(0.5);
    expect(right?.x).toBeGreaterThan(0.5);
    expect(left?.y).toBe(right?.y);
    expect(between).toEqual({ x: 0.5, y: 0.5 });
  });

  it("read a cross from its centre, then left, right, above and below", () => {
    expect(SPREAD_SHAPES.cross.place(5)).toEqual([
      { x: 0.5, y: 0.5 },
      { x: 0.24, y: 0.5 },
      { x: 0.76, y: 0.5 },
      { x: 0.5, y: 0 },
      { x: 0.5, y: 1 },
    ]);
  });

  it("read a circle clockwise from twelve o'clock", () => {
    const [top, next] = SPREAD_SHAPES.circle.place(4);
    expect(top?.x).toBe(0.5);
    expect(top?.y).toBeLessThan(0.5);
    expect(next?.x).toBeGreaterThan(0.5);
  });

  it("read a pyramid row by row from the top", () => {
    const places = SPREAD_SHAPES.pyramid.place(6);
    const ys = places.map(({ y }) => y);
    expect(ys).toEqual([...ys].sort((a, b) => a - b));
    expect(new Set(ys).size).toBe(3);
  });

  it("are known by their ids only", () => {
    expect(isSpreadShapeId("circle")).toBe(true);
    expect(isSpreadShapeId("spiral")).toBe(false);
  });
});
