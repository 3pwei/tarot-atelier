import { describe, expect, it } from "vitest";
import {
  PixelCanvas,
  pixelPaths,
  type PixelImage,
} from "@/presentation/components/cards/pixel/pixelCanvas";

/** Paints the path runs back into a grid, to check they cover each pixel once. */
function repaint(image: PixelImage): number[] {
  const grid = new Array<number>(image.width * image.height).fill(-1);
  for (const [tone, path] of pixelPaths(image)) {
    for (const run of path.matchAll(/M(\d+) (\d+)h(\d+)/gu)) {
      const [, x, y, length] = run.map(Number);
      for (let i = 0; i < (length ?? 0); i++) {
        const index = (y ?? 0) * image.width + (x ?? 0) + i;
        expect(grid[index], `pixel ${index} drawn twice`).toBe(-1);
        grid[index] = tone;
      }
    }
  }
  return grid;
}

describe("PixelCanvas", () => {
  it("drops anything drawn off the grid", () => {
    const canvas = new PixelCanvas(4, 4, 0);
    canvas.rect(-2, -2, 10, 10, 1);
    expect([...canvas.toImage().tones]).toEqual(new Array(16).fill(1));
  });

  it("moves shapes drawn on a shifted stage", () => {
    const canvas = new PixelCanvas(5, 1, 0);
    canvas.shifted(2, (stage) => stage.dot(0, 0, 3));
    expect([...canvas.toImage().tones]).toEqual([0, 0, 3, 0, 0]);
  });

  it.each([
    [5, 7],
    [6, 8],
    [54, 81],
  ])(
    "completes a %i × %i picture so a half turn leaves it unchanged",
    (width, height) => {
      const canvas = new PixelCanvas(width, height, 0);
      canvas.rect(0, 0, width, Math.ceil(height / 2), 0);
      canvas.dot(1, 1, 2);
      canvas.dot(0, 0, 3);
      canvas.completeHalfTurn();
      const { tones } = canvas.toImage();
      const last = tones.length - 1;
      tones.forEach((tone, index) => expect(tone).toBe(tones[last - index]));
      expect(tones[last]).toBe(3);
    },
  );

  it("fills a unit-box polygon where pixel centres fall inside it", () => {
    const canvas = new PixelCanvas(4, 4, 0);
    const lowerLeft = [
      { x: 0, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 1 },
    ];
    canvas.polygons([lowerLeft], 0, 0, 4, 1, 1);
    const { tones } = canvas.toImage();
    expect(tones[3 * 4 + 0]).toBe(1);
    expect(tones[0 * 4 + 3]).toBe(0);
  });
});

describe("pixelPaths", () => {
  it("covers every pixel exactly once, in its own tone", () => {
    const canvas = new PixelCanvas(7, 5, 0);
    canvas.disc(3, 2, 2, 1);
    canvas.line(0, 4, 6, 0, 2);
    const image = canvas.toImage();
    expect(repaint(image)).toEqual([...image.tones]);
  });
});
