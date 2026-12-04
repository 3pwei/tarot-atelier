import { expect, type Page } from "@playwright/test";

/**
 * Where `text` is printed but runs past the page it is printed on, as
 * "tag: first words". Only the innermost elements holding it are checked.
 */
export async function textOffThePage(
  page: Page,
  text: string,
): Promise<string[]> {
  return page.evaluate((needle) => {
    const off: string[] = [];
    for (const sheet of document.querySelectorAll(".book-page")) {
      const edge = sheet.getBoundingClientRect();
      if (edge.width === 0) continue;
      for (const element of sheet.querySelectorAll("*")) {
        if (!element.textContent?.includes(needle)) continue;
        const inner = Array.from(element.children).some((child) =>
          child.textContent?.includes(needle),
        );
        if (inner) continue;
        const box = element.getBoundingClientRect();
        if (box.width === 0) continue;
        if (box.left < edge.left - 1 || box.right > edge.right + 1) {
          off.push(
            `${element.tagName.toLowerCase()}: ${element.textContent.trim().slice(0, 24)}`,
          );
        }
      }
    }
    return off;
  }, text);
}

/**
 * `text` stays on its page wherever it is printed, and the screen never
 * scrolls sideways.
 */
export async function expectOnPaper(page: Page, text: string): Promise<void> {
  expect(await textOffThePage(page, text)).toEqual([]);
  const sideways = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(sideways, "the screen scrolls sideways").toBeLessThanOrEqual(0);
}
