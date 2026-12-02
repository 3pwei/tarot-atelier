import { PixelCanvas } from "@/presentation/components/cards/pixel/pixelCanvas";
import { writeCentred } from "@/presentation/components/cards/pixel/pixelFont";
import { Tone } from "@/presentation/components/cards/pixel/pixelTones";

const { Ink, Sky, Dusk, Gold, Skin, Rose, Cocoa, Cream, Mint } = Tone;

/** A pixel card is 54 × 81: the 2 : 3 of every card, at a pixel-art size. */
export const PIXEL_CARD = Object.freeze({ width: 54, height: 81 });

/**
 * Pictures are drawn on a 48-pixel-wide stage centred on the card, so every
 * drawing below speaks in stage coordinates.
 */
const STAGE_OFFSET = (PIXEL_CARD.width - 48) / 2;
/** The window the picture shows through, in card coordinates. */
const PICTURE = Object.freeze({ left: 6, top: 13, width: 42, height: 54 });
/** Stage coordinates of the picture's left and right edges. */
export const STAGE_LEFT = PICTURE.left - STAGE_OFFSET;
export const STAGE_RIGHT = STAGE_LEFT + PICTURE.width;
const GROUND_TOP = 59;
const NUMERAL_TOP = 5;
const ORNAMENT_ROW = 73;

/** A blank face: the frame, the numeral or rank, and the night sky. */
export function blankFace(numeral: string): PixelCanvas {
  const card = new PixelCanvas(PIXEL_CARD.width, PIXEL_CARD.height, Ink);
  const { width, height } = PIXEL_CARD;
  card.frame(1, 1, width - 2, height - 2, Gold);
  card.frame(3, 3, width - 6, height - 6, Dusk);
  writeCentred(card, numeral, width, NUMERAL_TOP, Gold);
  card.rect(PICTURE.left, PICTURE.top, PICTURE.width, PICTURE.height, Sky);
  card.frame(
    PICTURE.left - 1,
    PICTURE.top - 1,
    PICTURE.width + 2,
    PICTURE.height + 2,
    Dusk,
  );
  heart(card, 10, ORNAMENT_ROW, Rose);
  heart(card, width - 10, ORNAMENT_ROW, Rose);
  card.dot(width / 2, ORNAMENT_ROW, Gold);
  onStage(card, (stage) => {
    sparkle(stage, 11, 19, Cream);
    stage.dot(37, 17, Mint);
    stage.dot(30, 15, Gold);
  });
  return card;
}

/** Draws in stage coordinates. */
export function onStage(
  card: PixelCanvas,
  paint: (stage: PixelCanvas) => void,
): void {
  card.shifted(STAGE_OFFSET, paint);
}

/** Flat ground with tufts of grass and a few flowers, across the stage. */
export function ground(
  stage: PixelCanvas,
  from = STAGE_LEFT,
  to = STAGE_RIGHT,
): void {
  stage.rect(
    from,
    GROUND_TOP,
    to - from,
    PICTURE.top + PICTURE.height - GROUND_TOP,
    Dusk,
  );
  stage.rect(from, GROUND_TOP, to - from, 1, Mint);
  for (let x = from + 2; x < to - 1; x += 6) {
    stage.dot(x, GROUND_TOP - 1, Mint);
    stage.dot(x + 1, GROUND_TOP - 2, Mint);
  }
  for (let x = from + 5; x < to - 1; x += 11) {
    stage.dot(x, GROUND_TOP - 2, Rose);
    stage.dot(x, GROUND_TOP - 1, Mint);
  }
}

export function heart(canvas: PixelCanvas, x: number, y: number, tone: number) {
  canvas.rect(x - 2, y - 1, 2, 2, tone);
  canvas.rect(x + 1, y - 1, 2, 2, tone);
  canvas.rect(x - 2, y, 5, 1, tone);
  canvas.rect(x - 1, y + 1, 3, 1, tone);
  canvas.dot(x, y + 2, tone);
}

