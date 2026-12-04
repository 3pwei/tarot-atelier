import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { registerBuiltInDecks } from "@/application/use-cases/createDeckLibrary";
import { createTestServices } from "@/composition/testing/createTestServices";
import { MemoryTextStorage } from "@/application/testing/memoryTextStorage";
import {
  atelierStandardDeck,
  pixelNightDeck,
} from "@/domain/deck/builtinDecks";
import { phaseOneTestDeck } from "@/domain/deck/testing/testDeck";
import { InMemoryDeckRegistry } from "@/infrastructure/decks/inMemoryDeckRegistry";
import type { PageLayout } from "@/presentation/components/book/pageLayout";
import { Codex } from "@/presentation/components/codex/Codex";
import { AtelierServicesProvider } from "@/presentation/services/atelierServices";
import { languageStorageFor } from "@/application/testing/languageStorage";
import { BookLanguageProvider } from "@/presentation/components/book/bookLanguage";

function renderCodex(
  registry = registerBuiltInDecks(new InMemoryDeckRegistry()),
  layout: PageLayout = "facing-pages",
) {
  return render(
    <AtelierServicesProvider services={createTestServices({ registry })}>
      <Codex layout={layout} />
    </AtelierServicesProvider>,
  );
}

const thumbnails = () => screen.getAllByTestId("catalog-card");
const tab = (name: string) => screen.getByRole("button", { name });
const deckToggle = () => screen.getByRole("button", { name: /^目前牌組：/u });
const chooseDeck = (title: RegExp) => {
  fireEvent.click(deckToggle());
  fireEvent.click(
    within(screen.getByRole("list", { name: "目前牌組" })).getByRole("button", {
      name: title,
    }),
  );
};

