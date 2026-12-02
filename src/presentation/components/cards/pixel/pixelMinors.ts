import type { TarotRank, TarotSuit } from "@/domain/deck/types";
import type { PixelCanvas } from "@/presentation/components/cards/pixel/pixelCanvas";
import {
  bigHeart,
  character,
  cloud,
  EMBLEMS,
  ground,
  sparkle,
  type Character,
  type Mood,
} from "@/presentation/components/cards/pixel/pixelFigures";
import { Tone } from "@/presentation/components/cards/pixel/pixelTones";

const { Ink, Dusk, Gold, Skin, Rose, Cream, Mint } = Tone;

/** Each suit is one character, dressed for its element. */
const SUIT_CHARACTERS: Readonly<Record<TarotSuit, Character>> = Object.freeze({
  wands: { robe: Rose, hat: "headband" },
  cups: { robe: Dusk, hood: Mint },
  swords: { robe: Cream, hat: "helmet", hair: Gold },
  pentacles: { robe: Gold, hat: "brimmed" },
});

/**
 * The cards whose meaning is heavy or at rest show it on the face: a tear,
 * or closed eyes. Every other card is happy.
 */
const MOODS: Readonly<
  Partial<Record<TarotSuit, Partial<Record<TarotRank, Mood>>>>
> = Object.freeze({
  wands: { ten: "sad" },
  cups: { four: "asleep", five: "sad", eight: "sad" },
  swords: {
    three: "sad",
    four: "asleep",
    five: "sad",
    eight: "sad",
    nine: "sad",
    ten: "sad",
  },
  pentacles: { five: "sad" },
});

/** The printed rank: A, 2–10, and P, N, Q, K for the court. */
export const RANK_LABELS: Readonly<Record<TarotRank, string>> = Object.freeze({
  ace: "A",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
  ten: "10",
  page: "P",
  knight: "N",
  queen: "Q",
  king: "K",
});

const PIP_COUNTS: Readonly<Partial<Record<TarotRank, number>>> = Object.freeze({
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
});

const PIP_SPACING = 8;

/** Emblems per row, top to bottom, so a count reads at a glance. */
function pipRows(count: number): readonly number[] {
  if (count <= 4) return [count];
  if (count <= 8) return [Math.ceil(count / 2), Math.floor(count / 2)];
  return count === 9 ? [3, 3, 3] : [4, 3, 3];
}

const PIP_ROW_TOPS: Readonly<Record<number, readonly number[]>> = Object.freeze(
  {
    1: [24],
    2: [20, 30],
    3: [18, 25, 32],
  },
);

function pips(stage: PixelCanvas, suit: TarotSuit, count: number) {
  const rows = pipRows(count);
  const tops = PIP_ROW_TOPS[rows.length] ?? [];
  rows.forEach((inRow, row) => {
    for (let index = 0; index < inRow; index++) {
      const x = 24 + (index - (inRow - 1) / 2) * PIP_SPACING;
      EMBLEMS[suit](stage, x, tops[row] ?? 0, 1);
    }
  });
}

function throne(stage: PixelCanvas) {
  stage.rect(13, 30, 22, 28, Dusk);
  stage.frame(13, 30, 22, 28, Gold);
  stage.disc(13, 30, 2, Cream);
  stage.disc(34, 30, 2, Cream);
}

function pony(stage: PixelCanvas) {
  stage.oval(24, 55, 9, 4, Cream);
  stage.disc(33, 50, 3, Cream);
  stage.dot(34, 49, Ink);
  stage.rect(17, 58, 2, 2, Cream);
  stage.rect(29, 58, 2, 2, Cream);
}

/** The minor arcana picture: the suit's character and its emblems. */
export function drawMinor(
  stage: PixelCanvas,
  suit: TarotSuit,
  rank: TarotRank,
): void {
  const emblem = EMBLEMS[suit];
  emblem(stage, 9, 8, 1);
  emblem(stage, 39, 8, 1);
  ground(stage);
  const who: Character = {
    ...SUIT_CHARACTERS[suit],
    mood: MOODS[suit]?.[rank],
  };
  const count = PIP_COUNTS[rank];
  if (count !== undefined) {
    if (suit === "swords" && rank === "three") bigHeart(stage, 24, 22, Rose);
    pips(stage, suit, count);
    character(stage, 24, 42, who);
    return;
  }
  switch (rank) {
    case "ace":
      cloud(stage, 13, 26);
      stage.rect(18, 28, 4, 2, Skin);
      emblem(stage, 27, 36, 2);
      sparkle(stage, 34, 26, Cream);
      sparkle(stage, 19, 44, Gold);
      return;
    case "page":
      character(stage, 22, 41, who);
      emblem(stage, 31, 38, 1);
      sparkle(stage, 35, 33, Cream);
      return;
    case "knight":
      pony(stage);
      character(stage, 21, 38, { ...who, hat: "helmet" });
      emblem(stage, 30, 38, 1);
      return;
    default:
      throne(stage);
      character(stage, 24, 39, {
        ...who,
        hat: "crown",
        beard: rank === "king",
      });
      emblem(stage, 32, 49, 1);
  }
}
