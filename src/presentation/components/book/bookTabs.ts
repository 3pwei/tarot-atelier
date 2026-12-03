import type { PageLayout } from "@/presentation/components/book/pageLayout";
import {
  CODEX,
  CONTENTS,
  CRYSTAL_BALL,
  RECORDS,
  type BookPlace,
} from "@/presentation/components/book/bookPlace";

export type BookTabId = "crystal-ball" | "spreads" | "codex" | "records";

/** The cloth a tab is cut from; each section keeps its own colour. */
export type TabCloth = "violet" | "burgundy" | "indigo" | "forest";

export interface BookTab {
  readonly id: BookTabId;
  /** Read aloud and shown on hover or focus; the tab itself shows only its icon. */
  readonly label: string;
  /** Where the tab opens the book. */
  readonly place: BookPlace;
  readonly cloth: TabCloth;
}

/**
 * The cloth tabs on the book's fore-edge, top to bottom. A new section of the
 * book is one more tab here.
 */
export const BOOK_TABS: readonly BookTab[] = Object.freeze([
  { id: "spreads", label: "牌陣", place: CONTENTS, cloth: "burgundy" },
  {
    id: "crystal-ball",
    label: "水晶球",
    place: CRYSTAL_BALL,
    cloth: "violet",
  },
  { id: "codex", label: "牌庫", place: CODEX, cloth: "indigo" },
  { id: "records", label: "紀錄", place: RECORDS, cloth: "forest" },
]);

/**
 * The tab marking where the reader is: the spreads tab for the contents,
 * which lists the spreads, and for every spread's chapter. The cover has none.
 */
export function activeTabFor(place: BookPlace): BookTabId | undefined {
  switch (place.kind) {
    case "frontispiece":
    case "contents":
    case "chapter":
      return "spreads";
    case "crystal-ball":
      return "crystal-ball";
    case "codex":
      return "codex";
    case "records":
      return "records";
    case "cover":
      return undefined;
  }
}

/**
 * The tabs stand on the right-hand page's edge, so they show only while
 * that page is open: never on the closed cover, and on a phone, which shows
 * one page at a time, not on the frontispiece, the spread's left page.
 */
export function showsTabs(place: BookPlace, layout: PageLayout): boolean {
  if (place.kind === "cover") return false;
  return !(layout === "single-page" && place.kind === "frontispiece");
}
