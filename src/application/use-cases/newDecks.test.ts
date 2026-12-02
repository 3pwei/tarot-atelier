import { describe, expect, it } from "vitest";
import { MemoryTextStorage } from "@/application/testing/memoryTextStorage";
import { markDeckSeen, newDeckIds } from "@/application/use-cases/newDecks";
import {
  atelierStandardDeck,
  pixelNightDeck,
} from "@/domain/deck/builtinDecks";
import { phaseOneTestDeck } from "@/domain/deck/testing/testDeck";
import { registryOf } from "@/domain/reading/testing/readingFixtures";

const registry = () =>
  registryOf(atelierStandardDeck, pixelNightDeck, phaseOneTestDeck);

describe("new decks", () => {
  it("are every deck but the default one, until the reader looks at them", () => {
    const storage = new MemoryTextStorage();
    expect(newDeckIds(registry(), storage)).toEqual([
      pixelNightDeck.id,
      phaseOneTestDeck.id,
    ]);

    expect(markDeckSeen(storage, pixelNightDeck.id)).toEqual({ ok: true });
    expect(newDeckIds(registry(), storage)).toEqual([phaseOneTestDeck.id]);
  });

  it("stay seen across visits, and a deck is only remembered once", () => {
    const storage = new MemoryTextStorage();
    markDeckSeen(storage, pixelNightDeck.id);
    markDeckSeen(storage, pixelNightDeck.id);
    expect(JSON.parse(storage.read() ?? "")).toEqual({
      schemaVersion: 1,
      deckIds: [pixelNightDeck.id],
    });
  });

  it("are none when the default deck is the only one", () => {
    expect(
      newDeckIds(registryOf(atelierStandardDeck), new MemoryTextStorage()),
    ).toEqual([]);
  });

  it("are all new again when the store cannot be read", () => {
    for (const text of [
      "nope",
      "{}",
      JSON.stringify({ schemaVersion: 2, deckIds: [] }),
    ]) {
      const storage = new MemoryTextStorage();
      storage.write(text);
      expect(newDeckIds(registry(), storage), text).toHaveLength(2);
    }
  });

  it("says so when this device cannot remember a deck", () => {
    const storage = new MemoryTextStorage();
    storage.failWrites = true;
    expect(markDeckSeen(storage, pixelNightDeck.id)).toEqual({
      ok: false,
      reason: "not-saved",
    });
  });
});
