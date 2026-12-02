import type { CardDefinition, TarotRank, TarotSuit } from "@/domain/deck/types";

/**
 * A card's place in the 78-card tarot, the same in every tarot deck:
 * `major.00`…`major.21` and `<suit>.<rank>`, such as `cups.three`. Decks that
 * share it share the cards' meanings and written readings, whatever their art.
 */
export type TarotCardKey = `major.${string}` | `${TarotSuit}.${TarotRank}`;

const MAJOR_KEY_DIGITS = 2;

export function majorCardKey(numeral: number): TarotCardKey {
  return `major.${numeral.toString().padStart(MAJOR_KEY_DIGITS, "0")}`;
}

export function minorCardKey(suit: TarotSuit, rank: TarotRank): TarotCardKey {
  return `${suit}.${rank}`;
}

/** The card's tarot key, or `undefined` for a card outside the tarot. */
export function tarotCardKey(card: CardDefinition): TarotCardKey | undefined {
  if (card.category === "major") {
    const numeral = card.metadata?.numeral;
    return majorCardKey(typeof numeral === "number" ? numeral : card.sequence);
  }
  if (card.category === "minor" && card.suit && card.rank) {
    return minorCardKey(card.suit, card.rank);
  }
  return undefined;
}

/** A tarot deck: every card has its place in the 78-card tarot. */
export function isTarotDeck(deck: {
  readonly cards: readonly CardDefinition[];
}): boolean {
  return deck.cards.every((card) => tarotCardKey(card) !== undefined);
}

/**
 * The art a tarot deck is drawn in: where each card's face comes from, and
 * the back every card shares.
 */
export interface TarotArt {
  readonly back: string;
  readonly face: (key: TarotCardKey) => string;
}
