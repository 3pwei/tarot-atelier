import type { SiteLanguage } from "@/application/use-cases/languagePreference";

/** The titles the book prints, in each language the reader can choose. */
export interface BookTitles {
  readonly contents: string;
  readonly spreadsSection: string;
  readonly letter: string;
  readonly codex: string;
  readonly codexHeading: string;
  readonly records: string;
  readonly readingTitle: string;
}

export const BOOK_TITLES: Readonly<Record<SiteLanguage, BookTitles>> =
  Object.freeze({
    "zh-Hant": Object.freeze({
      contents: "目錄",
      spreadsSection: "— 牌陣 —",
      letter: "寫信",
      codex: "牌義圖鑑",
      codexHeading: "牌義圖鑑",
      records: "歷史紀錄",
      readingTitle: "牌陣解讀",
    }),
    en: Object.freeze({
      contents: "Contents",
      spreadsSection: "— Spreads —",
      letter: "The Letter",
      codex: "The Codex",
      codexHeading: "The Codex of Cards",
      records: "The Records",
      readingTitle: "Card Reading",
    }),
  });

/**
 * The built-in spreads' English chapter titles, by template id. In Chinese
 * a chapter takes its spread's name, and a spread the reader saved keeps the
 * name they gave it in both.
 */
export const BUILT_IN_CHAPTER_TITLES: Readonly<Record<string, string>> =
  Object.freeze({
    "single-card": "The Single Card",
    "three-card": "The Three Cards",
    "five-card": "The Cross",
    circle: "The Circle",
  });

/** The switch's own words: each language named in itself. */
export const LANGUAGE_SWITCH_COPY = Object.freeze({
  names: Object.freeze<Record<SiteLanguage, string>>({
    "zh-Hant": "中",
    en: "EN",
  }),
  group: "章節名稱語言",
  label: (language: SiteLanguage) =>
    language === "zh-Hant" ? "章節名稱改用中文" : "章節名稱改用英文",
});
