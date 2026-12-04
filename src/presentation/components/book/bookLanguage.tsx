"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { LanguagePreferenceStorage } from "@/application/ports/textStorage";
import {
  DEFAULT_LANGUAGE_PREFERENCE,
  loadLanguagePreference,
  saveLanguagePreference,
  type SiteLanguage,
} from "@/application/use-cases/languagePreference";
import {
  BOOK_TITLES,
  type BookTitles,
} from "@/presentation/components/book/bookTitles";
import { useAtelierServices } from "@/presentation/services/atelierServices";

export interface BookLanguage {
  readonly language: SiteLanguage;
  /**
   * The stored choice has been read. Until then `language` is the default,
   * and what lists titles (the contents) waits, so it never shows one
   * language and then the other.
   */
  readonly known: boolean;
  readonly choose: (language: SiteLanguage) => void;
}

const BookLanguageContext = createContext<BookLanguage>({
  language: DEFAULT_LANGUAGE_PREFERENCE.language,
  known: true,
  choose: () => undefined,
});

/**
 * The language chosen in this visit, by storage, so a switch holds even
 * where the browser refuses to store it.
 */
const chosenIn = new WeakMap<LanguagePreferenceStorage, SiteLanguage>();

/** Who to tell when the language stored in a given storage changes. */
const listenersOf = new WeakMap<LanguagePreferenceStorage, Set<() => void>>();

function subscribeTo(storage: LanguagePreferenceStorage) {
  return (onChange: () => void) => {
    const listeners = listenersOf.get(storage) ?? new Set<() => void>();
    listeners.add(onChange);
    listenersOf.set(storage, listeners);
    return () => listeners.delete(onChange);
  };
}

/**
 * The reader's language for the book's titles, kept on this device. It is
 * read before the first paint in the browser; the static page, built
 * without storage, does not know it yet.
 */
function useLanguagePreference(): BookLanguage {
  const { languagePreferenceStorage: storage } = useAtelierServices();
  const subscribe = useMemo(() => subscribeTo(storage), [storage]);
  const stored = useSyncExternalStore<SiteLanguage | undefined>(
    subscribe,
    () => chosenIn.get(storage) ?? loadLanguagePreference(storage).language,
    () => undefined,
  );

  const choose = useCallback(
    (next: SiteLanguage) => {
      chosenIn.set(storage, next);
      saveLanguagePreference(storage, { language: next });
      listenersOf.get(storage)?.forEach((onChange) => onChange());
    },
    [storage],
  );

  return useMemo(
    () => ({
      language: stored ?? DEFAULT_LANGUAGE_PREFERENCE.language,
      known: stored !== undefined,
      choose,
    }),
    [stored, choose],
  );
}

/** Gives every page of the book the same language, switched in one place. */
export function BookLanguageProvider({
  children,
}: {
  readonly children: ReactNode;
}) {
  const value = useLanguagePreference();
  return <BookLanguageContext value={value}>{children}</BookLanguageContext>;
}

export function useBookLanguage(): BookLanguage {
  return useContext(BookLanguageContext);
}

/** The titles the book prints in the reader's language, and that language. */
export function useBookTitles(): BookTitles & {
  readonly language: SiteLanguage;
} {
  const { language } = useBookLanguage();
  return { ...BOOK_TITLES[language], language };
}
