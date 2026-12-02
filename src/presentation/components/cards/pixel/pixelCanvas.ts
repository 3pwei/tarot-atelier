import type { MarkPoint } from "@/presentation/components/cards/brandMark";

/** A finished pixel picture: one tone index per pixel, row by row. */
export interface PixelImage {
  readonly width: number;
  readonly height: number;
  readonly tones: Readonly<Uint8Array>;
}

/**
 * Round shapes are filled where x² + y² ≤ r² + r·ROUNDNESS: a little past the
 * exact circle, so small discs read as round rather than as diamonds.
 */
const ROUNDNESS = 0.6;
/** How many dots draw a ring, per pixel of its radius. */
const RING_DOTS_PER_RADIUS = 8;

/**
 * A pixel grid to draw on in tones (palette indices). Every shape snaps to
 * whole pixels and anything outside the grid is dropped, so drawings can be
 * written in plain coordinates. `offsetX` shifts every shape, so a picture
 * drawn for a narrower card can be centred on this one.
 */
export class PixelCanvas {
  readonly width: number;
  readonly height: number;
  readonly #tones: Uint8Array;
  #offsetX = 0;

  constructor(width: number, height: number, background: number) {
    this.width = width;
    this.height = height;
    this.#tones = new Uint8Array(width * height).fill(background);
  }

  /** Draws `paint` with every shape moved right by `offsetX`. */
  shifted(offsetX: number, paint: (canvas: PixelCanvas) => void): void {
    const previous = this.#offsetX;
    this.#offsetX = previous + offsetX;
    paint(this);
    this.#offsetX = previous;
  }

