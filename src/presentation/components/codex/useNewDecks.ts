"use client";

import { useCallback, useRef, useSyncExternalStore } from "react";
import type { SeenDecksStorage } from "@/application/ports/textStorage";
import { markDeckSeen, newDeckIds } from "@/application/use-cases/newDecks";
import { useAtelierServices } from "@/presentation/services/atelierServices";

export interface NewDecksHandle {
  /** The decks the reader has not looked at yet, in the registry's order. */
  readonly newDeckIds: readonly string[];
  readonly markSeen: (deckId: string) => void;
}

const NO_DECKS: readonly string[] = [];

// Everyone showing the same store hears when a deck is seen, so the tab's
// dot and the codex's badges clear together.
const listenersByStorage = new WeakMap<SeenDecksStorage, Set<() => void>>();

function listenersOf(storage: SeenDecksStorage): Set<() => void> {
  const existing = listenersByStorage.get(storage);
  if (existing) return existing;
  const created = new Set<() => void>();
  listenersByStorage.set(storage, created);
  return created;
}

/**
 * Which decks are new to this reader, kept on this device. The page is
 * prerendered without storage, so nothing is new until it is read in the
 * browser.
 */
export function useNewDecks(): NewDecksHandle {
  const { registry, seenDecksStorage } = useAtelierServices();
  const lastSnapshot = useRef<readonly string[]>(NO_DECKS);

  const subscribe = useCallback(
    (listener: () => void) => {
      const listeners = listenersOf(seenDecksStorage);
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    [seenDecksStorage],
  );

  // A snapshot must keep its identity while its contents stay the same.
  const readSnapshot = useCallback(() => {
    const current = newDeckIds(registry, seenDecksStorage);
    const previous = lastSnapshot.current;
    const unchanged =
      current.length === previous.length &&
      current.every((deckId, index) => deckId === previous[index]);
    if (!unchanged) lastSnapshot.current = current;
    return lastSnapshot.current;
  }, [registry, seenDecksStorage]);

  const ids = useSyncExternalStore(subscribe, readSnapshot, () => NO_DECKS);

  const markSeen = useCallback(
    (deckId: string) => {
      // Listeners read storage again, so a deck this device could not
      // remember stays new rather than looking seen until the next visit.
      markDeckSeen(seenDecksStorage, deckId);
      for (const listener of listenersOf(seenDecksStorage)) listener();
    },
    [seenDecksStorage],
  );

  return { newDeckIds: ids, markSeen };
}
