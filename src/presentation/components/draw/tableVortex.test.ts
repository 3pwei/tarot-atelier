import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { BOARD_HEIGHT_CQW } from "@/presentation/components/spread/boardGeometry";
import {
  AFTERIMAGES,
  HEAP_CENTER,
  HEAP_SCATTER,
  LAST_WAVE_SPREAD_MS,
  PILE_CENTER,
  releaseDelayMs,
  ringCounts,
  rotationOf,
  seededRandom,
  SETTLE,
  shortestTurn,
  STAR_ARRIVE_MS,
  STAR_START_REACH,
  STAR_TURN_MS,
  TURN_JITTER_MS,
  TURN_SPAN_MS,
  TURN_START_DELAY_MS,
  VORTEX_COMPLETE_MS,
  VORTEX_HURRY_RATE,
  VORTEX_RINGS,
  VORTEX_SCATTER,
  VORTEX_STAR_COUNT,
  VORTEX_WAVES,
  vortexStars,
  waveOf,
  WIND_SCRAP_COUNT,
  windScraps,
  ZOOM_FROM_SCALE,
  ZOOM_MS,
  ZOOM_START_MS,
} from "@/presentation/components/draw/tableVortex";

const stars = vortexStars(seededRandom(1));

describe("the stars gathering", () => {
  it("brings one star, then two, four, eight and then all the rest", () => {
    expect(VORTEX_WAVES.map((wave) => wave.total)).toEqual([
      1,
      2,
      4,
      8,
      VORTEX_STAR_COUNT,
    ]);
    expect(waveOf(0)).toBe(0);
    expect(waveOf(1)).toBe(1);
    expect([waveOf(2), waveOf(3)]).toEqual([2, 2]);
    expect([waveOf(4), waveOf(7)]).toEqual([3, 3]);
    expect([waveOf(8), waveOf(VORTEX_STAR_COUNT - 1)]).toEqual([4, 4]);
  });

  it("sends each wave before the one before it has arrived", () => {
    VORTEX_WAVES.slice(1).forEach((wave, index) => {
      const before = VORTEX_WAVES[index]!;
      expect(wave.startMs).toBeGreaterThan(before.startMs);
      expect(wave.startMs - before.startMs).toBeLessThan(STAR_ARRIVE_MS);
    });
  });

  it("holds thirty-two stars, one for each card in the air", () => {
    expect(stars).toHaveLength(VORTEX_STAR_COUNT);
    expect(VORTEX_STAR_COUNT).toBe(32);
  });

  it("sets each star off with its wave", () => {
    stars.forEach((star, order) => {
      const wave = VORTEX_WAVES[waveOf(order)]!;
      expect(star.arriveMs).toBeGreaterThanOrEqual(wave.startMs);
      expect(star.arriveMs).toBeLessThanOrEqual(
        wave.startMs + LAST_WAVE_SPREAD_MS,
      );
    });
  });

  it("starts every star past the page's edge, even before the view closes in", () => {
    expect(STAR_START_REACH * ZOOM_FROM_SCALE).toBeGreaterThan(50);
  });

  it("fills the inner rings first, so the whirl grows out from its eye", () => {
    const rings = stars.map((star) => star.ring);
    expect(rings).toEqual([...rings].sort((a, b) => a - b));
    expect(stars[0]!.ring).toBe(0);
  });

  it("shares the stars out by each ring's weight, the outer rings holding more", () => {
    const counts = ringCounts(VORTEX_STAR_COUNT);
    expect(counts.reduce((sum, count) => sum + count, 0)).toBe(
      VORTEX_STAR_COUNT,
    );
    counts.slice(1).forEach((count, index) => {
      expect(count).toBeGreaterThanOrEqual(counts[index]!);
    });
  });
});

