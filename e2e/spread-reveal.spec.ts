import { expect, test, type Locator } from "@playwright/test";
import {
  askMainQuestion,
  deckPile,
  openChapter,
  slot,
  wheelRisen,
} from "./support/spreadTable";

/** Before the shuffle only the circle shows; the spread comes up once it is done. */

const opacityOf = (locator: Locator) =>
  locator.evaluate((element) => Number(getComputedStyle(element).opacity));

test.beforeEach(async ({ page }) => {
  await openChapter(page);
  await askMainQuestion(page);
});

test("the spread is unseen until the cards are shuffled, then comes up", async ({
  page,
}) => {
  const position = slot(page, 1);
  expect(await opacityOf(position)).toBe(0);
  await expect(position).toHaveCSS("pointer-events", "none");
  // Hidden from the eye only: the positions are still read out.
  await expect(position).toHaveAccessibleName(/.+/u);

  await deckPile(page).click();
  await wheelRisen(page);
  await expect.poll(() => opacityOf(position)).toBe(1);
  await expect(position).not.toHaveCSS("pointer-events", "none");
});

test("the spread comes up gradually", async ({ page }) => {
  await expect(slot(page, 1)).toHaveCSS("transition-property", /opacity/u);
  await expect(slot(page, 1)).toHaveCSS("transition-duration", "0.9s");
});

test("arranging shows the positions whether or not the cards are shuffled", async ({
  page,
}) => {
  await page.getByRole("button", { name: "編輯牌陣" }).click();
  await expect.poll(() => opacityOf(slot(page, 1))).toBe(1);
});

test("with reduced motion the spread appears at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(slot(page, 1)).not.toHaveCSS("transition-property", /opacity/u);
  await deckPile(page).click();
  await wheelRisen(page);
  expect(await opacityOf(slot(page, 1))).toBe(1);
});
