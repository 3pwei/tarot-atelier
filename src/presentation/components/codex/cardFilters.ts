import type { CardDefinition } from "@/domain/deck/types";

/** One section of the standard deck, as the codex's tabs divide it. */
export type CardSection = "major" | "wands" | "cups" | "swords" | "pentacles";

/** The sections in the order the codex's tabs show them. */
export const CARD_SECTIONS: readonly CardSection[] = Object.freeze([
  "major",
  "wands",
  "cups",
  "swords",
  "pentacles",
]);

/** Whether a card belongs to a section: the major arcana, or a suit. */
export function inSection(card: CardDefinition, section: CardSection): boolean {
  if (section === "major") return card.category === "major";
  return card.suit === section;
}
