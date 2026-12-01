import { describe, expect, it } from "vitest";
import {
  atelierStandardDeck,
  buildTarotDeckManifest,
} from "@/domain/deck/builtinDecks";
import {
  majorCardKey,
  minorCardKey,
  tarotCardKey,
} from "@/domain/deck/tarotCards";

const art = {
  back: "procedural://test/back",
  face: (key: string) => `procedural://test/${key}`,
};
const identity = {
  id: "test-tarot",
  cardIdPrefix: "test",
  name: { zhHant: "測試塔羅", en: "Test Tarot" },
  artist: "Tests",
  license: "Test only",
};

describe("tarot card keys", () => {
  it("name the majors by their two-digit numeral and the minors by suit and rank", () => {
    expect(majorCardKey(0)).toBe("major.00");
    expect(majorCardKey(21)).toBe("major.21");
    expect(minorCardKey("cups", "three")).toBe("cups.three");
  });

  it("are the same for the same card in every tarot deck", () => {
    const other = buildTarotDeckManifest(identity, art);
    const keys = (cards: typeof other.cards) => cards.map(tarotCardKey);
    expect(keys(other.cards)).toEqual(keys(atelierStandardDeck.cards));
    expect(new Set(keys(other.cards)).size).toBe(78);
  });

  it("are missing for a card outside the tarot", () => {
    const [card] = atelierStandardDeck.cards;
    if (!card) throw new Error("the standard deck is empty");
    expect(tarotCardKey({ ...card, category: "oracle" })).toBeUndefined();
  });
});

describe("buildTarotDeckManifest", () => {
  const manifest = buildTarotDeckManifest(identity, art);

  it("gives every card an id from the deck's prefix and its tarot key", () => {
    manifest.cards.forEach((card) => {
      expect(card.id).toBe(`test.${tarotCardKey(card)}`);
    });
  });

  it("draws every card in the deck's art", () => {
    manifest.cards.forEach((card) => {
      expect(card.artwork).toEqual({
        face: `procedural://test/${tarotCardKey(card)}`,
        back: "procedural://test/back",
      });
    });
  });

  it("deals every card face down with the deck's back", () => {
    expect(atelierStandardDeck.back).toBe(
      "procedural://atelier/back/celestial",
    );
  });

  it("keeps the standard deck's shipped card ids and artwork", () => {
    const fool = atelierStandardDeck.getCard("atelier-standard.major.00");
    const threeOfCups = atelierStandardDeck.getCard(
      "atelier-standard.cups.three",
    );
    expect(fool?.artwork.face).toBe("procedural://atelier/major/00");
    expect(threeOfCups?.artwork.face).toBe("procedural://atelier/cups/three");
    expect(fool?.artwork.back).toBe("procedural://atelier/back/celestial");
  });
});
