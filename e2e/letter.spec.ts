import { expect, test, type Page } from "@playwright/test";
import { SAMPLE_SPREAD_DESIGN } from "../src/application/testing/fakeSpreadDesigner";
import { answerReadings } from "./support/readingEndpoint";
import { answerDesigns } from "./support/spreadDesignEndpoint";
import {
  deckPile,
  openRecords,
  pickAll,
  recordList,
  reveal,
} from "./support/spreadTable";

/** The letter page: write, have a spread designed in reply, read with it here. */

const SITUATION = "我在公司五年了，最近有新創找我，薪水高但不穩定。";

async function openLetter(page: Page) {
  await page.goto("/#contents");
  await page
    .getByRole("navigation", { name: "書籤" })
    .getByRole("link", { name: "寫信" })
    .click();
  await expect(page.getByRole("heading", { name: "The Letter" })).toBeVisible();
}

async function designFor(page: Page, situation = SITUATION) {
  await page.getByRole("textbox", { name: "親愛的占卜師：" }).fill(situation);
  await page.getByRole("button", { name: "封好寄出" }).click();
}

test("its tab comes second and opens the letter page", async ({ page }) => {
  await openLetter(page);
  const tabs = page.getByRole("navigation", { name: "書籤" }).getByRole("link");
  await expect(tabs.nth(1)).toHaveAccessibleName("寫信");
  await expect(tabs.nth(1)).toHaveAttribute("aria-current", "page");
  await expect(page).toHaveURL(/#letter$/u);
});

test("says under the letter that it is not kept, with the privacy notes", async ({
  page,
}, testInfo) => {
  await openLetter(page);
  const note = page.getByText(/不會被保存，也不會拿去訓練 AI/u);
  await note.scrollIntoViewIfNeeded();
  await expect(note.getByRole("link", { name: "隱私說明" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("letter-note.png") });
});

test("designs a spread, reads with it here, and records the round", async ({
  page,
}) => {
  const situations = await answerDesigns(page);
  await answerReadings(page, { kind: "reading" });
  await openLetter(page);

  await page.getByRole("button", { name: "封好寄出" }).click();
  await expect(
    page.getByText("信紙還是空白的，先寫下你的處境。"),
  ).toBeVisible();
  expect(situations).toEqual([]);

  await designFor(page);
  await expect(
    page.getByRole("heading", { name: SAMPLE_SPREAD_DESIGN.mainQuestion }),
  ).toBeVisible();
  await expect(page.getByText(SAMPLE_SPREAD_DESIGN.rationale)).toBeVisible();
  await expect(
    page.getByRole("list", { name: "每張牌要問的事" }).getByRole("listitem"),
  ).toHaveCount(3);
  expect(situations).toEqual([SITUATION]);

  await page.getByRole("button", { name: "照著回信抽牌" }).click();
  await expect(page.locator("[data-slot]")).toHaveCount(3);
  await expect(page.getByRole("button", { name: "編輯牌陣" })).toHaveCount(0);
  await page.locator(".spread-board").scrollIntoViewIfNeeded();
  await deckPile(page).click();
  await pickAll(page, 3);
  for (const index of [1, 2, 3]) await reveal(page, index);
  await expect(page.getByText("牌陣已完成")).toBeVisible();

  await openRecords(page);
  const entries = recordList(page).getByRole("listitem");
  await expect(entries).toHaveCount(1);
  await expect(entries.first()).toContainText(
    SAMPLE_SPREAD_DESIGN.mainQuestion,
  );
});

const replyStage = (page: Page) => page.locator(".reply-art");

test("opens the reply once: the flap folds up, the sheet rises, and the cards appear", async ({
  page,
}) => {
  await answerDesigns(page);
  await openLetter(page);
  await designFor(page);
  await expect(replyStage(page)).toHaveAttribute("data-stage", "opening");
  await expect(
    page.getByRole("heading", { name: SAMPLE_SPREAD_DESIGN.mainQuestion }),
  ).toBeFocused();
  // The opening plays out on its own, in about two seconds.
  await expect(replyStage(page)).toHaveAttribute("data-stage", "open", {
    timeout: 5000,
  });
  await expect(page.locator(".reply-art__card")).toHaveCount(3);

  const tabs = page.getByRole("navigation", { name: "書籤" });
  await tabs.getByRole("link", { name: /^牌庫/u }).click();
  await tabs.getByRole("link", { name: "寫信" }).click();
  await expect(replyStage(page)).toHaveAttribute("data-stage", "open");
});

test("with reduced motion, the reply simply fades in", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await answerDesigns(page);
  await openLetter(page);
  await designFor(page);
  await expect(replyStage(page)).toHaveAttribute("data-stage", "open", {
    timeout: 1500,
  });
  await expect(page.getByText(SAMPLE_SPREAD_DESIGN.rationale)).toBeVisible();
});

test("goes back from the table to the design, and describes again from what was written", async ({
  page,
}) => {
  await answerDesigns(page);
  await openLetter(page);
  await designFor(page);
  await page.getByRole("button", { name: "照著回信抽牌" }).click();
  await page.getByRole("button", { name: "回到占卜師的回信" }).click();
  await page.getByRole("button", { name: "重寫一封" }).click();
  await expect(
    page.getByRole("textbox", { name: "親愛的占卜師：" }),
  ).toHaveValue(SITUATION);
});

test("keeps the design while the reader turns to other tabs, and forgets it on a reload", async ({
  page,
}) => {
  await answerDesigns(page);
  await openLetter(page);
  await designFor(page);
  await expect(
    page.getByRole("button", { name: "照著回信抽牌" }),
  ).toBeVisible();

  const tabs = page.getByRole("navigation", { name: "書籤" });
  await tabs.getByRole("link", { name: /^牌庫/u }).click();
  await expect(
    page.getByRole("heading", { name: "The Codex of Cards" }),
  ).toBeVisible();
  await tabs.getByRole("link", { name: "寫信" }).click();
  await expect(
    page.getByRole("button", { name: "照著回信抽牌" }),
  ).toBeVisible();
  await expect(page.getByText(SAMPLE_SPREAD_DESIGN.rationale)).toBeVisible();

  await page.reload();
  await expect(
    page.getByRole("textbox", { name: "親愛的占卜師：" }),
  ).toHaveValue("");
});

test("says when today's designs are used up, and offers the contents", async ({
  page,
}) => {
  await answerDesigns(page, {
    kind: "refusal",
    status: 429,
    reason: "visitor-limit",
  });
  await openLetter(page);
  await designFor(page);
  await expect(
    page.getByRole("alert").filter({ hasText: "今天能寄的信已經寄完了" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "改從牌陣目錄選" }).click();
  await expect(page.getByRole("heading", { name: "Contents" })).toBeVisible();
});

test("can be used from the keyboard alone", async ({ page }) => {
  await answerDesigns(page);
  await openLetter(page);
  const field = page.getByRole("textbox", { name: "親愛的占卜師：" });
  await field.focus();
  await page.keyboard.insertText(SITUATION);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "封好寄出" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("button", { name: "照著回信抽牌" }),
  ).toBeVisible();
});
