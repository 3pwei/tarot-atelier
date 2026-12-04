import { expect, test, type Page } from "@playwright/test";

/**
 * Every sheet of paper keeps its torn edge while a page turns, not only once
 * it lands: each paper surface a turn paints is masked, itself or by the
 * page around it.
 */

function tab(page: Page, name: string) {
  return page
    .getByRole("navigation", { name: "書籤" })
    .getByRole("link", { name: new RegExp(`^${name}`, "u") });
}

/**
 * Left straight on purpose: the fold's shading strips are light, not paper,
 * and a riffle's blank sheets in flight are too fast to see (turning.css).
 * The sheet a riffle lands on, the one carrying a back, keeps its edge.
 */
const STRAIGHT_BY_DESIGN = [
  ".page-turn__shade",
  ".page-turn__rim",
  ".page-turn__sheet:not(:has(.page-turn__sheet-back))",
];

/**
 * Watches one turn from start to end and returns each painted paper surface
 * that showed without the torn edge, by its class.
 */
async function straightEdgesDuring(page: Page, turn: () => Promise<void>) {
  await page.evaluate((straightByDesign) => {
    const seen = new Set<string>();
    const painted = (style: CSSStyleDeclaration) =>
      style.backgroundImage !== "none" ||
      style.backgroundColor !== "rgba(0, 0, 0, 0)";
    const masked = (element: Element | null): boolean =>
      element !== null &&
      (getComputedStyle(element).maskImage !== "none" ||
        masked(element.parentElement));
    let turning = false;
    const look = () => {
      const turn = document.querySelector(".page-turn");
      for (const element of turn?.querySelectorAll("*") ?? []) {
        const { width, height } = element.getBoundingClientRect();
        if (width < 100 || height < 100) continue;
        if (straightByDesign.some((selector) => element.closest(selector))) {
          continue;
        }
        const style = getComputedStyle(element);
        if (Number(style.opacity) < 0.05 || !painted(style)) continue;
        if (!masked(element)) seen.add(String(element.className));
      }
      // The page is staged before it turns: watch until a turn has ended.
      if (turn) turning = true;
      if (turn || !turning) requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
    Object.assign(window, { straightEdges: seen });
  }, STRAIGHT_BY_DESIGN);
  await turn();
  await expect(page.locator(".page-turn")).toHaveCount(1);
  await expect(page.locator(".page-turn")).toHaveCount(0, { timeout: 8000 });
  return page.evaluate(() =>
    Array.from(
      (window as unknown as { straightEdges: Set<string> }).straightEdges,
    ),
  );
}

test("a page turned back keeps its torn edge throughout", async ({ page }) => {
  await page.goto("/#codex");
  await expect(
    page.getByRole("heading", { name: "The Codex of Cards" }),
  ).toBeVisible();
  const straight = await straightEdgesDuring(page, () =>
    tab(page, "紀錄").click(),
  );
  expect(straight).toEqual([]);
});

test("pages riffled through keep their torn edges throughout", async ({
  page,
}) => {
  await page.goto("/#records");
  await expect(
    page.getByRole("heading", { name: "The Records" }),
  ).toBeVisible();
  const straight = await straightEdgesDuring(page, () =>
    tab(page, "寫信").click(),
  );
  expect(straight).toEqual([]);
});
