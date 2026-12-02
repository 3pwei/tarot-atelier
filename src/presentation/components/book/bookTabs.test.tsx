import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  chapter,
  CODEX,
  CONTENTS,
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

describe("the book's tabs", () => {
  it("are the spreads, the codex and the records, top to bottom", () => {
    expect(BOOK_TABS.map((tab) => tab.label)).toEqual(["牌陣", "牌庫", "紀錄"]);
    expect(BOOK_TABS.map((tab) => tab.place)).toEqual([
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
    render(<BookTabs place={chapter("three-card")} onOpen={onOpen} />);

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

  it("leaves a modified click to the browser, as for opening a new tab", () => {
    const onOpen = vi.fn();
    render(<BookTabs place={CONTENTS} onOpen={onOpen} />);
    fireEvent.click(screen.getByRole("link", { name: "紀錄" }), {
      ctrlKey: true,
    });
    expect(onOpen).not.toHaveBeenCalled();
  });
});
