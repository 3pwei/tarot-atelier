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

/** The crystal ball: describe, have a spread designed, read with it here. */

const SITUATION = "我在公司五年了，最近有新創找我，薪水高但不穩定。";

async function openCrystalBall(page: Page) {
  await page.goto("/#contents");
  await page
    .getByRole("navigation", { name: "書籤" })
    .getByRole("link", { name: "水晶球" })
    .click();
  await expect(
    page.getByRole("heading", { name: "The Crystal Ball" }),
  ).toBeVisible();
}

async function designFor(page: Page, situation = SITUATION) {
  await page.getByRole("textbox", { name: "你的處境" }).fill(situation);
  await page.getByRole("button", { name: "請水晶球設計牌陣" }).click();
}

test("its tab comes second and opens the crystal ball", async ({ page }) => {
  await openCrystalBall(page);
  const tabs = page.getByRole("navigation", { name: "書籤" }).getByRole("link");
  await expect(tabs.nth(1)).toHaveAccessibleName("水晶球");
  await expect(tabs.nth(1)).toHaveAttribute("aria-current", "page");
  await expect(page).toHaveURL(/#crystal-ball$/u);
});

test("designs a spread, reads with it here, and records the round", async ({
  page,
}) => {
  const situations = await answerDesigns(page);
  await answerReadings(page, { kind: "reading" });
  await openCrystalBall(page);

  await page.getByRole("button", { name: "請水晶球設計牌陣" }).click();
  await expect(
    page.getByText("先寫下你的處境，水晶球才看得見。"),
  ).toBeVisible();
  expect(situations).toEqual([]);

  await designFor(page);
  await expect(
    page.getByRole("heading", { name: SAMPLE_SPREAD_DESIGN.mainQuestion }),
  ).toBeVisible();
  await expect(page.getByText(SAMPLE_SPREAD_DESIGN.rationale)).toBeVisible();
  await expect(
    page.getByRole("list", { name: "牌位" }).getByRole("listitem"),
  ).toHaveCount(3);
  expect(situations).toEqual([SITUATION]);

  await page.getByRole("button", { name: "用這個牌陣占卜" }).click();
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

test("goes back from the table to the design, and describes again from what was written", async ({
  page,
}) => {
  await answerDesigns(page);
  await openCrystalBall(page);
  await designFor(page);
  await page.getByRole("button", { name: "用這個牌陣占卜" }).click();
  await page.getByRole("button", { name: "回到水晶球的設計" }).click();
  await page.getByRole("button", { name: "重新描述" }).click();
  await expect(page.getByRole("textbox", { name: "你的處境" })).toHaveValue(
    SITUATION,
  );
});

test("keeps the design while the reader turns to other tabs, and forgets it on a reload", async ({
  page,
}) => {
  await answerDesigns(page);
  await openCrystalBall(page);
  await designFor(page);
  await expect(
    page.getByRole("button", { name: "用這個牌陣占卜" }),
  ).toBeVisible();

  const tabs = page.getByRole("navigation", { name: "書籤" });
  await tabs.getByRole("link", { name: /^牌庫/u }).click();
  await expect(
    page.getByRole("heading", { name: "The Codex of Cards" }),
  ).toBeVisible();
  await tabs.getByRole("link", { name: "水晶球" }).click();
  await expect(
    page.getByRole("button", { name: "用這個牌陣占卜" }),
  ).toBeVisible();
  await expect(page.getByText(SAMPLE_SPREAD_DESIGN.rationale)).toBeVisible();

  await page.reload();
  await expect(page.getByRole("textbox", { name: "你的處境" })).toHaveValue("");
});

test("says when today's designs are used up, and offers the contents", async ({
  page,
}) => {
  await answerDesigns(page, {
    kind: "refusal",
    status: 429,
    reason: "visitor-limit",
  });
  await openCrystalBall(page);
  await designFor(page);
  await expect(
    page.getByRole("alert").filter({ hasText: "今天的水晶球次數已經用完了" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "改從牌陣目錄選" }).click();
  await expect(page.getByRole("heading", { name: "Contents" })).toBeVisible();
});

test("can be used from the keyboard alone", async ({ page }) => {
  await answerDesigns(page);
  await openCrystalBall(page);
  const field = page.getByRole("textbox", { name: "你的處境" });
  await field.focus();
  await page.keyboard.insertText(SITUATION);
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "請水晶球設計牌陣" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("button", { name: "用這個牌陣占卜" }),
  ).toBeVisible();
});
