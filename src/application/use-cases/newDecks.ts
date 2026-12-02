import { z } from "zod";
import type { SeenDecksStorage } from "@/application/ports/textStorage";
import type { DeckRegistry } from "@/domain/deck/deckRegistry";

/** Version of the stored list of seen decks; bump it with a migration. */
export const SEEN_DECKS_VERSION = 1;

/** More than any deck list will grow to; a guard against a corrupted store. */
const MAX_SEEN_DECKS = 200;

const stored = z.strictObject({
  schemaVersion: z.literal(SEEN_DECKS_VERSION),
  deckIds: z.array(z.string().min(1)).max(MAX_SEEN_DECKS),
});

function seenDeckIds(storage: SeenDecksStorage): ReadonlySet<string> {
  try {
    const text = storage.read();
    if (text === null) return new Set();
    const parsed = stored.safeParse(JSON.parse(text));
    return new Set(parsed.success ? parsed.data.deckIds : []);
  } catch {
    return new Set();
  }
}

/**
 * The decks on offer the reader has not looked at yet, in the registry's
 * order. The default deck, the first registered, is where every reader
 * starts, so it never counts as new.
 */
export function newDeckIds(
  registry: DeckRegistry,
  storage: SeenDecksStorage,
): readonly string[] {
  const seen = seenDeckIds(storage);
  const [defaultDeck, ...others] = registry.list();
  return others
    .filter((deck) => deck !== defaultDeck && !seen.has(deck.id))
    .map((deck) => deck.id);
}

export type MarkDeckSeenResult =
  | { readonly ok: true }
  /** This device could not remember it; the deck will show as new again. */
  | { readonly ok: false; readonly reason: "not-saved" };

/** Remembers that the reader has looked at `deckId`. */
export function markDeckSeen(
  storage: SeenDecksStorage,
  deckId: string,
): MarkDeckSeenResult {
  const seen = seenDeckIds(storage);
  if (seen.has(deckId)) return { ok: true };
  try {
    storage.write(
      JSON.stringify({
        schemaVersion: SEEN_DECKS_VERSION,
        deckIds: [...seen, deckId].slice(-MAX_SEEN_DECKS),
      }),
    );
    return { ok: true };
  } catch {
    return { ok: false, reason: "not-saved" };
  }
}
