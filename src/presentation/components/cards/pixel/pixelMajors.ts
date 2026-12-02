import type { PixelCanvas } from "@/presentation/components/cards/pixel/pixelCanvas";
import {
  animal,
  bigHeart,
  character,
  cloud,
  EMBLEMS,
  face,
  ground,
  heart,
  sparkle,
} from "@/presentation/components/cards/pixel/pixelFigures";
import { Tone } from "@/presentation/components/cards/pixel/pixelTones";

const { Ink, Dusk, Gold, Skin, Rose, Cocoa, Cream, Mint } = Tone;

type Scene = (stage: PixelCanvas) => void;

/** Rays of dots round a centre. */
function rays(
  stage: PixelCanvas,
  x: number,
  y: number,
  radius: number,
  count: number,
  tone: number,
) {
  for (let index = 0; index < count; index++) {
    const angle = (index * Math.PI * 2) / count;
    stage.disc(
      x + Math.cos(angle) * radius,
      y + Math.sin(angle) * radius,
      1,
      tone,
    );
  }
}

/** A smiling sun: closed-mouth grin and rosy cheeks. */
function smilingSun(stage: PixelCanvas, x: number, y: number, radius: number) {
  stage.disc(x, y, radius, Gold);
  stage.rect(x - 4, y - 1, 2, 2, Ink);
  stage.rect(x + 2, y - 1, 2, 2, Ink);
  stage.rect(x - 6, y + 2, 2, 1, Rose);
  stage.rect(x + 4, y + 2, 2, 1, Rose);
  stage.line(x - 1, y + 4, x + 1, y + 4, Ink);
}

/** Two rings side by side: the lemniscate of the Magician and Strength. */
function infinity(stage: PixelCanvas, x: number, y: number) {
  stage.ring(x - 2, y, 2, Gold);
  stage.ring(x + 2, y, 2, Gold);
}

function pillar(stage: PixelCanvas, x: number, tone: number) {
  stage.rect(x, 20, 4, 38, tone);
  stage.disc(x + 2, 20, 2, tone);
}

/**
 * One scene per major arcana, by numeral. Each keeps the card's traditional
 * emblem, told by a round character: the Fool's cap and little dog, the
 * Hermit's lantern, Justice's sword and scales, and so on.
 */