describe("the whirl, seen from above", () => {
  it("turns its inner rings fastest and every ring the same way", () => {
    VORTEX_RINGS.slice(1).forEach((ring, index) => {
      const inner = VORTEX_RINGS[index]!;
      expect(ring.radius).toBeGreaterThan(inner.radius);
      expect(ring.turnMs).toBeGreaterThan(inner.turnMs);
      expect(ring.drift).toBeGreaterThan(inner.drift);
    });
  });

  it("gusts forward only: the uneven turn never goes back", () => {
    const css = readFileSync(
      resolve(process.cwd(), "src/presentation/components/draw/vortex.css"),
      "utf8",
    );
    const block = /@keyframes vortex-gust \{([\s\S]*?)\n\}/u.exec(css)?.[1];
    expect(block).toBeDefined();
    const turns = [...block!.matchAll(/rotate\((-?[\d.]+)deg\)/gu)].map(
      ([, degrees]) => Number(degrees),
    );
    expect(turns.length).toBeGreaterThan(2);
    turns.slice(1).forEach((turn, index) => {
      expect(turn).toBeGreaterThan(turns[index]!);
    });
    expect(turns.at(-1)! - turns[0]!).toBe(360);
  });

  it("keeps every card near its ring, unruly within limits", () => {
    for (const star of stars) {
      const ring = VORTEX_RINGS[star.ring]!;
      expect(Math.abs(star.radius - ring.radius)).toBeLessThanOrEqual(
        VORTEX_SCATTER.radius + 0.01,
      );
      expect(Math.abs(star.tilt)).toBeLessThanOrEqual(VORTEX_SCATTER.tiltDeg);
      expect(star.narrow).toBeGreaterThanOrEqual(VORTEX_SCATTER.narrowest);
      expect(star.narrow).toBeLessThanOrEqual(1);
      expect(star.afterimages).toBeGreaterThanOrEqual(AFTERIMAGES.least);
      expect(star.afterimages).toBeLessThanOrEqual(AFTERIMAGES.most);
    }
  });

  it("turns the stars into cards one after another, in the order they came", () => {
    const first = ZOOM_START_MS + TURN_START_DELAY_MS;
    stars.forEach((star, order) => {
      const inLine = first + (order / VORTEX_STAR_COUNT) * TURN_SPAN_MS;
      expect(star.turnMs).toBeGreaterThanOrEqual(Math.round(inLine));
      expect(star.turnMs).toBeLessThanOrEqual(
        Math.round(inLine + TURN_JITTER_MS),
      );
    });
  });

  it("only closes in once every star is in place", () => {
    const lastArrival = Math.max(
      ...stars.map((star) => star.arriveMs + STAR_ARRIVE_MS),
    );
    expect(ZOOM_START_MS).toBeGreaterThanOrEqual(lastArrival - 50);
  });

  it("has every card turned before the view has closed in", () => {
    const lastTurned = Math.max(
      ...stars.map((star) => star.turnMs + STAR_TURN_MS),
    );
    expect(lastTurned).toBeLessThanOrEqual(ZOOM_START_MS + ZOOM_MS);
    expect(VORTEX_COMPLETE_MS).toBe(ZOOM_START_MS + ZOOM_MS);
  });

  it("blows a few paper scraps off the page once the wind rises", () => {
    const scraps = windScraps(seededRandom(3));
    expect(scraps).toHaveLength(WIND_SCRAP_COUNT);
    for (const scrap of scraps) {
      expect(scrap.delayMs).toBeGreaterThan(ZOOM_START_MS);
    }
  });

  it("looks the same for the same seed", () => {
    expect(vortexStars(seededRandom(7))).toEqual(vortexStars(seededRandom(7)));
  });
});

describe("letting go", () => {
  it("brings the cards down at once once the whirl is complete", () => {
    expect(releaseDelayMs(VORTEX_COMPLETE_MS)).toBe(0);
    expect(releaseDelayMs(VORTEX_COMPLETE_MS + 5_000)).toBe(0);
  });

  it("plays the rest of the whirl faster when let go early", () => {
    expect(releaseDelayMs(0)).toBe(
      Math.ceil(VORTEX_COMPLETE_MS / VORTEX_HURRY_RATE),
    );
    expect(releaseDelayMs(VORTEX_COMPLETE_MS - 1_000)).toBe(
      Math.ceil(1_000 / VORTEX_HURRY_RATE),
    );
    expect(VORTEX_HURRY_RATE).toBeGreaterThan(1);
  });

  it("lays every card flat near the table's middle, without swirling it", () => {
    for (const star of stars) {
      const reach = Math.hypot(star.spotX, star.spotY);
      expect(reach).toBeGreaterThanOrEqual(SETTLE.nearest - 1e-9);
      expect(reach).toBeLessThanOrEqual(SETTLE.furthest + 1e-9);
    }
  });

  it("gathers every card in a loose heap where the wheel opens, askew", () => {
    const heightShare = BOARD_HEIGHT_CQW / 100;
    for (const star of stars) {
      const x = star.heapShiftX + star.spotX;
      const y = star.heapShiftY + star.spotY;
      expect(Math.abs(50 + x - HEAP_CENTER.x)).toBeLessThanOrEqual(
        HEAP_SCATTER.x + 1e-9,
      );
      expect(
        Math.abs(50 + y / heightShare - HEAP_CENTER.y),
      ).toBeLessThanOrEqual(HEAP_SCATTER.y + 1e-9);
      expect(Math.abs(star.spotRoll + star.heapTurn)).toBeLessThanOrEqual(
        HEAP_SCATTER.rollDeg,
      );
    }
    expect(HEAP_CENTER.y).toBeGreaterThan(PILE_CENTER.y);
  });
});

describe("carrying a card's turn from the air to the table", () => {
  it("reads the rotation of a computed transform", () => {
    expect(rotationOf("none")).toBe(0);
    expect(rotationOf("matrix(1, 0, 0, 1, 0, 0)")).toBeCloseTo(0);
    expect(rotationOf("matrix(0, 1, -1, 0, 10, 20)")).toBeCloseTo(90);
    expect(rotationOf("matrix(0, -1, 1, 0, 0, 0)")).toBeCloseTo(-90);
    const turned = Math.cos(Math.PI / 6);
    expect(
      rotationOf(
        `matrix3d(${turned}, 0.5, 0, 0, -0.5, ${turned}, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)`,
      ),
    ).toBeCloseTo(30);
  });

  it("turns the short way round", () => {
    expect(shortestTurn(0)).toBe(0);
    expect(shortestTurn(190)).toBe(-170);
    expect(shortestTurn(-190)).toBe(170);
    expect(shortestTurn(-350)).toBe(10);
    expect(shortestTurn(720 + 45)).toBe(45);
  });
});
