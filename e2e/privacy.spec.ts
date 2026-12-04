import { expect, test } from "@playwright/test";

/** The privacy notes: their own page, reached from the book without losing it. */

test("prints the privacy notes on their own page, and leads back to the book", async ({
  page,
}, testInfo) => {
  await page.goto("/privacy/");
  await expect(
    page.getByRole("heading", { level: 1, name: "Privacy" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { level: 2 })).toHaveCount(5);
  await expect(page).toHaveTitle(/隱私說明/u);
  await page.screenshot({
    path: testInfo.outputPath("privacy-page.png"),
    fullPage: true,
  });

  await page.getByRole("link", { name: "‹ 回到魔法書" }).click();
  await expect(page.getByRole("button", { name: "打開魔法書" })).toBeVisible();
});

test("opens the privacy notes in a new tab from the contents", async ({
  page,
  context,
}, testInfo) => {
  await page.goto("/#contents");
  const link = page.getByRole("link", { name: "隱私說明" });
  await expect(link).toBeVisible();
  await link.scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath("contents-link.png") });

  const [notes] = await Promise.all([
    context.waitForEvent("page"),
    link.click(),
  ]);
  await expect(
    notes.getByRole("heading", { level: 1, name: "Privacy" }),
  ).toBeVisible();
  // The book stays where it was.
  await expect(page).toHaveURL(/#contents$/u);
});