export const MAJOR_SCENES: readonly Scene[] = [
  // 0 The Fool
  (stage) => {
    ground(stage, 3, 31);
    stage.disc(36, 21, 4, Gold);
    stage.dot(35, 21, Ink);
    stage.dot(37, 21, Ink);
    stage.dot(34, 23, Rose);
    stage.dot(38, 23, Rose);
    for (let index = 0; index < 8; index++) {
      const angle = (index * Math.PI) / 4;
      stage.dot(36 + Math.cos(angle) * 7, 21 + Math.sin(angle) * 7, Gold);
    }
    character(stage, 19, 38, { hat: "jester" });
    stage.line(24, 48, 30, 38, Cream);
    heart(stage, 31, 37, Rose);
    animal(stage, 10, 55, Cream, Ink);
  },
  // I The Magician
  (stage) => {
    ground(stage);
    infinity(stage, 24, 22);
    character(stage, 24, 36, { hat: "wizard", robe: Rose });
    stage.line(30, 46, 33, 34, Cocoa);
    sparkle(stage, 33, 33, Gold);
    stage.rect(9, 52, 30, 3, Cocoa);
    stage.rect(11, 55, 2, 4, Cocoa);
    stage.rect(35, 55, 2, 4, Cocoa);
    EMBLEMS.cups(stage, 13, 50, 1);
    EMBLEMS.pentacles(stage, 19, 50, 1);
    EMBLEMS.swords(stage, 30, 49, 1);
    EMBLEMS.wands(stage, 36, 49, 1);
  },
  // II The High Priestess
  (stage) => {
    ground(stage);
    pillar(stage, 8, Ink);
    pillar(stage, 36, Cream);
    character(stage, 24, 38, {
      hood: Dusk,
      robe: Dusk,
      hat: "moon",
      hair: null,
    });
    stage.rect(17, 46, 5, 4, Cream);
    stage.line(18, 47, 21, 47, Dusk);
    stage.crescent(24, 62, 3, 0, -1.5, Gold);
  },
  // III The Empress
  (stage) => {
    ground(stage);
    for (let x = 9; x < 40; x += 4) {
      stage.line(x, 58, x, 52, Gold);
      stage.dot(x, 51, Cream);
    }
    character(stage, 24, 36, { hat: "stars", robe: Rose });
    bigHeart(stage, 13, 44, Rose);
    stage.disc(37, 26, 3, Mint);
    stage.line(37, 29, 37, 33, Cocoa);
  },
  // IV The Emperor
  (stage) => {
    ground(stage);
    stage.triangle(6, 40, 13, 30, 20, 40, Dusk);
    stage.triangle(28, 40, 35, 28, 42, 40, Dusk);
    stage.rect(13, 30, 22, 28, Dusk);
    stage.frame(13, 30, 22, 28, Gold);
    stage.disc(13, 30, 2, Cream);
    stage.disc(34, 30, 2, Cream);
    character(stage, 24, 38, { hat: "crown", beard: true, robe: Rose });
    stage.disc(32, 48, 2, Gold);
    stage.dot(32, 45, Cream);
  },
  // V The Hierophant
  (stage) => {
    ground(stage);
    stage.rect(8, 18, 4, 40, Dusk);
    stage.rect(36, 18, 4, 40, Dusk);
    character(stage, 24, 36, { hat: "papal", robe: Rose, hair: Cream });
    stage.line(30, 46, 30, 30, Gold);
    stage.line(28, 33, 32, 33, Gold);
    stage.line(17, 62, 24, 56, Gold);
    stage.line(31, 62, 24, 56, Gold);
    stage.disc(16, 62, 1, Gold);
    stage.disc(32, 62, 1, Gold);
    character(stage, 12, 50, { headOnly: true });
    character(stage, 36, 50, { headOnly: true });
  },
  // VI The Lovers
  (stage) => {
    ground(stage);
    character(stage, 24, 20, {
      headOnly: true,
      wings: true,
      halo: true,
      hair: Gold,
    });
    character(stage, 15, 40, { robe: Dusk });
    character(stage, 33, 40, { robe: Rose, hair: Gold });
    heart(stage, 24, 46, Rose);
  },
  // VII The Chariot
  (stage) => {
    ground(stage);
    for (let x = 12; x < 37; x += 4) sparkle(stage, x, 19, Gold);
    stage.rect(11, 22, 26, 2, Dusk);
    character(stage, 24, 33, { hat: "helmet", robe: Dusk });
    stage.rect(11, 42, 26, 11, Dusk);
    stage.frame(11, 42, 26, 11, Gold);
    bigHeart(stage, 24, 45, Rose);
    animal(stage, 13, 58, Ink, Gold);
    animal(stage, 35, 58, Cream, Ink, "left");
  },
  // VIII Strength
  (stage) => {
    ground(stage);
    infinity(stage, 23, 23);
    character(stage, 16, 36, { robe: Cream, hat: "wreath" });
    stage.disc(33, 49, 8, Gold);
    stage.disc(33, 49, 6, Mint);
    rays(stage, 33, 49, 8, 12, Gold);
    stage.line(30, 48, 31, 47, Ink);
    stage.line(35, 47, 36, 48, Ink);
    stage.rect(29, 51, 2, 1, Rose);
    stage.rect(36, 51, 2, 1, Rose);
    stage.dot(33, 52, Ink);
    heart(stage, 26, 40, Rose);
  },
  // IX The Hermit
  (stage) => {
    stage.triangle(3, 67, 24, 52, 45, 67, Dusk);
    stage.line(3, 66, 24, 52, Mint);
    stage.line(24, 52, 45, 66, Mint);
    character(stage, 22, 36, { hood: Ink, robe: Ink, beard: true });
    stage.line(15, 44, 13, 58, Cocoa);
    stage.rect(30, 42, 4, 5, Gold);
    stage.rect(31, 44, 2, 1, Cream);
    sparkle(stage, 15, 18, Cream);
    sparkle(stage, 37, 24, Gold);
  },
  // X Wheel of Fortune
  (stage) => {
    stage.ring(24, 44, 13, Gold);
    stage.ring(24, 44, 10, Dusk);
    for (let index = 0; index < 8; index++) {
      const angle = (index * Math.PI) / 4;
      stage.line(
        24 + Math.cos(angle) * 5,
        44 + Math.sin(angle) * 5,
        24 + Math.cos(angle) * 10,
        44 + Math.sin(angle) * 10,
        Cream,
      );
    }
    stage.disc(24, 44, 4, Gold);
    stage.dot(23, 43, Ink);
    stage.dot(25, 43, Ink);
    stage.dot(24, 45, Rose);
    animal(stage, 22, 28, Gold, Ink);
    sparkle(stage, 10, 18, Cream);
    sparkle(stage, 38, 18, Gold);
    sparkle(stage, 10, 63, Gold);
    sparkle(stage, 38, 63, Cream);
  },
  // XI Justice
  (stage) => {
    ground(stage);
    stage.rect(8, 18, 4, 40, Dusk);
    stage.rect(36, 18, 4, 40, Dusk);
    stage.rect(12, 20, 24, 2, Rose);
    character(stage, 24, 38, { hat: "crown", robe: Rose });
    stage.line(31, 47, 31, 30, Cream);
    stage.rect(30, 44, 3, 1, Gold);
    stage.line(11, 36, 18, 36, Gold);
    stage.line(12, 36, 11, 40, Gold);
    stage.line(17, 36, 18, 40, Gold);
    stage.rect(10, 40, 3, 1, Gold);
    stage.rect(17, 40, 3, 1, Gold);
  },
  // XII The Hanged Man: upside down, at peace, in a halo.
  (stage) => {
    stage.rect(10, 17, 28, 2, Cocoa);
    stage.line(24, 19, 24, 23, Cream);
    stage.oval(24, 30, 5, 5, Dusk);
    stage.oval(22, 23, 1, 1, Ink);
    stage.oval(26, 23, 1, 1, Ink);
    face(stage, 24, 41, { mood: "asleep" });
    stage.ring(24, 41, 8, Gold, { every: 2 });
  },
  // XIII Death: a little skeleton with the white-rose banner, the sun rising.
  (stage) => {
    ground(stage);
    stage.rect(8, 50, 6, 8, Dusk);
    stage.rect(34, 50, 6, 8, Dusk);
    stage.crescent(24, 58, 5, 0, 4, Gold);
    character(stage, 20, 34, {
      hood: Ink,
      robe: Ink,
      skull: true,
      hair: null,
      skin: Cream,
    });
    stage.line(30, 46, 30, 22, Cream);
    stage.rect(31, 22, 9, 7, Ink);
    stage.frame(31, 22, 9, 7, Cream);
    stage.disc(35, 25, 1, Cream);
    stage.dot(35, 25, Rose);
  },
  // XIV Temperance
  (stage) => {
    ground(stage);
    stage.rect(3, 60, 18, 7, Mint);
    character(stage, 24, 32, {
      wings: true,
      halo: true,
      robe: Cream,
      hair: Gold,
    });
    stage.triangle(22, 45, 26, 45, 24, 42, Gold);
    EMBLEMS.cups(stage, 15, 47, 1);
    EMBLEMS.cups(stage, 33, 43, 1);
    for (let index = 0; index < 6; index++) {
      stage.dot(
        17 + index * 3,
        45 - Math.round(Math.sin((index / 5) * Math.PI) * 4),
        Mint,
      );
    }
    stage.disc(37, 22, 2, Gold);
  },
  // XV The Devil: a small horned devil, two imps loosely chained.
  (stage) => {
    ground(stage);
    character(stage, 24, 26, {
      batWings: true,
      hat: "horns",
      robe: Ink,
      skin: Rose,
      hair: Ink,
    });
    stage.line(31, 36, 33, 22, Gold);
    stage.triangle(31, 22, 35, 22, 33, 18, Gold);
    stage.rect(18, 42, 12, 4, Ink);
    stage.line(19, 46, 14, 50, Gold, 2);
    stage.line(29, 46, 34, 50, Gold, 2);
    character(stage, 13, 48, { hat: "horns", robe: Dusk, mood: "sad" });
    character(stage, 35, 48, { hat: "horns", robe: Dusk, mood: "sad" });
  },
  // XVI The Tower
  (stage) => {
    ground(stage);
    stage.rect(18, 26, 12, 32, Dusk);
    stage.frame(18, 26, 12, 32, Cream);
    stage.rect(22, 32, 4, 4, Rose);
    stage.rect(22, 42, 4, 4, Gold);
    stage.triangle(19, 21, 26, 16, 29, 23, Gold);
    stage.line(38, 14, 32, 22, Gold);
    stage.line(32, 22, 36, 25, Gold);
    stage.line(36, 25, 30, 31, Gold);
    face(stage, 11, 36, { mood: "surprised" });
    face(stage, 37, 46, { mood: "surprised", hair: Gold });
  },
  // XVII The Star
  (stage) => {
    stage.rect(3, 56, 42, 11, Mint);
    stage.rect(3, 56, 42, 1, Cream);
    stage.twinkle(24, 20, 5, Gold);
    stage.line(20, 16, 28, 24, Gold);
    stage.line(28, 16, 20, 24, Gold);
    stage.disc(24, 20, 1, Cream);
    for (const [x, y] of [
      [11, 17],
      [37, 17],
      [13, 29],
      [35, 29],
      [9, 24],
      [39, 24],
      [24, 31],
    ] as const) {
      sparkle(stage, x, y, Cream);
    }
    character(stage, 22, 40, { robe: Cream, hair: Gold });
    EMBLEMS.cups(stage, 13, 51, 1);
    EMBLEMS.cups(stage, 32, 51, 1);
    stage.line(32, 54, 34, 58, Cream, 2);
    stage.line(13, 54, 11, 58, Cream, 2);
  },
  // XVIII The Moon: asleep, with a dog and a wolf looking up at it.
  (stage) => {
    stage.rect(3, 60, 42, 7, Dusk);
    stage.rect(3, 60, 42, 1, Mint);
    stage.oval(24, 63, 6, 2, Mint);
    stage.rect(23, 62, 2, 1, Rose);
    stage.disc(24, 23, 7, Gold);
    stage.line(20, 22, 22, 23, Ink);
    stage.line(26, 23, 28, 22, Ink);
    stage.rect(19, 25, 2, 1, Rose);
    stage.rect(27, 25, 2, 1, Rose);
    stage.dot(24, 26, Ink);
    for (const [x, y] of [
      [10, 18],
      [38, 17],
      [13, 34],
      [35, 33],
    ] as const) {
      sparkle(stage, x, y, Cream);
    }
    animal(stage, 12, 55, Cream, Ink);
    animal(stage, 36, 55, Dusk, Cream, "left");
  },
  // XIX The Sun
  (stage) => {
    ground(stage);
    smilingSun(stage, 24, 22, 7);
    rays(stage, 24, 22, 10, 12, Gold);
    for (let x = 9; x < 40; x += 7) {
      stage.disc(x, 38, 2, Gold);
      stage.dot(x, 38, Cocoa);
      stage.line(x, 40, x, 44, Mint);
    }
    stage.oval(24, 55, 8, 4, Cream);
    stage.disc(31, 51, 3, Cream);
    stage.dot(32, 50, Ink);
    stage.rect(18, 58, 2, 2, Cream);
    stage.rect(29, 58, 2, 2, Cream);
    character(stage, 21, 41, { hat: "wreath", robe: Rose, hair: Gold });
  },
  // XX Judgement
  (stage) => {
    cloud(stage, 12, 22);
    cloud(stage, 37, 24);
    character(stage, 24, 22, {
      headOnly: true,
      wings: true,
      halo: true,
      hair: Gold,
    });
    stage.line(28, 26, 35, 32, Gold);
    stage.triangle(35, 30, 38, 32, 35, 35, Gold);
    stage.rect(9, 56, 12, 5, Cocoa);
    stage.rect(27, 56, 12, 5, Cocoa);
    character(stage, 15, 48, { headOnly: true });
    character(stage, 33, 48, { headOnly: true, hair: Gold });
    stage.disc(8, 52, 1, Skin);
    stage.disc(22, 52, 1, Skin);
    stage.disc(26, 52, 1, Skin);
    stage.disc(40, 52, 1, Skin);
  },
  // XXI The World
  (stage) => {
    stage.ring(24, 40, 12, Mint, { ry: 18 });
    stage.ring(24, 40, 11, Gold, { ry: 17, every: 2 });
    heart(stage, 24, 22, Rose);
    heart(stage, 24, 58, Rose);
    character(stage, 24, 36, { robe: Rose });
    stage.line(17, 44, 14, 38, Cocoa);
    stage.line(31, 44, 34, 38, Cocoa);
    sparkle(stage, 14, 37, Gold);
    sparkle(stage, 34, 37, Gold);
    face(stage, 10, 18, { hair: Gold });
    face(stage, 38, 18);
    face(stage, 10, 62, { skin: Gold });
    face(stage, 38, 62, { hair: Gold, skin: Gold });
  },
];
