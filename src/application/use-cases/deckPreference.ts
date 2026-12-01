import { z } from "zod";
import type { DeckPreferenceStorage } from "@/application/ports/textStorage";
import type { DeckRegistry } from "@/domain/deck/deckRegistry";

/** Version of the stored deck choice; bump it with a migration. */
export const DECK_PREFERENCE_VERSION = 1;

const stored = z.strictObject({
  schemaVersion: z.literal(DECK_PREFERENCE_VERSION),
  deckId: z.string().min(1),
});

/** The deck id the reader chose last time, or `undefined` when none is readable. */
function storedDeckId(storage: DeckPreferenceStorage): string | undefined {
  try {
    const text = storage.read();
    if (text === null) return undefined;
    const parsed = stored.safeParse(JSON.parse(text));
    return parsed.success ? parsed.data.deckId : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Selects the deck the reader chose last time. A choice of a deck no longer
 * on offer is ignored, and the registry keeps its own default.
 */
export function restoreChosenDeck(
  registry: DeckRegistry,
  storage: DeckPreferenceStorage,
): void {
  const deckId = storedDeckId(storage);
  if (deckId && registry.get(deckId)) registry.select(deckId);
}

export type ChooseDeckResult =
  | { readonly ok: true }
  /** The deck is not on offer; nothing changed. */
  | { readonly ok: false; readonly reason: "unknown-deck" }
  /** The deck is chosen for now, but this device could not remember it. */
  | { readonly ok: false; readonly reason: "not-saved" };

/** Deals from `deckId` from now on, and remembers it for the next visit. */
export function chooseDeck(
  registry: DeckRegistry,
  storage: DeckPreferenceStorage,
  deckId: string,
): ChooseDeckResult {
  if (!registry.get(deckId)) return { ok: false, reason: "unknown-deck" };
  registry.select(deckId);
  try {
    storage.write(
      JSON.stringify({ schemaVersion: DECK_PREFERENCE_VERSION, deckId }),
    );
    return { ok: true };
  } catch {
    return { ok: false, reason: "not-saved" };
  }
}
