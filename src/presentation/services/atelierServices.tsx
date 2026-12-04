"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { PageSound } from "@/application/ports/pageSound";
import type { ReadingAllowanceSource } from "@/application/ports/readingAllowanceSource";
import type { ReadingProvider } from "@/application/ports/readingProvider";
import type { SpreadDesigner } from "@/application/ports/spreadDesigner";
import type {
  DeckPreferenceStorage,
  SeenDecksStorage,
  ReadingHistoryStorage,
  RetiredTableStorage,
  SoundPreferenceStorage,
  LanguagePreferenceStorage,
  SpreadTemplateStorage,
} from "@/application/ports/textStorage";
import type { DeckRegistry } from "@/domain/deck/deckRegistry";
import type { ShareServices } from "@/presentation/components/share/SharePanel";

/**
 * Everything the interface needs from the outside world, as ports. The
 * concrete adapters are chosen once, in `src/composition`, so components
 * never reach into infrastructure and tests swap any of them freely.
 */
export interface AtelierServices {
  readonly registry: DeckRegistry;
  readonly readingProvider: ReadingProvider;
  /** How many free AI readings the visitor has left today. */
  readonly readingAllowance: ReadingAllowanceSource;
  /** Designs a spread for a reader's situation. */
  readonly spreadDesigner: SpreadDesigner;
  readonly templateStorage: SpreadTemplateStorage;
  readonly historyStorage: ReadingHistoryStorage;
  /** Where earlier versions kept the table; cleared on load. */
  readonly retiredTableStorage: RetiredTableStorage;
  readonly share: ShareServices;
  readonly pageSound: PageSound;
  readonly soundPreferenceStorage: SoundPreferenceStorage;
  readonly languagePreferenceStorage: LanguagePreferenceStorage;
  readonly deckPreferenceStorage: DeckPreferenceStorage;
  readonly seenDecksStorage: SeenDecksStorage;
}

const AtelierServicesContext = createContext<AtelierServices | undefined>(
  undefined,
);

export function AtelierServicesProvider({
  services,
  children,
}: {
  readonly services: AtelierServices;
  readonly children: ReactNode;
}) {
  return (
    <AtelierServicesContext value={services}>{children}</AtelierServicesContext>
  );
}

export function useAtelierServices(): AtelierServices {
  const services = useContext(AtelierServicesContext);
  if (!services) {
    throw new Error(
      "No AtelierServicesProvider above this component. Wrap the page in <BrowserServices> from src/composition, or in tests render inside <AtelierServicesProvider services={createTestServices()}>.",
    );
  }
  return services;
}
