import { registerBuiltInDecks } from "@/application/use-cases/createDeckLibrary";
import { restoreChosenDeck } from "@/application/use-cases/deckPreference";
import { browserReadingConfig } from "@/infrastructure/config/readingConfig";
import { InMemoryDeckRegistry } from "@/infrastructure/decks/inMemoryDeckRegistry";
import {
  DECK_PREFERENCE_STORAGE_KEY,
  SEEN_DECKS_STORAGE_KEY,
  LocalStorageTextStorage,
  READING_HISTORY_STORAGE_KEY,
  RETIRED_TABLE_STORAGE_KEY,
  SOUND_PREFERENCE_STORAGE_KEY,
  LANGUAGE_PREFERENCE_STORAGE_KEY,
  SPREAD_TEMPLATE_STORAGE_KEY,
} from "@/infrastructure/persistence/localStorageTextStorage";
import {
  createBrowserReadingAllowance,
  createBrowserReadingProvider,
} from "@/infrastructure/reading/readingProviders";
import { createBrowserSpreadDesigner } from "@/infrastructure/spread-design/spreadDesigners";
import { BrowserSharer } from "@/infrastructure/share/browserSharer";
import { WebAudioPageSound } from "@/infrastructure/sound/webAudioPageSound";
import { renderShareImage } from "@/presentation/components/share/renderShareImage";
import type { AtelierServices } from "@/presentation/services/atelierServices";
import { PUBLIC_BASE_PATH } from "@/shared/config/publicBasePath";

/** The site's adapters: built-in decks, this browser's storage, share sheet and AI endpoints. */
export function createBrowserServices(): AtelierServices {
  const registry = registerBuiltInDecks(new InMemoryDeckRegistry());
  const deckPreferenceStorage = new LocalStorageTextStorage(
    DECK_PREFERENCE_STORAGE_KEY,
  );
  restoreChosenDeck(registry, deckPreferenceStorage);
  return {
    registry,
    readingProvider: createBrowserReadingProvider(
      registry,
      browserReadingConfig,
    ),
    readingAllowance: createBrowserReadingAllowance(browserReadingConfig),
    spreadDesigner: createBrowserSpreadDesigner(browserReadingConfig),
    templateStorage: new LocalStorageTextStorage(SPREAD_TEMPLATE_STORAGE_KEY),
    historyStorage: new LocalStorageTextStorage(READING_HISTORY_STORAGE_KEY),
    retiredTableStorage: new LocalStorageTextStorage(RETIRED_TABLE_STORAGE_KEY),
    share: {
      sharer: new BrowserSharer(),
      renderImage: renderShareImage,
      siteUrl: currentSiteUrl,
    },
    pageSound: new WebAudioPageSound(),
    soundPreferenceStorage: new LocalStorageTextStorage(
      SOUND_PREFERENCE_STORAGE_KEY,
    ),
    languagePreferenceStorage: new LocalStorageTextStorage(
      LANGUAGE_PREFERENCE_STORAGE_KEY,
    ),
    deckPreferenceStorage,
    seenDecksStorage: new LocalStorageTextStorage(SEEN_DECKS_STORAGE_KEY),
  };
}

/** This site's address, so previews and production each point to themselves. */
function currentSiteUrl(): string {
  return `${window.location.origin}${PUBLIC_BASE_PATH}/`;
}