export function bigHeart(
  canvas: PixelCanvas,
  x: number,
  y: number,
  tone: number,
) {
  canvas.disc(x - 3, y - 1, 3, tone);
  canvas.disc(x + 3, y - 1, 3, tone);
  canvas.triangle(x - 6, y, x + 6, y, x, y + 7, tone);
}

export function sparkle(
  canvas: PixelCanvas,
  x: number,
  y: number,
  tone: number,
) {
  canvas.twinkle(x, y, 1, tone);
}

export function cloud(canvas: PixelCanvas, x: number, y: number) {
  canvas.oval(x, y, 5, 2, Cream);
  canvas.disc(x - 2, y - 2, 2, Cream);
  canvas.disc(x + 2, y - 2, 2, Cream);
}

export type Mood = "happy" | "sad" | "asleep" | "surprised";

export type Hat =
  | "none"
  | "jester"
  | "wizard"
  | "moon"
  | "wreath"
  | "stars"
  | "crown"
  | "papal"
  | "helmet"
  | "horns"
  | "headband"
  | "brimmed";

export interface FaceLook {
  /** `null` for no hair, as under a hood. */
  readonly hair?: number | null;
  readonly skin?: number;
  readonly mood?: Mood;
  readonly skull?: boolean;
}

/** A round face with big shining eyes and blushing cheeks. */
export function face(
  canvas: PixelCanvas,
  x: number,
  y: number,
  look: FaceLook = {},
): void {
  canvas.disc(x, y, 6, look.skin ?? Skin);
  const hair = look.hair === undefined ? Cocoa : look.hair;
  if (hair !== null) {
    for (let j = -6; j <= -2; j++) {
      for (let i = -6; i <= 6; i++) {
        if (i * i + j * j > 39.6) continue;
        // A fringe: every other pixel on its last row.
        if (j === -2 && Math.abs(i + x) % 2 === 1) continue;
        canvas.dot(x + i, y + j, hair);
      }
    }
    canvas.rect(x - 6, y, 1, 2, hair);
    canvas.rect(x + 6, y, 1, 2, hair);
  }
  if (look.skull) {
    canvas.rect(x - 4, y, 3, 2, Ink);
    canvas.rect(x + 2, y, 3, 2, Ink);
    canvas.rect(x - 1, y + 4, 3, 1, Ink);
    return;
  }
  eyes(canvas, x, y, look.mood ?? "happy");
  canvas.rect(x - 5, y + 3, 2, 1, Rose);
  canvas.rect(x + 3, y + 3, 2, 1, Rose);
  mouth(canvas, x, y, look.mood ?? "happy");
}

function eyes(canvas: PixelCanvas, x: number, y: number, mood: Mood) {
  if (mood === "asleep") {
    canvas.line(x - 4, y + 1, x - 2, y + 1, Ink);
    canvas.line(x + 2, y + 1, x + 4, y + 1, Ink);
    return;
  }
  if (mood === "sad") {
    canvas.line(x - 4, y, x - 2, y + 1, Ink);
    canvas.line(x + 4, y, x + 2, y + 1, Ink);
    canvas.rect(x - 3, y + 2, 1, 2, Mint);
    return;
  }
  canvas.rect(x - 4, y, 2, 2, Ink);
  canvas.rect(x + 2, y, 2, 2, Ink);
  canvas.dot(x - 4, y, Cream);
  canvas.dot(x + 2, y, Cream);
}

function mouth(canvas: PixelCanvas, x: number, y: number, mood: Mood) {
  if (mood === "surprised") {
    canvas.rect(x - 1, y + 3, 2, 2, Ink);
  } else if (mood === "sad") {
    canvas.dot(x - 1, y + 4, Ink);
    canvas.dot(x, y + 3, Ink);
    canvas.dot(x + 1, y + 4, Ink);
  } else {
    canvas.dot(x, y + 3, Ink);
  }
}

