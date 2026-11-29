/**
 * The star vortex: while the deck is held, gold stars spiral in from every
 * side of the page in waves, one, then two, four, eight and then all the
 * rest, gathering into a whirlwind seen from above. The view then closes in,
 * a wind blows out of the page, and the stars turn one after another into
 * cards that whirl on. Letting go stops the whirl: every card floats down
 * flat onto the middle of the table, then they gather in a loose heap where
 * the wheel opens.
 *
 * Each star stands for one card. A few dozen stand in for the deck, so the
 * motion stays light; the real order is decided by the pile when the shuffle
 * completes. Every number here is a percentage of the table (x of its width,
 * y of its height) or a time, so the stylesheet can scale it with the table.
 */

import { BOARD_HEIGHT_CQW } from "@/presentation/components/spread/boardGeometry";

/** Where the pack lies, in percent of the table. */
export const PILE_CENTER = Object.freeze({ x: 50, y: 48 });

/** The whirlwind's eye, in percent of the table. */
export const VORTEX_CENTER = Object.freeze({ x: 50, y: 54 });

/** Where the cards gather when the deck is let go: where the wheel opens. */
export const HEAP_CENTER = Object.freeze({ x: 50, y: 88 });

/** Stars, and so cards, in the air: forty measured slower on a throttled desktop. */
export const VORTEX_STAR_COUNT = 32;

/**
 * The stars arrive in waves: how many are in the air once each wave has
 * set off, and when it sets off after the deck is first held. The first
 * waves follow so closely that one has not reached its place before the
 * next sets off; the last brings every remaining star at once.
 */
export const VORTEX_WAVES: readonly {
  readonly total: number;
  readonly startMs: number;
}[] = Object.freeze([
  { total: 1, startMs: 0 },
  { total: 2, startMs: 300 },
  { total: 4, startMs: 550 },
  { total: 8, startMs: 800 },
  { total: VORTEX_STAR_COUNT, startMs: 1_080 },
]);

/** A star's spiral from the page's edge to its place in the whirl. */
export const STAR_ARRIVE_MS = 700;

/** How far round a star turns on its way in. */
export const STAR_ARRIVE_TURN_DEG = 126;

/**
 * Where a star sets off, from the whirl's eye, in percent of the table's
 * width before the view closes in: past every edge of the page.
 */
export const STAR_START_REACH = 210;

/** The last wave's stars set off within this much of each other. */
export const LAST_WAVE_SPREAD_MS = 200;

/** Once every star is in place, the view starts to close in. */
export const ZOOM_START_MS =
  VORTEX_WAVES[VORTEX_WAVES.length - 1]!.startMs +
  LAST_WAVE_SPREAD_MS +
  STAR_ARRIVE_MS -
  50;

/** Closing in, from far above the page to the whirl itself. */
export const ZOOM_MS = 2_400;

/** How large the whirl looks before the view closes in. */
export const ZOOM_FROM_SCALE = 0.3;

/** The stars turn into cards, one after another, this soon into the zoom. */
export const TURN_START_DELAY_MS = 150;

/** From the first star turning into a card to the last setting off. */
export const TURN_SPAN_MS = 1_000;

/** Up to this much later than its turn in line, so no two go together. */
export const TURN_JITTER_MS = 120;

/** One star turning into a card: it shrinks to a point, a card turns edge-on into view. */
export const STAR_TURN_MS = 500;

/** The wind is felt once the view is this far in. */
export const WIND_FROM_ZOOM_SHARE = 0.35;

/**
 * The whirl is complete once the view has closed in: a person who lets go
 * earlier sees the rest at this many times the speed before the cards come
 * down, and a quick tap sees it all that fast.
 */
export const VORTEX_COMPLETE_MS = ZOOM_START_MS + ZOOM_MS;
export const VORTEX_HURRY_RATE = 2.5;

/** How long to wait, after letting go at `heldMs`, before the cards come down. */
export function releaseDelayMs(heldMs: number): number {
  const left = VORTEX_COMPLETE_MS - Math.max(0, heldMs);
  return left > 0 ? Math.ceil(left / VORTEX_HURRY_RATE) : 0;
}

/**
 * One ring of the whirlwind, seen from above: a circle round the eye.
 * Inner rings turn faster; every ring turns the same way.
 */
export interface VortexRing {
  /** Radius, in percent of the table's width, once the view has closed in. */
  readonly radius: number;
  /** One full turn at its steady pace. */
  readonly turnMs: number;
  /** Its gusts: an uneven extra turn that makes its pace rise and fall. */
  readonly gustMs: number;
  /** How far the ring's centre drifts about, in percent of the table's width. */
  readonly drift: number;
  /** Cards on it as a share of the deck's card on the table. */
  readonly cardShare: number;
  /** Its share of the stars, the outer rings holding more. */
  readonly weight: number;
}

