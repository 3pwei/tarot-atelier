import { describe, expect, it } from "vitest";
import {
  atelierStandardDeck,
  pixelNightDeck,
} from "@/domain/deck/builtinDecks";
import { parseDeckManifest } from "@/domain/deck/deckManifestParser";

/** Any Chinese character: English text must hold none. */
const HAN = /\p{Script=Han}/u;

describe("the built-in decks in English", () => {
  it.each([atelierStandardDeck, pixelNightDeck])(
    "gives every card of $manifest.id English keywords and meanings, with no Chinese",
    (deck) => {
      expect(deck.cards).toHaveLength(78);
      for (const card of deck.cards) {
        const english = card.english;
        expect(english, card.id).toBeDefined();
        expect(english?.keywords).toHaveLength(2);
        const text = [
          ...(english?.keywords ?? []),
          english?.uprightMeaning ?? "",
          english?.reversedMeaning ?? "",
        ];
        for (const line of text) {
          expect(line.trim(), card.id).not.toBe("");
          expect(line, card.id).not.toMatch(HAN);
        }
      }
    },
  );

  it("builds a minor card's English from its suit and rank", () => {
    const fiveOfCups = atelierStandardDeck.cards.find(
      (card) => card.suit === "cups" && card.rank === "five",
    );
    expect(fiveOfCups?.english).toEqual({
      keywords: ["Friction", "Feelings and the flow of relationships"],
      uprightMeaning:
        "The Five of Cups brings a lesson in friction: treat conflict as a sign that something needs adjusting, and bring feelings and the flow of relationships back into the present.",
      reversedMeaning:
        "Reversed, the Five of Cups warns that being swept up in feelings or running from them is clouding its lesson in friction. Ease the strain first, then decide your next step.",
    });
  });

  it("reads a manifest's English text, and a manifest without one", () => {
    const [fool] = atelierStandardDeck.manifest.cards;
    if (!fool) throw new Error("no card");
    const withEnglish = parseDeckManifest({
      ...atelierStandardDeck.manifest,
      cards: [fool],
    });
    expect(withEnglish.cards[0]?.english?.keywords).toEqual([
      "Beginnings",
      "Trust",
    ]);
    const withoutEnglish = parseDeckManifest({
      ...atelierStandardDeck.manifest,
      cards: [{ ...fool, english: undefined }],
    });
    expect(withoutEnglish.cards[0]?.english).toBeUndefined();
  });

  it("refuses English text that is not keywords and two meanings", () => {
    const [fool] = atelierStandardDeck.manifest.cards;
    expect(() =>
      parseDeckManifest({
        ...atelierStandardDeck.manifest,
        cards: [{ ...fool, english: { keywords: [""], uprightMeaning: "x" } }],
      }),
    ).toThrow(/english/u);
  });
});
