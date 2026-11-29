import { describe, expect, it } from "vitest";
import { CARD_VIEWBOX } from "./cardPalette";
import {
  BACK_BORDER,
  CORNER_MARK,
  DOT_RING,
  ECLIPSE,
  coronaRays,
  crescentPath,
  halfTurn,
  leafSpecks,
  ringDots,
  type BackPoint,
} from "./eclipseBack";

const CLOSE = 3;

function hasHalfTurnTwin(points: readonly BackPoint[]): boolean {
  return points.every((point) => {
    const twin = halfTurn(point);
    return points.some(
      (other) =>
        Math.abs(other.x - twin.x) < 10 ** -CLOSE &&
        Math.abs(other.y - twin.y) < 10 ** -CLOSE,
    );
  });
}

function insideInnerBorder(point: BackPoint): boolean {
  const inset = BACK_BORDER.innerInset;
  return (
    point.x > inset &&
    point.x < CARD_VIEWBOX.width - inset &&
    point.y > inset &&
    point.y < CARD_VIEWBOX.height - inset
  );
}

describe("eclipse card back", () => {
  it("lays every corona ray tip opposite another, so the back reads the same upside down", () => {
    const rays = coronaRays();
    expect(rays).toHaveLength(ECLIPSE.rayCount);
    expect(hasHalfTurnTwin(rays.map((ray) => ray.tip))).toBe(true);
  });

  it("keeps the corona inside the ring of dots", () => {
    const reach = Math.min(DOT_RING.radiusX, DOT_RING.radiusY);
    for (const ray of coronaRays()) {
      const distance = Math.hypot(
        ray.tip.x - CARD_VIEWBOX.width / 2,
        ray.tip.y - CARD_VIEWBOX.height / 2,
      );
      expect(distance).toBeLessThan(reach);
    }
  });

  it("mirrors the ring of dots by a half turn and keeps them off the border", () => {
    const dots = ringDots();
    expect(dots).toHaveLength(DOT_RING.count);
    expect(hasHalfTurnTwin(dots)).toBe(true);
    expect(dots.every(insideInnerBorder)).toBe(true);
  });

  it("mirrors the ink specks by a half turn", () => {
    const specks = leafSpecks(40);
    expect(specks).toHaveLength(40);
    expect(hasHalfTurnTwin(specks)).toBe(true);
  });

  it("draws the crescent as one closed outline of two arcs", () => {
    const path = crescentPath();
    expect(path.startsWith("M")).toBe(true);
    expect(path.match(/A/g)).toHaveLength(2);
    expect(path.endsWith("Z")).toBe(true);
  });

  it("keeps the corner brand mark inside the border", () => {
    const { center, width } = CORNER_MARK;
    expect(insideInnerBorder({ x: center.x + width / 2, y: center.y })).toBe(
      true,
    );
    expect(insideInnerBorder(halfTurn(center))).toBe(true);
  });
});