describe("Codex", () => {
  it("shows the standard deck a section at a time, all 78 cards between them", () => {
    renderCodex();

    expect(tab("大牌")).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("button", { name: "全部" })).toBeNull();
    const counts = ["大牌", "權杖", "聖杯", "寶劍", "錢幣"].map((name) => {
      fireEvent.click(tab(name));
      expect(screen.getByText(`${thumbnails().length} 張`)).toBeVisible();
      return thumbnails().length;
    });
    expect(counts).toEqual([22, 14, 14, 14, 14]);
  });

  it("reads the chosen card on the facing page, with both its meanings", () => {
    renderCodex();
    fireEvent.click(tab("權杖"));
    const [first] = thumbnails();
    if (!first) throw new Error("no wands");
    fireEvent.click(first);

    expect(first).toHaveAttribute("aria-pressed", "true");
    const card = screen.getByRole("region", { name: "單卡檢視" });
    expect(within(card).getByRole("heading", { level: 2 })).toHaveTextContent(
      "權杖一",
    );
    expect(within(card).getByText("正位")).toBeVisible();
    expect(within(card).getByText("逆位")).toBeVisible();
  });

  it("names the only deck instead of offering a choice", () => {
    renderCodex(new InMemoryDeckRegistry([atelierStandardDeck]));

    expect(
      screen.queryByRole("button", { name: /^目前牌組/u }),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/工坊標準塔羅/u)).toBeInTheDocument();
  });

  it("offers the pixel deck, divided like any tarot deck, and deals from it once chosen", () => {
    const registry = registerBuiltInDecks(new InMemoryDeckRegistry());
    const deckPreferenceStorage = new MemoryTextStorage();
    render(
      <AtelierServicesProvider
        services={createTestServices({ registry, deckPreferenceStorage })}
      >
        <Codex layout="facing-pages" />
      </AtelierServicesProvider>,
    );

    chooseDeck(/^夜色像素塔羅/u);

    expect(tab("大牌")).toHaveAttribute("aria-pressed", "true");
    expect(thumbnails()).toHaveLength(22);
    expect(registry.getSelected().id).toBe(pixelNightDeck.id);
    expect(JSON.parse(deckPreferenceStorage.read() ?? "")).toMatchObject({
      deckId: pixelNightDeck.id,
    });
  });

  it("switches between registered decks and exposes an explicit art fallback", () => {
    const registry = registerBuiltInDecks(new InMemoryDeckRegistry());
    registry.register(phaseOneTestDeck);
    renderCodex(registry);

    chooseDeck(new RegExp(`^${phaseOneTestDeck.manifest.name.zhHant}`, "u"));

    // A deck of its own is shown whole, without the standard sections.
    expect(screen.queryByRole("button", { name: "大牌" })).toBeNull();
    expect(thumbnails()).toHaveLength(3);
    expect(screen.getAllByLabelText("卡圖素材缺失").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "逆位" })).toBeDisabled();
  });

  it("marks decks the reader has not looked at, until one is chosen", () => {
    const seenDecksStorage = new MemoryTextStorage();
    const services = createTestServices({
      registry: registerBuiltInDecks(new InMemoryDeckRegistry()),
      seenDecksStorage,
    });
    const view = render(
      <AtelierServicesProvider services={services}>
        <Codex layout="facing-pages" />
      </AtelierServicesProvider>,
    );

    expect(deckToggle()).toHaveAccessibleName(
      "目前牌組：工坊標準塔羅（78 張），有新牌組",
    );
    fireEvent.click(deckToggle());
    const list = screen.getByRole("list", { name: "目前牌組" });
    expect(
      within(list).getByRole("button", {
        name: "夜色像素塔羅（78 張）（新牌組）",
      }),
    ).toBeVisible();
    // The default deck is where everyone starts, so it is never new.
    expect(
      within(list).getByRole("button", { name: "工坊標準塔羅（78 張）" }),
    ).toHaveAttribute("aria-current", "true");

    fireEvent.click(
      within(list).getByRole("button", { name: /^夜色像素塔羅/u }),
    );
    expect(deckToggle()).toHaveAccessibleName(
      "目前牌組：夜色像素塔羅（78 張）",
    );
    expect(screen.queryByText("新")).toBeNull();

    // Seen stays seen on the next visit.
    view.unmount();
    render(
      <AtelierServicesProvider services={services}>
        <Codex layout="facing-pages" />
      </AtelierServicesProvider>,
    );
    expect(deckToggle()).not.toHaveAccessibleName(/有新牌組/u);
  });

  it("puts the deck list away on Escape, back on its button", () => {
    renderCodex();
    fireEvent.click(deckToggle());
    const list = screen.getByRole("list", { name: "目前牌組" });
    expect(deckToggle()).toHaveAttribute("aria-expanded", "true");

    fireEvent.keyDown(list, { key: "Escape" });
    expect(deckToggle()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("list", { name: "目前牌組" })).toBeNull();
    expect(deckToggle()).toHaveFocus();
  });

  it("turns the card over to its back and keeps reading the same card", () => {
    renderCodex();
    fireEvent.click(screen.getByRole("button", { name: "牌背" }));

    expect(screen.getByLabelText("日蝕牌背")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "牌背" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(
      within(screen.getByRole("region", { name: "單卡檢視" })).getByRole(
        "heading",
        { level: 2 },
      ),
    ).toHaveTextContent("愚者");
  });

  it("lays out the same way under one another on a phone", () => {
    const { container } = renderCodex(undefined, "single-page");
    expect(container.querySelector(".codex")).toHaveAttribute(
      "data-layout",
      "single-page",
    );
    expect(thumbnails()).toHaveLength(22);
  });
  it("reads entirely in English for a reader who chose English", async () => {
    const { container } = render(
      <AtelierServicesProvider
        services={createTestServices({
          registry: registerBuiltInDecks(new InMemoryDeckRegistry()),
          languagePreferenceStorage: languageStorageFor("en"),
        })}
      >
        <BookLanguageProvider>
          <Codex layout="facing-pages" />
        </BookLanguageProvider>
      </AtelierServicesProvider>,
    );

    expect(
      await screen.findByRole("heading", { level: 2, name: "The Fool" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Major Arcana")).toBeInTheDocument();
    expect(screen.getByText("Beginnings · Trust")).toBeInTheDocument();
    expect(screen.getByText(/^Step out with curiosity/u)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cups" }));
    expect(screen.getByText("14 cards")).toBeInTheDocument();

    // Not one Chinese character in what the page says; the card faces are
    // artwork, printed the same in either language.
    const words = Array.from(
      container.querySelectorAll(".codex__copy, .codex__tabs, .codex__credit"),
    )
      .map((part) => part.textContent)
      .join(" ");
    expect(words).not.toMatch(/\p{Script=Han}/u);
  });

  it("shows a card with no English text in its own words", async () => {
    const registry = new InMemoryDeckRegistry();
    registry.register(phaseOneTestDeck);
    render(
      <AtelierServicesProvider
        services={createTestServices({
          registry,
          languagePreferenceStorage: languageStorageFor("en"),
        })}
      >
        <BookLanguageProvider>
          <Codex layout="facing-pages" />
        </BookLanguageProvider>
      </AtelierServicesProvider>,
    );
    const [first] = phaseOneTestDeck.cards;
    if (!first) throw new Error("no card");
    expect(await screen.findByText(first.uprightMeaning)).toBeInTheDocument();
  });
});
