import { expect, test } from "@playwright/test";
import { expectOnPaper } from "./support/onPaper";
import { answerReadings } from "./support/readingEndpoint";
import {
  askMainQuestion,
  deckPile,
  openChapter,
  openReading,
  openRecord,
  pickAll,
  readingPanel,
  recordList,
  reveal,
} from "./support/spreadTable";

/**
 * The longest and least breakable things a reader can write: a run of
 * Chinese, a link, a word with no spaces, digits and emoji. Wherever they
 * are printed, they stay on the paper and the book stays on screen.
 */
const EXTREME_QUESTION = [
  "面對目前的身體不適，你可以怎麼照顧自己、調整生活節奏？",
  `https://example.com/${"a".repeat(60)}`,
  "Supercalifragilisticexpialidocious".repeat(2),
  "1234567890".repeat(4),
  "🔮✨🌙".repeat(6),
].join("");
/** A piece of it, to find wherever it is printed. */
const MARKER = "面對目前的身體不適";

test.describe.configure({ timeout: 120_000 });

test("keeps the longest, least breakable question on the paper everywhere", async ({
  page,
}, testInfo) => {
  await answerReadings(page, { kind: "reading" });
  await openChapter(page);
  await askMainQuestion(page, EXTREME_QUESTION);
  await expectOnPaper(page, MARKER);

  await page.locator(".spread-board").scrollIntoViewIfNeeded();
  await deckPile(page).click();
  await pickAll(page, 3);
  for (const index of [1, 2, 3]) await reveal(page, index);
  await openReading(page);
  await expect(
    readingPanel(page).getByText("AI 解讀", { exact: true }),
  ).toBeVisible();
  await expectOnPaper(page, MARKER);

  // The records, loaded afresh: the list, then the round itself.
  await page.goto("/#records");
  await page.reload();
  await expect(recordList(page).getByRole("listitem")).toHaveCount(1);
  await expectOnPaper(page, MARKER);
  await page.screenshot({ path: testInfo.outputPath("records-list.png") });

  await openRecord(page, MARKER);
  await expectOnPaper(page, MARKER);
  await page.screenshot({ path: testInfo.outputPath("record-detail.png") });
});
