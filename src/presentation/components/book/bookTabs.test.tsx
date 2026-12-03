import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MemoryTextStorage } from "@/application/testing/memoryTextStorage";
import { markDeckSeen } from "@/application/use-cases/newDecks";
import { createTestServices } from "@/composition/testing/createTestServices";
import { pixelNightDeck } from "@/domain/deck/builtinDecks";
import {
  chapter,
  CODEX,
  CONTENTS,
  CRYSTAL_BALL,
  COVER,
  FRONTISPIECE,
  RECORDS,
} from "@/presentation/components/book/bookPlace";
import { BookTabs } from "@/presentation/components/book/BookTabs";
import {
  activeTabFor,
  BOOK_TABS,
  showsTabs,
} from "@/presentation/components/book/bookTabs";
import type { BookPlace } from "@/presentation/components/book/bookPlace";
import { AtelierServicesProvider } from "@/presentation/services/atelierServices";

/** The tabs of a reader who has already looked at every deck. */
function renderTabs(
  place: BookPlace,
  onOpen: (place: BookPlace) => void,
  seenDecksStorage = seenEveryDeck(),
  onPrepare: (place: BookPlace) => void = () => {},
) {
  return render(
    <AtelierServicesProvider
      services={createTestServices({ seenDecksStorage })}
    >
      <BookTabs place={place} onOpen={onOpen} onPrepare={onPrepare} />
    </AtelierServicesProvider>,
  );
}

function seenEveryDeck() {
  const storage = new MemoryTextStorage();
  markDeckSeen(storage, pixelNightDeck.id);
  return storage;
}

describe("the book's tabs", () => {
  it("are the crystal ball, the spreads, the codex and the records, top to bottom", () => {
    expect(BOOK_TABS.map((tab) => tab.label)).toEqual([
      "水晶球",
      "牌陣",
      "牌庫",
      "紀錄",
    ]);
    expect(BOOK_TABS.map((tab) => tab.place)).toEqual([
      CRYSTAL_BALL,
      CONTENTS,
      CODEX,
      RECORDS,
    ]);
  });

  it("mark the spreads tab on the contents and in every spread's chapter", () => {
    expect(activeTabFor(CONTENTS)).toBe("spreads");
    expect(activeTabFor(FRONTISPIECE)).toBe("spreads");
    expect(activeTabFor(chapter("three-card"))).toBe("spreads");
    expect(activeTabFor(CODEX)).toBe("codex");
    expect(activeTabFor(RECORDS)).toBe("records");
  });

  it("stay hidden while the book is closed", () => {
    expect(showsTabs(COVER, "facing-pages")).toBe(false);
    expect(showsTabs(COVER, "single-page")).toBe(false);
    expect(activeTabFor(COVER)).toBeUndefined();
    expect(showsTabs(CONTENTS, "single-page")).toBe(true);
  });

  it("stand on the right-hand page, so a phone's frontispiece has none", () => {
    expect(showsTabs(FRONTISPIECE, "single-page")).toBe(false);
    expect(showsTabs(FRONTISPIECE, "facing-pages")).toBe(true);
    expect(showsTabs(chapter("three-card"), "single-page")).toBe(true);
  });
});

describe("BookTabs", () => {
  it("names each tab, marks the open one, and turns to a tab's section", () => {
    const onOpen = vi.fn();
    renderTabs(chapter("three-card"), onOpen);

    expect(
      screen.getByRole("navigation", { name: "書籤" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "牌陣" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    const codex = screen.getByRole("link", { name: "牌庫" });
    expect(codex).not.toHaveAttribute("aria-current");
    expect(codex).toHaveAttribute("href", "#codex");

    fireEvent.click(codex);
    expect(onOpen).toHaveBeenCalledWith(CODEX);
  });

  it("lays a tab's page out as the reader reaches for it", () => {
    const onPrepare = vi.fn();
    renderTabs(CONTENTS, vi.fn(), seenEveryDeck(), onPrepare);
    const codex = screen.getByRole("link", { name: "牌庫" });
    fireEvent.pointerEnter(codex);
    fireEvent.pointerDown(codex);
    fireEvent.focus(codex);
    expect(onPrepare).toHaveBeenCalledTimes(3);
    expect(onPrepare).toHaveBeenLastCalledWith(CODEX);
  });

  it("leaves a modified click to the browser, as for opening a new tab", () => {
    const onOpen = vi.fn();
    renderTabs(CONTENTS, onOpen);
    fireEvent.click(screen.getByRole("link", { name: "紀錄" }), {
      ctrlKey: true,
    });
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("puts a red dot on the codex tab while a deck is new to the reader", () => {
    const view = renderTabs(CONTENTS, vi.fn(), new MemoryTextStorage());
    const codex = screen.getByRole("link", { name: "牌庫（有新牌組）" });
    expect(codex.querySelector(".new-dot")).not.toBeNull();
    view.unmount();

    renderTabs(CONTENTS, vi.fn());
    const seen = screen.getByRole("link", { name: "牌庫" });
    expect(seen.querySelector(".new-dot")).toBeNull();
  });
});