export function hat(canvas: PixelCanvas, x: number, y: number, kind: Hat) {
  switch (kind) {
    case "jester":
      canvas.triangle(x - 6, y - 4, x + 6, y - 4, x + 9, y - 11, Rose);
      canvas.disc(x + 9, y - 11, 1, Cream);
      return;
    case "wizard":
      canvas.triangle(x - 7, y - 4, x + 7, y - 4, x + 1, y - 14, Dusk);
      sparkle(canvas, x + 1, y - 9, Gold);
      return;
    case "moon":
      canvas.crescent(x, y - 9, 3, 0, -1.6, Gold);
      canvas.disc(x, y - 9, 1, Gold);
      return;
    case "wreath":
      for (const [i, j, tone] of [
        [-5, -5, Rose],
        [-3, -7, Gold],
        [0, -8, Mint],
        [3, -7, Rose],
        [5, -5, Gold],
      ] as const) {
        canvas.disc(x + i, y + j, 1, tone);
      }
      return;
    case "stars":
      for (const [i, j] of [
        [-5, -6],
        [-2, -8],
        [2, -8],
        [5, -6],
      ] as const) {
        sparkle(canvas, x + i, y + j, Gold);
      }
      return;
    case "crown":
      canvas.rect(x - 4, y - 8, 9, 2, Gold);
      canvas.dot(x - 4, y - 9, Gold);
      canvas.dot(x, y - 10, Gold);
      canvas.dot(x + 4, y - 9, Gold);
      canvas.dot(x, y - 8, Rose);
      return;
    case "papal":
      canvas.rect(x - 3, y - 8, 7, 1, Gold);
      canvas.rect(x - 3, y - 10, 7, 1, Gold);
      canvas.rect(x - 2, y - 12, 5, 1, Gold);
      sparkle(canvas, x, y - 14, Cream);
      return;
    case "helmet":
      canvas.rect(x - 6, y - 6, 13, 3, Dusk);
      canvas.rect(x - 5, y - 7, 11, 1, Dusk);
      canvas.line(x, y - 8, x + 2, y - 10, Rose);
      return;
    case "horns":
      canvas.triangle(x - 5, y - 4, x - 3, y - 4, x - 6, y - 9, Rose);
      canvas.triangle(x + 3, y - 4, x + 5, y - 4, x + 6, y - 9, Rose);
      return;
    case "headband":
      canvas.rect(x - 6, y - 3, 13, 1, Rose);
      canvas.disc(x + 6, y - 4, 1, Mint);
      return;
    case "brimmed":
      canvas.rect(x - 7, y - 4, 15, 1, Rose);
      canvas.rect(x - 4, y - 8, 9, 4, Rose);
      canvas.rect(x - 4, y - 5, 9, 1, Gold);
      return;
    case "none":
      return;
  }
}

export interface Character extends FaceLook {
  readonly robe?: number;
  readonly hat?: Hat;
  readonly hood?: number;
  readonly beard?: boolean;
  readonly halo?: boolean;
  /** Feathered wings, as on angels. */
  readonly wings?: boolean;
  /** Bat wings, as on the Devil. */
  readonly batWings?: boolean;
  /** Only the head shows, as over a wall or out of a cloud. */
  readonly headOnly?: boolean;
}

