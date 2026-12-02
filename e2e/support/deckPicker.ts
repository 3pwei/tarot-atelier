import type { Page } from "@playwright/test";

/** Opens the codex's deck choice and picks the deck with this id. */
export async function chooseDeck(page: Page, deckId: string): Promise<void> {
  await page.getByRole("button", { name: /^目前牌組：/u }).click();
  await page
    .getByRole("list", { name: "目前牌組" })
    .locator(`button[data-deck-id="${deckId}"]`)
    .click();
}
