import type { DeckRegistry } from "@/domain/deck/deckRegistry";
import type { Orientation } from "@/domain/deck/types";
import type { ReadingCardRef, ReadingRequest } from "@/domain/reading/types";

/** A card on the table, by name, as it lies. */
export interface DrawnCard {
  readonly name: string;
  readonly orientation: Orientation;
}

/** What one position drew, with no reading of it. */
export interface DrawnPosition {
  readonly index: number;
  /** The position's short name, when it has one. */
  readonly name?: string;
  readonly primary: DrawnCard;
  readonly jumper?: DrawnCard;
}

/**
 * Which card each position of `request` drew, by name. A card its deck
 * does not know is left out with its position, so nothing is guessed.
 */
export function drawnPositionsOf(
  request: ReadingRequest,
  registry: DeckRegistry,
): readonly DrawnPosition[] {
  const deck = registry.get(request.deckId);
  if (!deck) return [];
  const cardOf = (ref: ReadingCardRef): DrawnCard | undefined => {
    const card = deck.getCard(ref.id);
    return card
      ? { name: card.name.zhHant, orientation: ref.orientation }
      : undefined;
  };
  return request.positions.flatMap((position) => {
    const primary = cardOf(position.primary);
    if (!primary) return [];
    const jumper = position.jumper ? cardOf(position.jumper) : undefined;
    return [
      {
        index: position.index,
        ...(position.name ? { name: position.name } : {}),
        primary,
        ...(jumper ? { jumper } : {}),
      },
    ];
  });
}
