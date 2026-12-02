import { describe, expect, it } from "vitest";
import { pixelNightDeck } from "@/domain/deck/builtinDecks";
import { tarotCardKey } from "@/domain/deck/tarotCards";
import { PIXEL_CARD } from "@/presentation/components/cards/pixel/pixelFigures";
import {
  pixelBack,
  pixelBackImageUrl,
  pixelFace,
} from "@/presentation/components/cards/pixel/pixelDeckArt";
import { PALETTE_BY_TONE } from "@/presentation/components/cards/pixel/pixelTones";

const keys = pixelNightDeck.cards.map((card) => {
  const key = tarotCardKey(card);
  if (!key) throw new Error(`${card.id} is not a tarot card`);
  return key;
});

describe("the pixel deck's art", () => {
  it("draws a face for every one of the 78 cards, at the card's size", () => {
    expect(keys).toHaveLength(78);
    for (const key of keys) {
      const face = pixelFace(key);
      expect(face, key).toBeDefined();
      expect(face?.width).toBe(PIXEL_CARD.width);
      expect(face?.height).toBe(PIXEL_CARD.height);
    }
  });

  it("gives every card its own picture", () => {
    const pictures = new Set(keys.map((key) => pixelFace(key)?.tones.join("")));
    expect(pictures.size).toBe(78);
  });

  it("paints only in the deck's palette", () => {
    for (const image of [pixelBack(), ...keys.map((key) => pixelFace(key))]) {
      for (const tone of image?.tones ?? []) {
        expect(PALETTE_BY_TONE[tone]).toBeDefined();
      }
    }
  });

  it("keeps a 2 : 3 card, like every other deck", () => {
    expect(PIXEL_CARD.width / PIXEL_CARD.height).toBeCloseTo(2 / 3, 2);
  });

  it("has a back that looks the same after a half turn", () => {
    const { tones } = pixelBack();
    const last = tones.length - 1;
    tones.forEach((tone, index) => {
      expect(tone, `pixel ${index}`).toBe(tones[last - index]);
    });
  });

  it("shares the back as one image for the many cards on the table", () => {
    expect(pixelBackImageUrl()).toMatch(/^data:image\/svg\+xml,/u);
    expect(pixelBackImageUrl()).toBe(pixelBackImageUrl());
  });

  it("draws the same pictures every time", () => {
    const [key] = keys;
    if (!key) throw new Error("no cards");
    expect(pixelFace(key)).toBe(pixelFace(key));
  });
});
