import { expect, test, type Page } from "@playwright/test";
import { READINGS_ROUTE } from "../src/application/reading/readingEndpoint";
import {
  answerAllowance,
  answerReadings,
  MOCK_PRIMARY_INTERPRETATION,
  type EndpointAnswer,
} from "./support/readingEndpoint";
import {
  askMainQuestion,
  deckPile,
  openReading,
  pickAll,
  reveal,
  openChapter,
  readingPanel,
} from "./support/spreadTable";

/** A printed reading's sections: each position, then the spread as a whole. */
const READING_SECTIONS = ".printed-reading__section";

// Deals and burns three cards before reading; software-rendered CI browsers need headroom.
test.describe.configure({ timeout: 90_000 });

/** Records requests that leave the site; the reading must not send any. */
function offSiteRequests(page: Page, baseURL: string | undefined): string[] {
  const siteOrigin = new URL(baseURL ?? "http://127.0.0.1").origin;
  const external: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).origin !== siteOrigin)
      external.push(request.url());
  });
  return external;
}

async function finishSpread(page: Page, answer: EndpointAnswer) {
  const received = await answerReadings(page, answer);
  await openChapter(page);
  await askMainQuestion(page, "面試結果");
  await page.locator(".spread-board").scrollIntoViewIfNeeded();
  const panel = readingPanel(page);
  await expect(page.getByRole("button", { name: "看解讀" })).toHaveCount(0);

  await deckPile(page).click();
  await pickAll(page, 3);
  for (const index of [1, 2, 3]) await reveal(page, index);
  await expect(page.getByText("牌陣已完成")).toBeVisible();
  await openReading(page);
  await panel.scrollIntoViewIfNeeded();
  return { panel, received };
}

test("reads a finished spread with AI through the site's own endpoint", async ({
  page,
  baseURL,
}) => {
  const external = offSiteRequests(page, baseURL);
  const { panel, received } = await finishSpread(page, { kind: "reading" });

  await expect(panel.getByRole("radio")).toHaveCount(0);

  await expect(panel.getByText("AI 解讀", { exact: true })).toBeVisible();
  const sections = panel.locator(READING_SECTIONS);
  await expect(sections).toHaveCount(3 + 3);
  // Printed, the card's symbolism and its sentence make one paragraph,
  // and a jumper has a paragraph of its own after it.
  await expect(sections.first().locator("p").first()).toContainText(
    MOCK_PRIMARY_INTERPRETATION,
  );

  const synthesis = sections.filter({ hasText: "全局關聯" });
  await expect(synthesis.getByText("模擬的 AI 全局關聯。")).toBeVisible();

  expect(received).toHaveLength(1);
  expect(received[0]).toMatchObject({
    mainQuestion: "面試結果",
    positions: [{ index: 1 }, { index: 2 }, { index: 3 }],
  });
  await expect(panel.getByText(/僅供娛樂與自我反思/u)).toBeVisible();
  expect(external).toEqual([]);
});

test("counts down today's free readings under the button", async ({
  page,
}, testInfo) => {
  // Opening the reading reads once; each reading served costs one.
  let served = 0;
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().endsWith(READINGS_ROUTE))
      served += 1;
  });
  await answerAllowance(page, () => ({ limit: 5, remaining: 3 - served }));
  const { panel } = await finishSpread(page, { kind: "reading" });

  await expect(panel.getByText("今日免費解讀 剩 2 / 5 次")).toBeVisible();
  await panel.screenshot({ path: testInfo.outputPath("allowance-left.png") });

  await panel.getByRole("button", { name: "重新產生" }).click();
  await expect(panel.getByText("今日最後 1 次免費解讀")).toBeVisible();
  await panel.screenshot({ path: testInfo.outputPath("allowance-last.png") });

  await panel.getByRole("button", { name: "重新產生" }).click();
  await expect(panel.getByText("今日的星象連結已用盡")).toBeVisible();
  // The reading already served stays on the page.
  await expect(panel.locator(READING_SECTIONS)).toHaveCount(3 + 3);
});

test("shows the cards drawn and mists the reading once free readings are used up", async ({
  page,
  baseURL,
}, testInfo) => {
  const external = offSiteRequests(page, baseURL);
  await answerAllowance(page, () => ({ limit: 5, remaining: 0 }));
  const { panel } = await finishSpread(page, {
    kind: "refusal",
    status: 429,
    reason: "visitor-limit",
  });

  await expect(panel.getByText("今日的星象連結已用盡")).toBeVisible();
  await expect(panel.getByText("明天會恢復 5 次免費解讀")).toBeVisible();
  await expect(panel.getByRole("button", { name: "產生解讀" })).toHaveCount(0);
  await expect(panel.locator(READING_SECTIONS)).toHaveCount(0);
  // The cards drawn show above the mist, one line per position.
  await expect(panel.locator(".frosted-reading__cards li")).toHaveCount(3);
  await panel.screenshot({
    path: testInfo.outputPath("allowance-used-up.png"),
  });
  expect(external).toEqual([]);
});

test("asks to try again, with no sample, when the AI is unavailable", async ({
  page,
}, testInfo) => {
  const { panel } = await finishSpread(page, {
    kind: "refusal",
    status: 503,
    reason: "unavailable",
  });

  await expect(panel.getByText(/星象連結中斷了/u)).toBeVisible();
  await expect(panel.getByRole("button", { name: "再試一次" })).toBeVisible();
  await expect(panel.getByText("範例解牌，不是 AI")).toHaveCount(0);
  await expect(panel.locator(READING_SECTIONS)).toHaveCount(0);
  await panel.screenshot({ path: testInfo.outputPath("ai-unavailable.png") });
});
