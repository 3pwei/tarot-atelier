import type { SiteLanguage } from "@/application/use-cases/languagePreference";
import type { CardSection } from "@/presentation/components/codex/cardFilters";

/**
 * The codex's words in one language: what is read, the labels a screen
 * reader hears, and the English lettering of its controls (Face, Back,
 * Upright, Reversed), which reads the same in both.
 */
export interface CodexCopy {
  readonly cardLabel: string;
  readonly catalogTitle: string;
  readonly emptyDeck: string;
  readonly keywords: string;
  readonly upright: string;
  readonly reversed: string;
  readonly uprightEnglish: string;
  readonly reversedEnglish: string;
  readonly noReversals: string;
  readonly sideLabel: string;
  readonly orientationLabel: string;
  readonly face: string;
  readonly faceLabel: string;
  readonly back: string;
  readonly backLabel: string;
  readonly deckLabel: string;
  readonly newDeckBadge: string;
  readonly newDeckHint: string;
  readonly hasNewDecks: string;
  readonly deckTitle: (name: string, cards: number) => string;
  readonly count: (cards: number) => string;
  readonly majorArcana: string;
  readonly ownCard: string;
  readonly reversible: string;
  readonly uprightOnly: string;
  /** The tabs that divide a tarot deck. */
  readonly sections: Readonly<Record<CardSection, string>>;
  /** A suit as a card's kind, under its name. */
  readonly suits: Readonly<Record<Exclude<CardSection, "major">, string>>;
}

const CONTROL_LETTERING = {
  uprightEnglish: "Upright",
  reversedEnglish: "Reversed",
  face: "Face",
  back: "Back",
} as const;

export const CODEX_COPY: Readonly<Record<SiteLanguage, CodexCopy>> =
  Object.freeze({
    "zh-Hant": Object.freeze({
      ...CONTROL_LETTERING,
      cardLabel: "單卡檢視",
      catalogTitle: "卡牌庫",
      emptyDeck: "這副牌組沒有可顯示的卡牌。",
      keywords: "關鍵字",
      upright: "正位",
      reversed: "逆位",
      noReversals: "這副牌組不使用逆位。",
      sideLabel: "牌面或牌背",
      orientationLabel: "卡牌方向",
      faceLabel: "牌面",
      backLabel: "牌背",
      deckLabel: "目前牌組",
      newDeckBadge: "新",
      newDeckHint: "（新牌組）",
      hasNewDecks: "，有新牌組",
      deckTitle: (name: string, cards: number) => `${name}（${cards} 張）`,
      count: (cards: number) => `${cards} 張`,
      majorArcana: "大阿爾克那",
      ownCard: "自製牌",
      reversible: "支援正逆位",
      uprightOnly: "僅正位",
      sections: Object.freeze({
        major: "大牌",
        wands: "權杖",
        cups: "聖杯",
        swords: "寶劍",
        pentacles: "錢幣",
      }),
      suits: Object.freeze({
        wands: "權杖",
        cups: "聖杯",
        swords: "寶劍",
        pentacles: "錢幣",
      }),
    }),
    en: Object.freeze({
      ...CONTROL_LETTERING,
      cardLabel: "Card",
      catalogTitle: "All cards",
      emptyDeck: "This deck has no cards to show.",
      keywords: "Keywords",
      upright: "Upright",
      reversed: "Reversed",
      noReversals: "This deck is read upright only.",
      sideLabel: "Face or back",
      orientationLabel: "Orientation",
      faceLabel: "Face",
      backLabel: "Back",
      deckLabel: "Deck",
      newDeckBadge: "New",
      newDeckHint: " (new deck)",
      hasNewDecks: ", new decks to see",
      deckTitle: (name: string, cards: number) => `${name} (${cards} cards)`,
      count: (cards: number) => `${cards} cards`,
      majorArcana: "Major Arcana",
      ownCard: "Custom card",
      reversible: "Upright and reversed",
      uprightOnly: "Upright only",
      sections: Object.freeze({
        major: "Major",
        wands: "Wands",
        cups: "Cups",
        swords: "Swords",
        pentacles: "Pentacles",
      }),
      suits: Object.freeze({
        wands: "Wands",
        cups: "Cups",
        swords: "Swords",
        pentacles: "Pentacles",
      }),
    }),
  });
