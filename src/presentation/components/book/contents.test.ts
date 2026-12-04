import { describe, expect, it } from "vitest";
import {
  BUILT_IN_TEMPLATES,
  type SpreadTemplate,
} from "@/domain/spread/templates";
import {
  chapter,
  CODEX,
  LETTER,
  RECORDS,
} from "@/presentation/components/book/bookPlace";
import { BUILT_IN_CHAPTER_TITLES } from "@/presentation/components/book/bookTitles";
import {
  chapterTitle,
  contentsFor,
  runningHeadFor,
  titleLanguageOf,
  toRoman,
} from "@/presentation/components/book/contents";

const saved: SpreadTemplate = {
  id: "my-own",
  name: "斜放三張",
  builtIn: false,
  positions: [{ name: "", question: "?", x: 0.5, y: 0.5, rotation: 0 }],
};

describe("chapterTitle", () => {
  it("gives every built-in spread an English title", () => {
    for (const template of BUILT_IN_TEMPLATES) {
      expect(BUILT_IN_CHAPTER_TITLES[template.id]).toBeTruthy();
    }
    expect(chapterTitle(BUILT_IN_TEMPLATES[0]!, "en")).toBe("The Three Cards");
  });

  it("in Chinese, takes the spread's own name", () => {
    expect(BUILT_IN_TEMPLATES.map((t) => chapterTitle(t, "zh-Hant"))).toEqual([
      "時間之流",
      "單張指引",
      "十字路口",
      "全景之環",
    ]);
  });

  it("keeps the name the reader gave a saved spread in both languages", () => {
    expect(chapterTitle(saved, "en")).toBe("斜放三張");
    expect(chapterTitle(saved, "zh-Hant")).toBe("斜放三張");
  });
});

describe("contentsFor", () => {
  it("lists the letter page, one chapter per spread in library order, then the appendix", () => {
    const entries = contentsFor([...BUILT_IN_TEMPLATES, saved], "en");
    expect(entries[0]!.place).toEqual(LETTER);
    expect(entries.slice(1).map((entry) => entry.title)).toEqual([
      "The Three Cards",
      "The Single Card",
      "The Cross",
      "The Circle",
      "斜放三張",
      "The Codex",
      "The Records",
    ]);
    expect(entries[5]!.place).toEqual(chapter("my-own"));
    expect(entries[5]!.titleLanguage).toBe("zh-Hant");
    expect(entries[1]!.titleLanguage).toBe("en");
    expect(entries.at(-2)!.place).toEqual(CODEX);
    expect(entries.at(-1)!.place).toEqual(RECORDS);
  });

  it("numbers entries in roman numerals and counts pages in order", () => {
    const entries = contentsFor(BUILT_IN_TEMPLATES, "en");
    expect(entries.map((entry) => entry.numeral)).toEqual([
      "",
      "I.",
      "II.",
      "III.",
      "IV.",
      "V.",
      "VI.",
    ]);
    // The letter page's two pages come before the chapters.
    expect(entries.map((entry) => entry.page)).toEqual([
      3, 5, 7, 9, 11, 13, 93,
    ]);
    expect(entries.map((entry) => entry.section)).toEqual([
      "oracle",
      "spreads",
      "spreads",
      "spreads",
      "spreads",
      "appendix",
      "appendix",
    ]);
  });

  it("still has an appendix when every spread was deleted", () => {
    expect(contentsFor([], "en").map((entry) => entry.title)).toEqual([
      "The Letter",
      "The Codex",
      "The Records",
    ]);
  });

  it("titles every entry in Chinese when the reader chose Chinese", () => {
    const entries = contentsFor([...BUILT_IN_TEMPLATES, saved], "zh-Hant");
    expect(entries.map((entry) => entry.title)).toEqual([
      "寫信",
      "時間之流",
      "單張指引",
      "十字路口",
      "全景之環",
      "斜放三張",
      "牌義圖鑑",
      "歷史紀錄",
    ]);
    expect(entries.every((entry) => entry.titleLanguage === "zh-Hant")).toBe(
      true,
    );
  });
});

describe("toRoman", () => {
  it("writes the numerals a contents page needs", () => {
    expect([1, 4, 9, 14, 30, 40].map(toRoman)).toEqual([
      "I",
      "IV",
      "IX",
      "XIV",
      "XXX",
      "XL",
    ]);
  });
});

describe("titleLanguageOf", () => {
  it("sets latin titles in the English face", () => {
    expect(titleLanguageOf("The Three Cards")).toBe("en");
    expect(titleLanguageOf("Love & Work: 2026")).toBe("en");
  });

  it("keeps any other title in the page's own face", () => {
    expect(titleLanguageOf("斜放三張")).toBe("zh-Hant");
    expect(titleLanguageOf("My 三張")).toBe("zh-Hant");
  });
});

describe("runningHeadFor", () => {
  it("pairs the numeral and the title above a chapter", () => {
    const [letter, first] = contentsFor(BUILT_IN_TEMPLATES, "en");
    expect(runningHeadFor(first!)).toBe("I · The Three Cards");
    // the letter is not numbered: its head is its title alone.
    expect(runningHeadFor(letter!)).toBe("The Letter");
  });
});
