import { expect, test } from "@playwright/test";
import { PIXEL_NIGHT_DECK_ID } from "../src/domain/deck/builtinDecks";
import {
  askMainQuestion,
  deckPile,
  openChapter,
  pickAll,
  reveal,
  slot,
} from "./support/spreadTable";
import { chooseDeck } from "./support/deckPicker";

/** The second deck: chosen in the codex, remembered, and dealt from. */

/** The codex in its default language, Chinese, as these read it. */
test.use({ storageState: { cookies: [], origins: [] } });

test("choosing the pixel deck in the codex deals its cards on the table", async ({
  page,
}) => {
  await page.goto("/#codex");
  await chooseDeck(page, PIXEL_NIGHT_DECK_ID);
  await expect(page.locator(".codex__art .pixel-card")).toBeVisible();

  // Remembered across a fresh visit.
  await page.reload();
  await expect(
    page.getByRole("button", { name: /^目前牌組：夜色像素塔羅/u }),
  ).toBeVisible();

  await openChapter(page);
  await askMainQuestion(page);
  await expect(deckPile(page).locator("img.deck-stack__back")).toHaveAttribute(
    "src",
    /^data:image\/svg\+xml,/u,
  );

  await deckPile(page).click();
  await pickAll(page, 3);
  // The pixel back burns like any other: the card passes through the flame.
  const burning = slot(page, 1).locator("[data-reveal-state='burning']");
  const revealing = reveal(page, 1);
  await expect(burning).toHaveCount(1);
  await revealing;
  await expect(slot(page, 1).locator(".pixel-card").first()).toBeVisible();
});