  dot(x: number, y: number, tone: number): void {
    const column = Math.round(x + this.#offsetX);
    const row = Math.round(y);
    if (column < 0 || row < 0 || column >= this.width || row >= this.height) {
      return;
    }
    this.#tones[row * this.width + column] = tone;
  }

  rect(x: number, y: number, width: number, height: number, tone: number) {
    const top = Math.round(y);
    const left = Math.round(x);
    const bottom = Math.round(y + height);
    const right = Math.round(x + width);
    for (let row = top; row < bottom; row++) {
      for (let column = left; column < right; column++) {
        this.dot(column, row, tone);
      }
    }
  }

  /** A one-pixel outline of a rectangle. */
  frame(x: number, y: number, width: number, height: number, tone: number) {
    for (let column = x; column < x + width; column++) {
      this.dot(column, y, tone);
      this.dot(column, y + height - 1, tone);
    }
    for (let row = y; row < y + height; row++) {
      this.dot(x, row, tone);
      this.dot(x + width - 1, row, tone);
    }
  }

  disc(cx: number, cy: number, radius: number, tone: number) {
    this.oval(cx, cy, radius, radius, tone);
  }

  oval(cx: number, cy: number, rx: number, ry: number, tone: number) {
    for (let j = -ry; j <= ry; j++) {
      for (let i = -rx; i <= rx; i++) {
        const inside =
          rx === ry
            ? i * i + j * j <= rx * rx + rx * ROUNDNESS
            : (i * i) / (rx * rx) + (j * j) / (ry * ry) <= 1.05;
        if (inside) this.dot(cx + i, cy + j, tone);
      }
    }
  }

  /** A dotted or solid ring; `every` keeps one dot in that many. */
  ring(
    cx: number,
    cy: number,
    rx: number,
    tone: number,
    options: { readonly ry?: number; readonly every?: number } = {},
  ) {
    const ry = options.ry ?? rx;
    const every = options.every ?? 1;
    const dots = Math.round(Math.max(rx, ry) * RING_DOTS_PER_RADIUS);
    for (let index = 0; index < dots; index += every) {
      const angle = (index / dots) * Math.PI * 2;
      this.dot(cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry, tone);
    }
  }

  /** A disc with a second disc, moved by (biteX, biteY), taken out of it. */
  crescent(
    cx: number,
    cy: number,
    radius: number,
    biteX: number,
    biteY: number,
    tone: number,
  ) {
    const reach = radius * radius + radius * ROUNDNESS;
    for (let j = -radius; j <= radius; j++) {
      for (let i = -radius; i <= radius; i++) {
        const inDisc = i * i + j * j <= reach;
        const inBite = (i - biteX) ** 2 + (j - biteY) ** 2 <= reach;
        if (inDisc && !inBite) this.dot(cx + i, cy + j, tone);
      }
    }
  }

  /** A line from one pixel to another; `every` keeps one pixel in that many. */
  line(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    tone: number,
    every = 1,
  ) {
    let x = Math.round(x0);
    let y = Math.round(y0);
    const endX = Math.round(x1);
    const endY = Math.round(y1);
    const dx = Math.abs(endX - x);
    const dy = -Math.abs(endY - y);
    const stepX = x < endX ? 1 : -1;
    const stepY = y < endY ? 1 : -1;
    let error = dx + dy;
    for (let index = 0; ; index++) {
      if (index % every === 0) this.dot(x, y, tone);
      if (x === endX && y === endY) return;
      const twice = 2 * error;
      if (twice >= dy) {
        error += dy;
        x += stepX;
      }
      if (twice <= dx) {
        error += dx;
        y += stepY;
      }
    }
  }

  /** A plus-shaped twinkle with arms `arm` pixels long. */
  twinkle(cx: number, cy: number, arm: number, tone: number) {
    for (let index = -arm; index <= arm; index++) {
      this.dot(cx + index, cy, tone);
      this.dot(cx, cy + index, tone);
    }
  }

  /** A filled triangle through three corners, given as x, y pairs. */
  triangle(
    ax: number,
    ay: number,
    bx: number,
    by: number,
    cx: number,
    cy: number,
    tone: number,
  ) {
    const side = (
      px: number,
      py: number,
      fromX: number,
      fromY: number,
      toX: number,
      toY: number,
    ) => (toX - fromX) * (py - fromY) - (toY - fromY) * (px - fromX);
    for (
      let y = Math.floor(Math.min(ay, by, cy));
      y <= Math.max(ay, by, cy);
      y++
    ) {
      for (
        let x = Math.floor(Math.min(ax, bx, cx));
        x <= Math.max(ax, bx, cx);
        x++
      ) {
        const ab = side(x + 0.5, y + 0.5, ax, ay, bx, by);
        const bc = side(x + 0.5, y + 0.5, bx, by, cx, cy);
        const ca = side(x + 0.5, y + 0.5, cx, cy, ax, ay);
        const inside =
          (ab >= 0 && bc >= 0 && ca >= 0) || (ab <= 0 && bc <= 0 && ca <= 0);
        if (inside) this.dot(x, y, tone);
      }
    }
  }

  /**
   * Fills polygons given in a unit box, scaled to `width` pixels and placed
   * at (left, top). A pixel is filled when its centre lies inside.
   */
  polygons(
    shapes: readonly (readonly MarkPoint[])[],
    left: number,
    top: number,
    width: number,
    aspect: number,
    tone: number,
  ) {
    const height = Math.ceil(width * aspect);
    for (let row = 0; row < height; row++) {
      for (let column = 0; column < width; column++) {
        const centre = { x: (column + 0.5) / width, y: (row + 0.5) / width };
        if (shapes.some((shape) => containsPoint(shape, centre))) {
          this.dot(left + column, top + row, tone);
        }
      }
    }
  }

  /** Makes the picture the same under a half turn, from its first half. */
  completeHalfTurn(): void {
    const last = this.#tones.length - 1;
    for (let index = Math.floor(last / 2) + 1; index <= last; index++) {
      this.#tones[index] = this.#tones[last - index] ?? 0;
    }
  }

  toImage(): PixelImage {
    return {
      width: this.width,
      height: this.height,
      tones: Uint8Array.from(this.#tones),
    };
  }
}

/** Even-odd test: is `point` inside `polygon`? */
function containsPoint(polygon: readonly MarkPoint[], point: MarkPoint) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i];
    const b = polygon[j];
    if (!a || !b) continue;
    const crosses =
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x;
    if (crosses) inside = !inside;
  }
  return inside;
}

/**
 * The picture as one SVG path per tone, each a run of whole-pixel boxes, in
 * the image's own pixel units. Fewer, longer runs keep the markup small.
 */
export function pixelPaths(image: PixelImage): ReadonlyMap<number, string> {
  const runs = new Map<number, string[]>();
  for (let row = 0; row < image.height; row++) {
    let start = 0;
    for (let column = 1; column <= image.width; column++) {
      const tone = image.tones[row * image.width + start];
      const next =
        column < image.width ? image.tones[row * image.width + column] : -1;
      if (next === tone || tone === undefined) continue;
      const list = runs.get(tone) ?? [];
      list.push(`M${start} ${row}h${column - start}v1h${start - column}z`);
      runs.set(tone, list);
      start = column;
    }
  }
  return new Map([...runs].map(([tone, list]) => [tone, list.join("")]));
}
