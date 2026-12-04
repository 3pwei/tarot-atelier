import { MemoryTextStorage } from "@/application/testing/memoryTextStorage";
import {
  saveLanguagePreference,
  type SiteLanguage,
} from "@/application/use-cases/languagePreference";

/** Storage in which the reader has already chosen `language`. */
export function languageStorageFor(language: SiteLanguage): MemoryTextStorage {
  const storage = new MemoryTextStorage();
  saveLanguagePreference(storage, { language });
  return storage;
}
