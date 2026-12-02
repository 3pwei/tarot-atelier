import { expect, test, type Page } from "@playwright/test";
import {
  askMainQuestion,
  fannedDeck,
  deckPile,
  openChapter,
} from "./support/spreadTable";

/** The table keeps every short name whole, and pinches start on positions too. */

/**
 * The names that leave the table, if any. Returned rather than asserted, so
 * `expect.poll` retries while the table settles: its fit waits for the
 * board to be measured, and it eases into place.
 */
async function namesOffTable(page: Page): Promise<string[]> {
  const board = await page.locator(".spread-board").boundingBox();
  if (!board) return ["(the table is not laid out)"];
  const names = await page.locator(".spread-slot__name").evaluateAll((nodes) =>
    nodes.map((node) => {
      const box = node.getBoundingClientRect();
      return { text: node.textContent ?? "", top: box.top, bottom: box.bottom };
    }),
  );
  if (names.length === 0) return ["(no names on the table)"];
  return names
    .filter(
      (name) => name.top < board.y || name.bottom > board.y + board.height,
    )
    .map((name) => name.text);
}

test("the circle's bottom name stays whole on the table, before and after the shuffle", async ({
  page,
}) => {
  await openChapter(page, "circle");
  await askMainQuestion(page);
  await page.locator(".spread-board").scrollIntoViewIfNeeded();
  await expect(
    page.locator(".spread-slot__name", { hasText: "未見" }),
  ).toBeVisible();
  await expect.poll(() => namesOffTable(page)).toEqual([]);

  await deckPile(page).click();
  await expect(fannedDeck(page)).toBeVisible();
  await expect.poll(() => namesOffTable(page)).toEqual([]);
});

test("two fingers pinch the table even when one starts on a position", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "a touch pinch needs a touch screen");
  await openChapter(page);
  await page.locator(".spread-board").scrollIntoViewIfNeeded();
  // The first position: the unseen pack sits over the middle one.
  const first = await page.locator("[data-slot]").first().boundingBox();
  if (!first) throw new Error("the first position is not laid out");
  const x = first.x + first.width / 2;
  const y = first.y + first.height / 2;

  const client = await page.context().newCDPSession(page);
  const touch = (
    type: "touchStart" | "touchMove" | "touchEnd",
    spread: number,
  ) =>
    client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints:
        type === "touchEnd"
          ? []
          : [
              { x: x - spread, y, id: 1 },
              { x: x + spread, y, id: 2 },
            ],
    });
  await touch("touchStart", 10);
  for (const spread of [25, 40, 55, 70]) await touch("touchMove", spread);
  await touch("touchEnd", 0);

  await expect(page.locator(".spread-board")).toHaveAttribute(
    "data-zoomed",
    "true",
  );
});
