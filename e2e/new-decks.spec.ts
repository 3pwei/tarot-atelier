import { expect, test } from "@playwright/test";
import { PIXEL_NIGHT_DECK_ID } from "../src/domain/deck/builtinDecks";
import { chooseDeck } from "./support/deckPicker";

/** The codex in its default language, Chinese, as these read it. */
test.use({ storageState: { cookies: [], origins: [] } });

/** A deck the reader has not looked at is marked, on its tab and in the codex. */

test("a new deck is marked until the reader chooses it", async ({ page }) => {
  await page.goto("/#contents");
  const tabs = page.getByRole("navigation", { name: "書籤" });
  const codexTab = tabs.getByRole("link", { name: "牌庫（有新牌組）" });
  await expect(codexTab.locator(".new-dot")).toBeVisible();

  await codexTab.click();
  const deckToggle = page.getByRole("button", { name: /^目前牌組：/u });
  await expect(deckToggle).toHaveAccessibleName(/有新牌組$/u);
  await expect(deckToggle.locator(".new-dot")).toBeVisible();
  await deckToggle.click();
  const pixel = page
    .getByRole("list", { name: "目前牌組" })
    .locator(`button[data-deck-id="${PIXEL_NIGHT_DECK_ID}"]`);
  await expect(pixel).toHaveAccessibleName(
    /^夜色像素塔羅（78 張）\s*（新牌組）$/u,
  );
  await expect(pixel.locator(".deck-picker__badge")).toHaveText("新");
  await expect(pixel.locator(".deck-picker__badge")).toBeVisible();
  await page.keyboard.press("Escape");

  await chooseDeck(page, PIXEL_NIGHT_DECK_ID);
  await expect(tabs.getByRole("link", { name: "牌庫" })).toBeVisible();
  await expect(page.locator(".new-dot")).toHaveCount(0);

  await page.reload();
  await expect(tabs.getByRole("link", { name: "牌庫" })).toBeVisible();
  await expect(page.locator(".new-dot")).toHaveCount(0);
});
