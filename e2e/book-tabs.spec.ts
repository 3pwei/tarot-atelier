import { expect, test, type Page } from "@playwright/test";

/** The cloth tabs reach the spreads, the codex and the records from anywhere. */

function tab(page: Page, name: string) {
  return page
    .getByRole("navigation", { name: "書籤" })
    .getByRole("link", { name: new RegExp(`^${name}`, "u") });
}

test("the tabs turn to each section and mark where the reader is", async ({
  page,
}) => {
  await page.goto("/#spread-three-card");
  await expect(tab(page, "牌陣")).toHaveAttribute("aria-current", "page");

  await tab(page, "牌庫").click();
  await expect(
    page.getByRole("heading", { name: "The Codex of Cards" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/#codex$/u);
  await expect(tab(page, "牌庫")).toHaveAttribute("aria-current", "page");

  await tab(page, "紀錄").click();
  await expect(page).toHaveURL(/#records$/u);
  await expect(tab(page, "紀錄")).toHaveAttribute("aria-current", "page");

  await tab(page, "牌陣").click();
  await expect(page).toHaveURL(/#contents$/u);
  await expect(
    page.getByRole("button", { name: /^The Three Cards，/u }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /^The Codex，/u })).toHaveCount(
    0,
  );
});

test("the tabs work from the keyboard", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard use is checked on the desktop layout");
  await page.goto("/#contents");
  await tab(page, "牌庫").focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#codex$/u);
});

test("the tabs stand clear of the page and stay on screen", async ({
  page,
}) => {
  await page.goto("/#contents");
  const viewport = page.viewportSize();
  if (!viewport) throw new Error("no viewport");
  for (const name of ["牌陣", "牌庫", "紀錄"]) {
    const box = await tab(page, name).boundingBox();
    if (!box) throw new Error(`${name} is not laid out`);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
    // Big enough for a fingertip.
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(28);
  }
});

test("the closed book shows no tabs", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: "書籤" })).toHaveCount(0);
});

test("on a phone the tabs share the page's top edge equally", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "the tabs stand on the fore-edge on a wide screen");
  await page.goto("/#contents");
  const spread = await page.locator(".book-spread").boundingBox();
  if (!spread) throw new Error("the page is not laid out");
  const boxes = [];
  for (const name of ["牌陣", "牌庫", "紀錄"]) {
    const box = await tab(page, name).boundingBox();
    if (!box) throw new Error(`${name} is not laid out`);
    boxes.push(box);
  }
  const [first, , last] = boxes;
  if (!first || !last) throw new Error("three tabs expected");
  for (const box of boxes) expect(box.width).toBeCloseTo(first.width, 0);
  expect(first.x).toBeCloseTo(spread.x, 0);
  expect(last.x + last.width).toBeCloseTo(spread.x + spread.width, 0);
});
