/**
 * Geometry of the card back: an eclipse in ink on gold leaf. A black sun
 * with a bright rim sits in a corona of tapering rays and a ring of dots;
 * a crescent and two stars stand above it and, turned a half turn, below
 * it; the brand mark sits small in two opposite corners. Everything is
 * symmetric under a half turn, so a reversed card cannot be told apart by
 * its back.
 *
 * Every value is in the card's own viewBox units (`CARD_VIEWBOX`).
 */

import { CARD_VIEWBOX } from "./cardPalette";

const { width: WIDTH, height: HEIGHT } = CARD_VIEWBOX;

export const BACK_CENTER = Object.freeze({ x: WIDTH / 2, y: HEIGHT / 2 });

export interface BackPoint {
  readonly x: number;
  readonly y: number;
}

/** Where a point lands when the card is turned upside down. */
export function halfTurn(point: BackPoint): BackPoint {
  return { x: WIDTH - point.x, y: HEIGHT - point.y };
}

function polar(radius: number, angle: number): BackPoint {
  return {
    x: BACK_CENTER.x + Math.cos(angle) * radius,
    y: BACK_CENTER.y + Math.sin(angle) * radius,
  };
}

/** The black sun and its corona. */
export const ECLIPSE = Object.freeze({
  /** The black disc. */
  radius: 27,
  /** The bright rim just outside the disc. */
  rimRadius: 28.2,
  rimWidth: 2,
  /** The soft ink wash behind the corona. */
  washRadius: 78,
  /** Where every ray starts. */
  rayBase: 30,
  rayCount: 24,
});

/** The three ray lengths, longest every fourth ray, shortest every other. */
const RAY_SHAPES = Object.freeze({
  long: { length: 44, width: 3.6 },
  middle: { length: 34, width: 2.8 },
  short: { length: 22, width: 2.2 },
});

function rayShape(index: number) {
  if (index % 2 === 1) return RAY_SHAPES.short;
  return index % 4 === 0 ? RAY_SHAPES.long : RAY_SHAPES.middle;
}

/** Each ray is a wedge, wide at the disc and sharp at its tip. */
export interface CoronaRay {
  readonly base: readonly [BackPoint, BackPoint];
  readonly tip: BackPoint;
}

export function coronaRays(): readonly CoronaRay[] {
  return Array.from({ length: ECLIPSE.rayCount }, (_, index) => {
    const angle = (index / ECLIPSE.rayCount) * Math.PI * 2;
    const { length, width } = rayShape(index);
    const across = angle + Math.PI / 2;
    const foot = polar(ECLIPSE.rayBase, angle);
    const half = width / 2;
    return {
      base: [
        {
          x: foot.x + Math.cos(across) * half,
          y: foot.y + Math.sin(across) * half,
        },
        {
          x: foot.x - Math.cos(across) * half,
          y: foot.y - Math.sin(across) * half,
        },
      ],
      tip: polar(ECLIPSE.rayBase + length, angle),
    };
  });
}

/** Twelve dots on an upright oval round the corona. */
export const DOT_RING = Object.freeze({
  count: 12,
  radiusX: 78,
  radiusY: 94,
  /** Turned off the axes so no dot sits on the crescent's line. */
  offset: 0.13,
  dotRadius: 1.5,
});

export function ringDots(): readonly BackPoint[] {
  return Array.from({ length: DOT_RING.count }, (_, index) => {
    const angle = (index / DOT_RING.count) * Math.PI * 2 + DOT_RING.offset;
    return {
      x: BACK_CENTER.x + Math.cos(angle) * DOT_RING.radiusX,
      y: BACK_CENTER.y + Math.sin(angle) * DOT_RING.radiusY,
    };
  });
}

/** The crescent above the eclipse, horns up; its twin below is turned. */
export const CRESCENT = Object.freeze({
  center: { x: WIDTH / 2, y: 36 },
  radius: 12,
  /** The bite's offset and size, as shares of the radius. */
  biteOffset: 0.42,
  biteRadius: 1.02,
});

/**
 * The crescent's outline, centred on its own origin with its belly down:
 * the disc's far side, then the bite's edge back again.
 */
export function crescentPath(): string {
  const { radius, biteOffset, biteRadius } = CRESCENT;
  const offset = radius * biteOffset;
  const bite = radius * biteRadius;
  const meetX =
    (offset * offset + radius * radius - bite * bite) / (2 * offset);
  const meetY = Math.sqrt(radius * radius - meetX * meetX);
  // Drawn with the bite to the right, then turned so the horns point up.
  const turn = (x: number, y: number) => `${y.toFixed(3)} ${(-x).toFixed(3)}`;
  return [
    `M${turn(meetX, -meetY)}`,
    `A${radius} ${radius} 0 1 0 ${turn(meetX, meetY)}`,
    `A${bite.toFixed(3)} ${bite.toFixed(3)} 0 0 1 ${turn(meetX, -meetY)}`,
    "Z",
  ].join(" ");
}

/** The two four-pointed stars flanking the upper crescent. */
export const UPPER_STARS: readonly BackPoint[] = Object.freeze([
  { x: 59, y: 42 },
  { x: 141, y: 42 },
]);

/** A four-pointed star's arm length and waist. */
export const STAR_SHAPE = Object.freeze({ arm: 4.6, waist: 1.05 });

export function fourPointStarPath(center: BackPoint): string {
  const { arm, waist } = STAR_SHAPE;
  const { x, y } = center;
  return [
    `M${x} ${y - arm}`,
    `L${x + waist} ${y}`,
    `L${x} ${y + arm}`,
    `L${x - waist} ${y}`,
    "Z",
    `M${x - arm} ${y}`,
    `L${x} ${y + waist}`,
    `L${x + arm} ${y}`,
    `L${x} ${y - waist}`,
    "Z",
  ].join(" ");
}

/** The card's printed border: a heavy rule and a fine one inside it. */
export const BACK_BORDER = Object.freeze({
  outerInset: 2,
  outerWidth: 3,
  outerCorner: 11,
  innerInset: 12,
  innerWidth: 1.5,
  innerCorner: 6,
});

/** The brand mark in the bottom-right corner; its twin sits top-left. */
export const CORNER_MARK = Object.freeze({
  center: { x: 175.5, y: 277.5 },
  width: 20,
});

/** Flourishes in the two corners without a mark: top-right, then its twin. */
export const CORNER_FLOURISH = Object.freeze({
  corner: { x: WIDTH - 12, y: 12 },
  reach: 20,
  dotRadius: 3,
});

/** Specks of ink in the leaf, laid out once and mirrored by a half turn. */
export function leafSpecks(count: number): readonly BackPoint[] {
  const half: BackPoint[] = [];
  let seed = 11;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  while (half.length < count / 2) {
    half.push({ x: 6 + next() * (WIDTH - 12), y: 6 + next() * (HEIGHT - 12) });
  }
  return [...half, ...half.map(halfTurn)];
}

export const LEAF_SPECK_COUNT = 120;
