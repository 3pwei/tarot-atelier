import { z } from "zod";
import type { LanguagePreferenceStorage } from "@/application/ports/textStorage";

/** Version of the stored language setting; bump it with a migration. */
export const LANGUAGE_PREFERENCE_VERSION = 1;

/** The languages the site can be read in. */
export const SITE_LANGUAGES = ["zh-Hant", "en"] as const;

export type SiteLanguage = (typeof SITE_LANGUAGES)[number];

export interface LanguagePreference {
  readonly language: SiteLanguage;
}

/** Chinese until the reader chooses otherwise (owner decision, 2026-12-04). */
export const DEFAULT_LANGUAGE_PREFERENCE: LanguagePreference = Object.freeze({
  language: "zh-Hant",
});

const stored = z.strictObject({
  schemaVersion: z.literal(LANGUAGE_PREFERENCE_VERSION),
  language: z.enum(SITE_LANGUAGES),
});

/** The stored setting, or the default when there is none or it is unreadable. */
export function loadLanguagePreference(
  storage: LanguagePreferenceStorage,
): LanguagePreference {
  let text: string | null;
  try {
    text = storage.read();
  } catch {
    return DEFAULT_LANGUAGE_PREFERENCE;
  }
  if (text === null) return DEFAULT_LANGUAGE_PREFERENCE;
  try {
    const parsed = stored.safeParse(JSON.parse(text));
    return parsed.success
      ? { language: parsed.data.language }
      : DEFAULT_LANGUAGE_PREFERENCE;
  } catch {
    return DEFAULT_LANGUAGE_PREFERENCE;
  }
}

export function saveLanguagePreference(
  storage: LanguagePreferenceStorage,
  preference: LanguagePreference,
): { readonly ok: boolean } {
  try {
    storage.write(
      JSON.stringify({
        schemaVersion: LANGUAGE_PREFERENCE_VERSION,
        language: preference.language,
      }),
    );
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
