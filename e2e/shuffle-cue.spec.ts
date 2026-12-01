import { expect, test, type Page } from "@playwright/test";
import {
  askMainQuestion,
  deckPile,
  fannedDeck,
  openChapter,
} from "./support/spreadTable";

/** The blank page shows a breathing star where to press, once pressing would shuffle. */

/** The star itself: the cue's own box is a point at the centre. */
function shuffleCue(page: Page) {
  return page.locator(".shuffle-cue__star");
}

test("the star waits for the question, then sits where the cards gather", async ({
  page,
}) => {
  await openChapter(page);
  await expect(page.getByText("請先輸入這次想問的主問題")).toBeVisible();
  await expect(shuffleCue(page)).toBeHidden();

  await askMainQuestion(page);
  await expect(shuffleCue(page)).toBeVisible();

  const pile = await deckPile(page).boundingBox();
  const star = await shuffleCue(page).boundingBox();
  if (!pile || !star) throw new Error("the pack or the star is not laid out");
  expect(
    Math.abs(star.x + star.width / 2 - (pile.x + pile.width / 2)),
  ).toBeLessThan(4);
  expect(
    Math.abs(star.y + star.height / 2 - (pile.y + pile.height / 2)),
  ).toBeLessThan(4);
});

test("pressing the page fades the star and it does not come back", async ({
  page,
}) => {
  await openChapter(page);
  await askMainQuestion(page);
  await page.locator(".spread-board").scrollIntoViewIfNeeded();
  const pile = deckPile(page);

  await pile.focus();
  await page.keyboard.down("Space");
  await expect(page.getByText("洗牌中，放開後收牌攤開")).toBeVisible();
  await expect(shuffleCue(page)).toBeHidden();
  await page.keyboard.up("Space");

  await expect(fannedDeck(page)).toBeVisible();
  await expect(shuffleCue(page)).toHaveCount(0);
});
