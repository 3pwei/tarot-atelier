import { expect, test } from "@playwright/test";

/** A first visit: nothing chosen yet, so the book is titled in Chinese. */
test.use({ storageState: { cookies: [], origins: [] } });

test("titles the book in Chinese, and switches to English and back", async ({
  page,
}, testInfo) => {
  await page.goto("/#contents");
  await expect(page.getByRole("heading", { name: "目錄" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^時間之流，/u }),
  ).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("contents-zh.png") });

  await page.getByRole("button", { name: "章節名稱改用英文" }).click();
  await expect(page.getByRole("heading", { name: "Contents" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^The Three Cards，/u }),
  ).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("contents-en.png") });

  // The choice is kept for the next visit.
  await page.reload();
  await expect(page.getByRole("heading", { name: "Contents" })).toBeVisible();

  await page.getByRole("button", { name: "章節名稱改用中文" }).click();
  await expect(page.getByRole("heading", { name: "目錄" })).toBeVisible();
});

test("titles a chapter and the records in Chinese", async ({ page }) => {
  await page.goto("/#spread-five-card");
  await expect(page.getByRole("heading", { name: "十字路口" })).toBeVisible();
  await page.goto("/#records");
  await page.reload();
  await expect(page.getByRole("heading", { name: "歷史紀錄" })).toBeVisible();
});

test("reads the codex in English, with no Chinese, once English is chosen", async ({
  page,
}, testInfo) => {
  await page.goto("/#contents");
  await page.getByRole("button", { name: "章節名稱改用英文" }).click();
  await page.goto("/#codex");
  await page.reload();
  await expect(
    page.getByRole("heading", { level: 2, name: "The Fool" }),
  ).toBeVisible();
  await expect(page.getByText("Beginnings · Trust")).toBeVisible();
  const words = await page
    .locator(".codex__copy, .codex__tabs, .codex__credit")
    .allTextContents();
  expect(words.join(" ")).not.toMatch(/\p{Script=Han}/u);
  await expect(page.locator(".page-turn")).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath("codex-en.png") });
});
