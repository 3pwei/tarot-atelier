import { describe, expect, it } from "vitest";
import { MemoryTextStorage } from "@/application/testing/memoryTextStorage";
import {
  chooseDeck,
  restoreChosenDeck,
} from "@/application/use-cases/deckPreference";
import { atelierStandardDeck } from "@/domain/deck/builtinDecks";
import { phaseOneTestDeck } from "@/domain/deck/testing/testDeck";
import { registryOf } from "@/domain/reading/testing/readingFixtures";

function twoDecks() {
  return registryOf(atelierStandardDeck, phaseOneTestDeck);
}

describe("choosing a deck", () => {
  it("deals from the chosen deck and remembers it for next time", () => {
    const storage = new MemoryTextStorage();
    expect(chooseDeck(twoDecks(), storage, phaseOneTestDeck.id)).toEqual({
      ok: true,
    });
    expect(JSON.parse(storage.read() ?? "")).toEqual({
      schemaVersion: 1,
      deckId: phaseOneTestDeck.id,
    });

    const nextVisit = twoDecks();
    restoreChosenDeck(nextVisit, storage);
    expect(nextVisit.getSelected().id).toBe(phaseOneTestDeck.id);
  });

  it("refuses a deck that is not on offer, changing nothing", () => {
    const registry = twoDecks();
    const storage = new MemoryTextStorage();
    expect(chooseDeck(registry, storage, "no-such-deck")).toEqual({
      ok: false,
      reason: "unknown-deck",
    });
    expect(registry.getSelected().id).toBe(atelierStandardDeck.id);
    expect(storage.read()).toBeNull();
  });

  it("still deals from the deck when this device cannot remember it", () => {
    const registry = twoDecks();
    const storage = new MemoryTextStorage();
    storage.failWrites = true;
    expect(chooseDeck(registry, storage, phaseOneTestDeck.id)).toEqual({
      ok: false,
      reason: "not-saved",
    });
    expect(registry.getSelected().id).toBe(phaseOneTestDeck.id);
  });
});

describe("restoring the chosen deck", () => {
  it("keeps the default deck when nothing usable is stored", () => {
    for (const text of [
      null,
      "nope",
      "{}",
      JSON.stringify({ schemaVersion: 2, deckId: phaseOneTestDeck.id }),
      JSON.stringify({ schemaVersion: 1, deckId: "retired-deck" }),
    ]) {
      const registry = twoDecks();
      const storage = new MemoryTextStorage();
      if (text !== null) storage.write(text);
      restoreChosenDeck(registry, storage);
      expect(registry.getSelected().id, String(text)).toBe(
        atelierStandardDeck.id,
      );
    }
  });
});
