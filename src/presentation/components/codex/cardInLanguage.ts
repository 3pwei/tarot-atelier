import type { SiteLanguage } from "@/application/use-cases/languagePreference";
import type { CardDefinition, CardText } from "@/domain/deck/types";
import type { LocalizedName } from "@/domain/deck/types";

/** A name in the reader's language. */
export function nameIn(name: LocalizedName, language: SiteLanguage): string {
  return language === "en" ? name.en : name.zhHant;
}

/**
 * What a card says in the reader's language, and the language it is in. A
 * card with no English text (a deck's own card) is shown in its own words
 * rather than not at all.
 */
export function cardTextIn(
  card: CardDefinition,
  language: SiteLanguage,
): CardText & { readonly language: SiteLanguage } {
  if (language === "en" && card.english) {
    return { ...card.english, language: "en" };
  }
  return {
    keywords: card.keywords,
    uprightMeaning: card.uprightMeaning,
    reversedMeaning: card.reversedMeaning,
    language: "zh-Hant",
  };
}
