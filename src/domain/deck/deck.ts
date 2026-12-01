import type { CardDefinition, DeckManifest } from "@/domain/deck/types";

export class Deck {
  readonly manifest: DeckManifest;
  readonly cards: readonly CardDefinition[];
  readonly #cardsById: ReadonlyMap<string, CardDefinition>;

  constructor(manifest: DeckManifest) {
    this.manifest = manifest;
    this.cards = Object.freeze([...manifest.cards]);
    this.#cardsById = new Map(this.cards.map((card) => [card.id, card]));
  }

  get id(): string {
    return this.manifest.id;
  }

  /**
   * The back the deck is dealt face down with: its first card's. A deck's
   * cards share one back, so the pack, the whirl and the wheel show this.
   */
  get back(): string | undefined {
    return this.cards[0]?.artwork.back;
  }

  getCard(cardId: string): CardDefinition | undefined {
    return this.#cardsById.get(cardId);
  }

  hasCard(cardId: string): boolean {
    return this.#cardsById.has(cardId);
  }
}
