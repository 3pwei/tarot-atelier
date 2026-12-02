import type { Deck } from "@/domain/deck/deck";
import { isTarotDeck } from "@/domain/deck/tarotCards";
import {
  cardContentMapSchema,
  READING_CONTENT_SCHEMA_VERSION,
  readingPhrasesSchema,
  type DeckReadingContent,
  type ReadingPhrases,
} from "@/infrastructure/reading/content/readingContent";

/**
 * Loads the content written for the tarot's 78 cards. Each file is a separate
 * chunk, fetched only when a reading is requested, so the first page load is
 * unaffected.
 */
async function loadTarotContent(): Promise<DeckReadingContent> {
  const files = await Promise.all([
    import("./majors-00-10.zh-Hant.json"),
    import("./majors-11-21.zh-Hant.json"),
    import("./minors-wands.zh-Hant.json"),
    import("./minors-cups.zh-Hant.json"),
    import("./minors-swords.zh-Hant.json"),
    import("./minors-pentacles.zh-Hant.json"),
  ]);
  const cards = cardContentMapSchema.parse(
    Object.assign({}, ...files.map((file) => file.default)),
  );
  return {
    schemaVersion: READING_CONTENT_SCHEMA_VERSION,
    covers: "tarot",
    locale: "zh-Hant",
    authorship: {
      writtenBy: "Claude (Anthropic), for Tarot Atelier",
      review: "pending-owner-review",
      license:
        "Original project content; source-available with this repository",
    },
    cards,
  };
}

/**
 * The written content for this deck: every tarot deck shares the tarot's,
 * whatever its art. `undefined` for decks outside the tarot, which are read
 * from their own meanings.
 */
export async function loadDeckReadingContent(
  deck: Deck,
): Promise<DeckReadingContent | undefined> {
  return isTarotDeck(deck) ? loadTarotContent() : undefined;
}

export async function loadReadingPhrases(): Promise<ReadingPhrases> {
  const file = await import("./readingPhrases.zh-Hant.json");
  return readingPhrasesSchema.parse(file.default);
}