export const VORTEX_RINGS: readonly VortexRing[] = Object.freeze([
  {
    radius: 7,
    turnMs: 1_100,
    gustMs: 2_300,
    drift: 0.6,
    cardShare: 0.34,
    weight: 8,
  },
  {
    radius: 12.5,
    turnMs: 1_400,
    gustMs: 2_900,
    drift: 1.4,
    cardShare: 0.4,
    weight: 12,
  },
  {
    radius: 18,
    turnMs: 1_800,
    gustMs: 3_100,
    drift: 2.2,
    cardShare: 0.46,
    weight: 16,
  },
  {
    radius: 24,
    turnMs: 2_300,
    gustMs: 3_700,
    drift: 3,
    cardShare: 0.52,
    weight: 20,
  },
  {
    radius: 29.5,
    turnMs: 2_900,
    gustMs: 4_300,
    drift: 3.8,
    cardShare: 0.58,
    weight: 22,
  },
]);

/** How unruly each card is on its ring, by up to these amounts. */
export const VORTEX_SCATTER = Object.freeze({
  /** Off its ring's radius, in percent of the table's width. */
  radius: 2.6,
  /** Share of the ring's card size a card is larger or smaller. */
  size: 0.2,
  /** Turned off the ring's line, in degrees. */
  tiltDeg: 40,
  /** Turned edge-on: the narrowest a card may look, as a share of its width. */
  narrowest: 0.3,
});

/**
 * Each card trails fading copies of itself, each this share of the card's
 * width behind the one before. They are part of the card's own picture, so
 * they cost no layer or motion of their own.
 */
export const AFTERIMAGES = Object.freeze({
  least: 1,
  most: 3,
  step: 0.55,
});

/** Paper scraps blown off the page by the wind. */
export const WIND_SCRAP_COUNT = 8;
export const WIND_SCRAP_MS = 1_100;

/** Where the cards come down, round the middle of the table. */
export const SETTLE = Object.freeze({
  /** Nearest and furthest from the middle, in percent of the table's width. */
  nearest: 2,
  furthest: 14,
  /** Spaced by the golden angle, so no two cards line up. */
  stepRad: 2.399963,
});

/** Cards in the loose heap stray from its centre and lie askew by up to these. */
export const HEAP_SCATTER = Object.freeze({
  x: 14,
  y: 5,
  rollDeg: 28,
});

export interface VortexStar {
  readonly ring: number;
  /** Where round its ring it circles, in degrees. */
  readonly angle: number;
  /** Its own circle's radius, in percent of the table's width. */
  readonly radius: number;
  /** When it sets off from the page's edge. */
  readonly arriveMs: number;
  /** When it starts turning into a card. */
  readonly turnMs: number;
  /** Its card's size, as a share of the deck's card on the table. */
  readonly cardScale: number;
  /** Its card turned off the ring's line, and how edge-on it looks. */
  readonly tilt: number;
  readonly narrow: number;
  /** Fading copies trailing the card. */
  readonly afterimages: number;
  /** The star's own spin, one turn, and where its twinkle starts. */
  readonly spinMs: number;
  readonly twinkleDelayMs: number;
  /** Where the card lies after coming down, and how it reaches the heap. */
  readonly spotX: number;
  readonly spotY: number;
  readonly spotRoll: number;
  readonly heapShiftX: number;
  readonly heapShiftY: number;
  readonly heapTurn: number;
}

export interface WindScrap {
  /** The direction it is blown, in degrees, and its size. */
  readonly angle: number;
  readonly size: number;
  /** When it sets off, after the deck is first held. */
  readonly delayMs: number;
}

/**
 * A small deterministic generator, so a shuffle's look is reproducible in
 * tests. It only decides how cards look in the air, never which is drawn.
 */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function between(random: () => number, low: number, high: number): number {
  return low + random() * (high - low);
}

/** Which wave the `order`-th star belongs to. */
export function waveOf(order: number): number {
  const index = VORTEX_WAVES.findIndex((wave) => order < wave.total);
  return index < 0 ? VORTEX_WAVES.length - 1 : index;
}

/** How many stars each ring holds, in proportion to its weight. */
export function ringCounts(total: number): readonly number[] {
  const weights = VORTEX_RINGS.map((ring) => ring.weight);
  const sum = weights.reduce((all, weight) => all + weight, 0);
  const counts = weights.map((weight) => Math.floor((total * weight) / sum));
  let left = total - counts.reduce((all, count) => all + count, 0);
  for (let index = counts.length - 1; left > 0; index -= 1, left -= 1) {
    counts[index] = (counts[index] ?? 0) + 1;
  }
  return counts;
}