/** A two-heads-tall character: a big round head on a small round body. */
export function character(
  canvas: PixelCanvas,
  x: number,
  y: number,
  who: Character = {},
): void {
  if (who.wings) {
    canvas.triangle(x - 5, y + 8, x - 14, y + 2, x - 8, y + 14, Cream);
    canvas.triangle(x + 5, y + 8, x + 14, y + 2, x + 8, y + 14, Cream);
  }
  if (who.batWings) {
    canvas.triangle(x - 5, y + 6, x - 14, y, x - 10, y + 12, Ink);
    canvas.triangle(x + 5, y + 6, x + 14, y, x + 10, y + 12, Ink);
  }
  if (who.halo) canvas.ring(x, y - 1, 8, Gold, { every: 2 });
  if (who.hood !== undefined) canvas.disc(x, y, 8, who.hood);
  if (!who.headOnly) {
    canvas.oval(x, y + 10, 5, 5, who.robe ?? Rose);
    canvas.disc(x - 6, y + 9, 1, Skin);
    canvas.disc(x + 6, y + 9, 1, Skin);
    canvas.oval(x - 2, y + 15, 1, 1, Ink);
    canvas.oval(x + 2, y + 15, 1, 1, Ink);
  }
  if (who.beard) {
    face(canvas, x, y, { ...who, hair: Cream });
    canvas.oval(x, y + 6, 4, 2, Cream);
    canvas.dot(x, y + 3, Cream);
  } else {
    face(canvas, x, y, who);
  }
  hat(canvas, x, y, who.hat ?? "none");
}

/** A round four-legged animal looking up; `facing` is the way its head turns. */
export function animal(
  canvas: PixelCanvas,
  x: number,
  y: number,
  coat: number,
  eye: number,
  facing: "right" | "left" = "right",
): void {
  const d = facing === "right" ? 1 : -1;
  canvas.oval(x, y, 5, 3, coat);
  canvas.disc(x + 3 * d, y - 5, 3, coat);
  canvas.triangle(x + d, y - 7, x + 2 * d, y - 11, x + 3 * d, y - 7, coat);
  canvas.triangle(x + 4 * d, y - 7, x + 5 * d, y - 11, x + 6 * d, y - 7, coat);
  canvas.dot(x + 2 * d, y - 5, eye);
  canvas.dot(x + 4 * d, y - 5, eye);
  canvas.rect(d > 0 ? x + 5 : x - 6, y - 3, 2, 1, Rose);
  canvas.rect(x - 4, y + 3, 2, 1, coat);
  canvas.rect(x + 3, y + 3, 2, 1, coat);
  canvas.line(x - 5 * d, y, x - 7 * d, y - 3, coat);
}

/** A suit's emblem; `scale` 2 draws it large, as on an Ace. */
export type SuitEmblem = (
  canvas: PixelCanvas,
  x: number,
  y: number,
  scale: 1 | 2,
) => void;

export const EMBLEMS = Object.freeze({
  wands: ((canvas, x, y, scale) => {
    canvas.line(x, y - 3 * scale, x, y + 3 * scale, Cocoa);
    if (scale > 1)
      canvas.line(x + 1, y - 3 * scale, x + 1, y + 3 * scale, Cocoa);
    canvas.dot(x + 1, y - 2 * scale, Mint);
    canvas.dot(x - 1, y, Mint);
    sparkle(canvas, x, y - 3 * scale - 1, Gold);
  }) satisfies SuitEmblem,
  cups: ((canvas, x, y, scale) => {
    canvas.rect(x - 2 * scale, y - 3 * scale, 4 * scale + 1, 2 * scale, Gold);
    canvas.rect(x - 2 * scale, y - 3 * scale, 4 * scale + 1, 1, Cream);
    canvas.rect(x - (scale - 1), y - scale, 2 * scale - 1, 2 * scale, Gold);
    canvas.rect(x - scale, y + scale, 2 * scale + 1, scale, Gold);
  }) satisfies SuitEmblem,
  swords: ((canvas, x, y, scale) => {
    canvas.line(x, y - 4 * scale, x, y + scale, Cream);
    if (scale > 1) canvas.line(x + 1, y - 4 * scale, x + 1, y + scale, Cream);
    canvas.line(x - 2 * scale, y + scale, x + 2 * scale, y + scale, Gold);
    canvas.line(x, y + scale + 1, x, y + 3 * scale, Rose);
  }) satisfies SuitEmblem,
  pentacles: ((canvas, x, y, scale) => {
    canvas.disc(x, y, 2 * scale, Gold);
    if (scale > 1) sparkle(canvas, x, y, Cocoa);
    else canvas.dot(x, y, Cocoa);
  }) satisfies SuitEmblem,
});
