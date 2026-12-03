import { MAX_DESIGNED_POSITIONS } from "@/domain/spread/design/designLimits";
import type { TablePoint } from "@/domain/spread/types";

/**
 * The shapes a designed spread may take. Each one reads its positions in a
 * fixed order, so whoever fills them (a person or a model) knows which
 * place each position lands on:
 *
 * - `line`: left to right, as time runs.
 * - `fork`: a starting point, then the two paths in turn (upper, lower,
 *   upper…); an odd one out closes the fork on the right.
 * - `facing`: two columns face each other in turn (left, right, left…);
 *   an odd one out sits between them.
 * - `cross`: the centre, then left, right, above and below.
 * - `circle`: clockwise from twelve o'clock.
 * - `pyramid`: row by row from the top, each row left to right.
 */
export const SPREAD_SHAPE_IDS = [
  "line",
  "fork",
  "facing",
  "cross",
  "circle",
  "pyramid",
] as const;

export type SpreadShapeId = (typeof SPREAD_SHAPE_IDS)[number];

export interface SpreadShape {
  readonly id: SpreadShapeId;
  readonly minPositions: number;
  readonly maxPositions: number;
  /**
   * Table-relative centres, in reading order. Designs keep to the range
   * above; the built-in templates may lay out more (the circle has eight).
   */
  readonly place: (count: number) => readonly TablePoint[];
}

/** Room between neighbouring cards, in table-relative units. */
const COLUMN_STEP = 0.34;
const ROW_STEP = 0.5;

/** Four decimals keep layouts readable and stable when stored. */
const round = (value: number) => Number(value.toFixed(4));

const point = (x: number, y: number): TablePoint =>
  Object.freeze({ x: round(x), y: round(y) });

/** `count` places centred on `centre`, `step` apart, never past 0–1. */
function evenly(count: number, centre: number, step: number): number[] {
  const spacing = count > 1 ? Math.min(step, 1 / (count - 1)) : 0;
  return Array.from(
    { length: count },
    (_, order) => centre + (order - (count - 1) / 2) * spacing,
  );
}

function line(count: number): readonly TablePoint[] {
  return evenly(count, 0.5, COLUMN_STEP).map((x) => point(x, 0.5));
}

const FORK_PATHS = { upper: 0.2, lower: 0.8 } as const;

function fork(count: number): readonly TablePoint[] {
  const branches = count - 1;
  const pairs = Math.floor(branches / 2);
  const closes = branches % 2 === 1;
  const columns = evenly(1 + pairs + (closes ? 1 : 0), 0.5, COLUMN_STEP);
  const places = [point(columns[0] ?? 0.5, 0.5)];
  for (let pair = 1; pair <= pairs; pair += 1) {
    const x = columns[pair] ?? 0.5;
    places.push(point(x, FORK_PATHS.upper), point(x, FORK_PATHS.lower));
  }
  if (closes) places.push(point(columns.at(-1) ?? 0.5, 0.5));
  return places;
}

const FACING_COLUMNS = { left: 0.2, right: 0.8 } as const;

function facing(count: number): readonly TablePoint[] {
  const rows = evenly(Math.floor(count / 2), 0.5, ROW_STEP);
  const places = rows.flatMap((y) => [
    point(FACING_COLUMNS.left, y),
    point(FACING_COLUMNS.right, y),
  ]);
  if (count % 2 === 1) places.push(point(0.5, 0.5));
  return places;
}

/** The five-card cross's places, which the built-in template also uses. */
const CROSS = [
  [0.5, 0.5],
  [0.24, 0.5],
  [0.76, 0.5],
  [0.5, 0],
  [0.5, 1],
] as const;

function cross(count: number): readonly TablePoint[] {
  return CROSS.slice(0, count).map(([x, y]) => point(x, y));
}

/** The circle template's ellipse, so a designed circle looks the same. */
const CIRCLE = { x: 0.5, y: 0.5, radiusX: 0.4, radiusY: 0.48 } as const;

function circle(count: number): readonly TablePoint[] {
  return Array.from({ length: count }, (_, order) => {
    const angle = (order / count) * Math.PI * 2 - Math.PI / 2;
    return point(
      CIRCLE.x + Math.cos(angle) * CIRCLE.radiusX,
      CIRCLE.y + Math.sin(angle) * CIRCLE.radiusY,
    );
  });
}

/** How many cards each row holds, top first, for each count. */
const PYRAMID_ROWS: Readonly<Record<number, readonly number[]>> = {
  3: [1, 2],
  4: [1, 3],
  5: [2, 3],
  6: [1, 2, 3],
};

function pyramid(count: number): readonly TablePoint[] {
  const rows = PYRAMID_ROWS[count] ?? [];
  const ys = evenly(rows.length, 0.5, ROW_STEP);
  return rows.flatMap((cards, row) =>
    evenly(cards, 0.5, COLUMN_STEP).map((x) => point(x, ys[row] ?? 0.5)),
  );
}

const PYRAMID_COUNTS = Object.keys(PYRAMID_ROWS).map(Number);

function shape(
  id: SpreadShapeId,
  minPositions: number,
  maxPositions: number,
  place: SpreadShape["place"],
): SpreadShape {
  return Object.freeze({
    id,
    minPositions,
    maxPositions: Math.min(maxPositions, MAX_DESIGNED_POSITIONS),
    place,
  });
}

export const SPREAD_SHAPES: Readonly<Record<SpreadShapeId, SpreadShape>> =
  Object.freeze({
    // More cards than these crowd one another at the standard card size.
    line: shape("line", 1, 6, line),
    fork: shape("fork", 3, MAX_DESIGNED_POSITIONS, fork),
    facing: shape("facing", 2, MAX_DESIGNED_POSITIONS, facing),
    cross: shape("cross", 4, CROSS.length, cross),
    circle: shape("circle", 3, 5, circle),
    pyramid: shape("pyramid", 3, Math.max(...PYRAMID_COUNTS), pyramid),
  });

export function isSpreadShapeId(value: string): value is SpreadShapeId {
  return (SPREAD_SHAPE_IDS as readonly string[]).includes(value);
}

export function fitsShape(shape: SpreadShape, count: number): boolean {
  return (
    Number.isInteger(count) &&
    count >= shape.minPositions &&
    count <= shape.maxPositions
  );
}