/**
 * Every star, in the order they arrive. The first stars go to the inner
 * rings, so the whirl grows outward from its eye; each ring's stars are
 * spaced unevenly round it.
 */
export function vortexStars(random: () => number): readonly VortexStar[] {
  const counts = ringCounts(VORTEX_STAR_COUNT);
  const rings = counts.flatMap((count, ring) => {
    let angle = random() * 360;
    return Array.from({ length: count }, () => {
      angle += (360 / count) * between(random, 0.6, 1.4);
      return { ring, angle: Math.round(angle % 360) };
    });
  });
  return rings.map(({ ring, angle }, order) => {
    const spread = (amount: number) => between(random, -amount, amount);
    const wave = waveOf(order);
    const last = wave === VORTEX_WAVES.length - 1;
    return {
      ring,
      angle,
      radius: round2(
        VORTEX_RINGS[ring]!.radius + spread(VORTEX_SCATTER.radius),
      ),
      arriveMs: Math.round(
        VORTEX_WAVES[wave]!.startMs +
          (last ? random() * LAST_WAVE_SPREAD_MS : 0),
      ),
      turnMs: Math.round(
        ZOOM_START_MS +
          TURN_START_DELAY_MS +
          (order / VORTEX_STAR_COUNT) * TURN_SPAN_MS +
          random() * TURN_JITTER_MS,
      ),
      cardScale: round2(
        VORTEX_RINGS[ring]!.cardShare * (1 + spread(VORTEX_SCATTER.size)),
      ),
      tilt: Math.round(spread(VORTEX_SCATTER.tiltDeg)),
      narrow: round2(between(random, VORTEX_SCATTER.narrowest, 1)),
      afterimages: Math.floor(
        between(random, AFTERIMAGES.least, AFTERIMAGES.most + 1),
      ),
      spinMs: Math.round(between(random, 900, 2_000)),
      twinkleDelayMs: Math.round(-random() * 700),
      ...settle(order, random),
    };
  });
}

/** Scraps blown outward once the wind rises, each its own way. */
export function windScraps(random: () => number): readonly WindScrap[] {
  const windFrom = ZOOM_START_MS + ZOOM_MS * WIND_FROM_ZOOM_SHARE;
  return Array.from({ length: WIND_SCRAP_COUNT }, (_, index) => ({
    angle: Math.round((index / WIND_SCRAP_COUNT) * 360 + random() * 40),
    size: round2(between(random, 0.5, 1.2)),
    delayMs: Math.round(windFrom + (index / WIND_SCRAP_COUNT) * WIND_SCRAP_MS),
  }));
}

/** Percent of the table's height, as percent of its width. */
const HEIGHT_SHARE = BOARD_HEIGHT_CQW / 100;

/** Where the `order`-th card lies on the table and how it reaches the heap. */
function settle(order: number, random: () => number) {
  const spread = (amount: number) => between(random, -amount, amount);
  const angle = order * SETTLE.stepRad;
  const reach = between(random, SETTLE.nearest, SETTLE.furthest);
  const spotX = reach * Math.cos(angle);
  const spotY = reach * Math.sin(angle);
  const spotRoll = Math.round((angle * 180) / Math.PI + 90 + spread(20));
  const heapX = HEAP_CENTER.x - 50 + spread(HEAP_SCATTER.x);
  const heapY = (HEAP_CENTER.y - 50 + spread(HEAP_SCATTER.y)) * HEIGHT_SHARE;
  const heapRoll = Math.round(spread(HEAP_SCATTER.rollDeg));
  return {
    spotX,
    spotY,
    spotRoll,
    heapShiftX: heapX - spotX,
    heapShiftY: heapY - spotY,
    heapTurn: heapRoll - spotRoll,
  };
}

/**
 * The rotation, in degrees, of a computed CSS transform ("none" or a 2D or 3D
 * matrix): the angle its x axis is turned through.
 */
export function rotationOf(transform: string): number {
  const values = /^matrix(?:3d)?\(([^)]*)\)$/u.exec(transform.trim());
  if (!values) return 0;
  const [a = 1, b = 0] = values[1]!.split(",").map(Number);
  return (Math.atan2(b, a) * 180) / Math.PI;
}

/** The same turn as `degrees`, the short way round: within ±180°. */
export function shortestTurn(degrees: number): number {
  const turn = ((((degrees + 180) % 360) + 360) % 360) - 180;
  return Object.is(turn, -0) ? 0 : turn;
}
