import { expect, test } from "@playwright/test";
import { SPREAD_DESIGNS_ROUTE } from "../src/application/reading/readingEndpoint";
import { SAMPLE_SPREAD_DESIGN } from "../src/application/testing/fakeSpreadDesigner";
import { measure, preparePage } from "./support/probe";

/**
 * The letter page's reply opening, on the production build with a throttled
 * CPU. Needs a build with AI on: NEXT_PUBLIC_AI_READINGS=on pnpm perf.
 */
test.describe.configure({ mode: "serial", timeout: 120_000 });

/** Long enough for the opening (about two and a quarter seconds) to finish. */
const OPENING_MS = 2_600;

test("open a reply", async ({ page }, testInfo) => {
  await preparePage(page);
  await page.route(`**/${SPREAD_DESIGNS_ROUTE}`, (route) =>
    route.fulfill({ json: { design: SAMPLE_SPREAD_DESIGN } }),
  );
  await page.goto("/#letter");
  const field = page.getByRole("textbox", { name: "親愛的占卜師：" });
  await expect(field).toBeVisible();
  await field.fill("我在公司五年了，最近有新創找我，薪水高但不穩定。");

  await measure(page, testInfo, "letter-reply-opening", async () => {
    await page.getByRole("button", { name: "封好寄出" }).click();
    await expect(page.locator(".reply-art")).toBeVisible();
    await page.waitForTimeout(OPENING_MS);
  });
  await expect(page.locator(".reply-art")).toHaveAttribute(
    "data-stage",
    "open",
  );
});
