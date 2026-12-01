import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  askMainQuestion,
  deckPile,
  fannedDeck,
  slot,
  wheelRisen,
  openChapter,
} from "./support/spreadTable";

/** Hold the pack in the middle to wash, then choose cards from the wheel: tap to lift, tap again to draw. */

test.beforeEach(async ({ page }) => {
  await openChapter(page);
  await askMainQuestion(page);
  await page.locator(".spread-board").scrollIntoViewIfNeeded();
});

async function centreOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("the element is not visible");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Lifts a card from the keyboard; a second Enter would draw it. */
async function lift(page: Page, card: Locator) {
  await card.focus();
  await page.keyboard.press("Enter");
  await expect(card).toHaveAttribute("aria-pressed", "true");
}

/** Taps the point, with a finger on phones and the mouse elsewhere. */
async function tapAt(
  page: Page,
  point: { readonly x: number; readonly y: number },
  isMobile: boolean,
) {
  if (isMobile) await page.touchscreen.tap(point.x, point.y);
  else await page.mouse.click(point.x, point.y);
}

/** A point on the card's upper part, which no neighbour covers once it is lifted. */
async function upperPartOf(card: Locator) {
  const box = await card.boundingBox();
  if (!box) throw new Error("the card is not visible");
  return { x: box.x + box.width / 2, y: box.y + box.height * 0.12 };
}

test("the deck lies in the middle of the table, with no separate shuffle button", async ({
  page,
}) => {
  const board = await page.locator(".spread-board").boundingBox();
  if (!board) throw new Error("the table is not visible");
  const deck = await centreOf(deckPile(page));
  expect(Math.abs(deck.x - (board.x + board.width / 2))).toBeLessThan(
    board.width * 0.05,
  );
  expect(Math.abs(deck.y - (board.y + board.height / 2))).toBeLessThan(
    board.height * 0.08,
  );
  await expect(
    page.getByRole("button", { name: "洗牌", exact: true }),
  ).toHaveCount(0);
});

/** The width of the pack's top card, as laid out (before any transform). */
function topCardWidth(page: Page): Promise<number> {
  return deckPile(page)
    .locator("[data-deck-top]")
    .evaluate((node) => (node as HTMLElement).offsetWidth);
}

test("the page opens blank: the pack is there to hold but not shown", async ({
  page,
}) => {
  const pile = deckPile(page);
  await expect(pile).toBeAttached();
  const shown = await pile.evaluate((node) =>
    [...node.children].some(
      (part) => Number(getComputedStyle(part).opacity) > 0,
    ),
  );
  expect(shown).toBe(false);
});

test("holding the table calls up gold stars that turn into cards, then the wheel of the pack's size", async ({
  page,
}) => {
  const at = await centreOf(deckPile(page));
  const packWidth = await topCardWidth(page);
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await expect(page.locator(".table-vortex__star").first()).toBeVisible();
  await expect(page.locator(".table-vortex__card")).toHaveCount(32);
  // Each star turns into its card edge-on.
  expect(
    await page
      .locator(".table-vortex__unfold")
      .first()
      .evaluate((node) => getComputedStyle(node).animationName),
  ).toBe("vortex-turn-in");
  await page.mouse.up();
  await expect(fannedDeck(page)).toBeVisible({ timeout: 10_000 });
  const wheelCardWidth = await fannedDeck(page)
    .locator("[data-fan-slot]")
    .first()
    .evaluate((node) => (node as HTMLElement).offsetWidth);
  expect(Math.abs(wheelCardWidth - packWidth)).toBeLessThanOrEqual(2);
});

test("the pack is the same size whichever spread is laid out", async ({
  page,
}) => {
  const widths: number[] = [];
  for (const templateId of [
    "three-card",
    "single-card",
    "five-card",
    "circle",
  ]) {
    await openChapter(page, templateId);
    widths.push(await topCardWidth(page));
  }
  for (const width of widths)
    expect(Math.abs(width - widths[0]!)).toBeLessThanOrEqual(1);
  // The circle's positions are smaller than its pack.
  const slotWidth = (await slot(page, 1).boundingBox())?.width ?? 0;
  expect(slotWidth).toBeLessThan(widths[0]!);
});

test("a touch on the pack does not lift or enlarge its top card", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "touch only");
  const pile = deckPile(page);
  const top = pile.locator("[data-deck-top]");
  const before = await top.evaluate((node) => getComputedStyle(node).transform);
  await pile.tap();
  await expect(fannedDeck(page)).toBeVisible();
  // The pack is back once the spread is cleared; a finger leaves no hover.
  await page.getByRole("button", { name: "清除本次牌陣" }).click();
  expect(
    await page
      .locator("[data-deck-top]")
      .evaluate((node) => getComputedStyle(node).transform),
  ).toBe(before);
  expect(
    await page
      .locator(".table-deck")
      .evaluate((node) => getComputedStyle(node).userSelect),
  ).toBe("none");
});

test("stars come in waves, one first and the rest in growing numbers, until thirty-two are in the air", async ({
  page,
}) => {
  const pile = await centreOf(deckPile(page));
  await page.mouse.move(pile.x, pile.y);
  await page.mouse.down();
  // A star is on its way once its journey in from the page's edge has begun.
  const coming = () =>
    page
      .locator(".table-vortex__reach")
      .evaluateAll(
        (stars) =>
          stars.filter((star) =>
            star
              .getAnimations()
              .some(
                (way) => (way.effect?.getComputedTiming().progress ?? 0) > 0,
              ),
          ).length,
      );
  await expect(page.locator(".table-vortex__star")).toHaveCount(32);
  expect(await coming()).toBeLessThanOrEqual(2);
  await expect.poll(coming, { timeout: 8_000 }).toBe(32);
  await page.mouse.up();
  await expect(fannedDeck(page)).toBeVisible({ timeout: 10_000 });
});

test("a quick tap plays the whole whirl faster, then floats every card down to the table", async ({
  page,
}) => {
  await deckPile(page).click();
  await expect
    .poll(
      () =>
        page
          .locator(".table-vortex__camera")
          .evaluate((node) => node.getAnimations()[0]?.playbackRate ?? 0),
      { timeout: 2_000 },
    )
    .toBeGreaterThan(1);
  const settled = page.locator(".table-vortex__settle .table-vortex__laid");
  await expect(settled).toHaveCount(32, { timeout: 8_000 });
  expect(
    await page
      .locator(".table-vortex__spot")
      .first()
      .evaluate((node) => getComputedStyle(node).animationName),
  ).toBe("settle-land");
  await expect(fannedDeck(page)).toBeVisible({ timeout: 8_000 });
});

test("starting over from the laid-out wheel needs no confirmation", async ({
  page,
}) => {
  await deckPile(page).click();
  await expect(fannedDeck(page)).toBeVisible();
  await page.getByRole("button", { name: "清除本次牌陣" }).click();
  await expect(fannedDeck(page)).toHaveCount(0);
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await expect(deckPile(page)).toBeVisible();
});

test("holding the deck keeps shuffling until it is let go", async ({
  page,
}) => {
  const deck = page.getByRole("button", { name: "按住牌堆洗牌" });
  const at = await centreOf(deck);
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  // Longer than one full round: still shuffling while held.
  await page.waitForTimeout(2_000);
  await expect(page.getByText("洗牌中，放開後收牌攤開")).toBeVisible();
  await expect(fannedDeck(page)).toHaveCount(0);

  await page.mouse.up();
  await expect(fannedDeck(page)).toBeVisible();
  await expect(fannedDeck(page).locator("[data-fan-slot]")).toHaveCount(78);
});

type Point = { readonly x: number; readonly y: number };

/** A point on the table, as shares of its width and height. */
async function onTable(page: Page, share: Point): Promise<Point> {
  const box = await page.locator(".spread-board").boundingBox();
  if (!box) throw new Error("the table is not visible");
  return { x: box.x + box.width * share.x, y: box.y + box.height * share.y };
}

/** Presses the table with one finger or the mouse, holds, and lets go. */
async function pressTable(
  page: Page,
  at: Point,
  holdMs: number,
  isMobile: boolean,
  whileHeld: () => Promise<void> = async () => undefined,
) {
  if (!isMobile) {
    await page.mouse.move(at.x, at.y);
    await page.mouse.down();
    await page.waitForTimeout(holdMs);
    await whileHeld();
    await page.mouse.up();
    return;
  }
  const client = await page.context().newCDPSession(page);
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [at],
  });
  await page.waitForTimeout(holdMs);
  await whileHeld();
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
}

test("holding anywhere on the table shuffles, not only the pack", async ({
  page,
  isMobile,
}) => {
  const corner = await onTable(page, { x: 0.08, y: 0.12 });
  await pressTable(page, corner, 1_500, isMobile, async () => {
    await expect(page.getByText("洗牌中，放開後收牌攤開")).toBeVisible();
  });

  await expect(fannedDeck(page)).toBeVisible();
  await expect(fannedDeck(page).locator("[data-fan-slot]")).toHaveCount(78);
});

test("a finger drifting up or down while it holds keeps shuffling", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "only a touch can be taken over as a scroll");
  const at = await centreOf(deckPile(page));
  const client = await page.context().newCDPSession(page);
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [at],
  });
  await page.waitForTimeout(500);
  // Far past the distance at which a browser starts scrolling the page.
  for (const step of [10, 20, 30, 40, 50, 60]) {
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: at.x, y: at.y + step }],
    });
  }
  await page.waitForTimeout(800);
  await expect(page.getByText("洗牌中，放開後收牌攤開")).toBeVisible();
  await expect(fannedDeck(page)).toHaveCount(0);

  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect(fannedDeck(page)).toBeVisible();
});

test("pressing a position before the shuffle shuffles instead of selecting it", async ({
  page,
  isMobile,
}) => {
  await pressTable(page, await centreOf(slot(page, 1)), 300, isMobile);

  await expect(fannedDeck(page)).toBeVisible();
  await expect(slot(page, 1)).not.toHaveAttribute("data-selected");
});

test("two fingers still pinch the table before the shuffle", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "only touch screens pinch with two fingers");
  const client = await page.context().newCDPSession(page);
  // On the cloth under the cards: a press that starts on a position is
  // that position's own gesture, and the classic three's cards are full size.
  const middle = await onTable(page, { x: 0.5, y: 0.9 });
  const fingers = (gap: number) => [
    { x: middle.x - gap, y: middle.y, id: 1 },
    { x: middle.x + gap, y: middle.y, id: 2 },
  ];
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: fingers(30),
  });
  for (let gap = 40; gap <= 120; gap += 10) {
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: fingers(gap),
    });
  }
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });

  await expect(page.locator(".spread-board")).toHaveAttribute(
    "data-zoomed",
    "true",
  );
  await expect(page.getByText("準備好了，按住牌桌洗牌")).toBeVisible();
  await expect(fannedDeck(page)).toHaveCount(0);
});

test("tapping the lifted card again draws it into the next position", async ({
  page,
  isMobile,
}) => {
  await deckPile(page).click();
  await wheelRisen(page);
  const card = fannedDeck(page).locator('[data-fan-slot="39"]');
  await lift(page, card);
  await expect(card).toHaveAccessibleName("往前推出的牌，再點一次抽出");

  await tapAt(page, await upperPartOf(card), isMobile);

  await expect(card).toHaveCount(0);
  await expect(slot(page, 1).locator("[data-draw-card]")).not.toHaveCount(0);
  await expect(slot(page, 2).locator("[data-draw-card]")).toHaveCount(0);
  await expect(page.getByText(/^請選第 2 張（共 3 張）/u)).toBeVisible();
  // No reshuffle until every position has its card: the pack is on the wheel.
  await expect(deckPile(page)).toHaveCount(0);
});

test("tapping another card while one is lifted lifts that one instead", async ({
  page,
  isMobile,
}) => {
  await deckPile(page).click();
  await wheelRisen(page);
  const first = fannedDeck(page).locator('[data-fan-slot="39"]');
  await lift(page, first);
  const box = await fannedDeck(page).boundingBox();
  if (!box) throw new Error("the wheel is not visible");
  const at = { x: box.x + box.width * 0.25, y: box.y + box.height - 20 };
  const under = await page.evaluate(
    ({ x, y }) =>
      document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-fan-slot]")
        ?.dataset.fanSlot,
    at,
  );
  expect(under).not.toBe("39");

  await tapAt(page, at, isMobile);

  await expect(first).toHaveAttribute("aria-pressed", "false");
  await expect(
    fannedDeck(page).locator(`[data-fan-slot="${under}"]`),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(slot(page, 1).locator("[data-draw-card]")).toHaveCount(0);
});

test("dragging up on a lifted card does not draw it", async ({ page }) => {
  await deckPile(page).click();
  await wheelRisen(page);
  const card = fannedDeck(page).locator('[data-fan-slot="39"]');
  await lift(page, card);
  const start = await upperPartOf(card);

  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x, start.y - 110, { steps: 8 });
  await page.mouse.up();

  await expect(card).toHaveAttribute("aria-pressed", "true");
  await expect(slot(page, 1).locator("[data-draw-card]")).toHaveCount(0);
});

test("a tapped card slides forward right where it was tapped", async ({
  page,
  isMobile,
}) => {
  await deckPile(page).click();
  await wheelRisen(page);
  const wheel = page.locator(".card-wheel__wheel");
  const turnBefore = await wheel.evaluate((element) =>
    element.style.getPropertyValue("--wheel-turn"),
  );
  const box = await fannedDeck(page).boundingBox();
  if (!box) throw new Error("the wheel is not visible");

  for (const share of [0.25, 0.75]) {
    const at = { x: box.x + box.width * share, y: box.y + box.height - 20 };
    const under = await page.evaluate(
      ({ x, y }) =>
        document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-fan-slot]")
          ?.dataset.fanSlot,
      at,
    );
    await tapAt(page, at, isMobile);

    const chosen = fannedDeck(page).locator(`[data-fan-slot="${under}"]`);
    await expect(chosen).toHaveAttribute("aria-pressed", "true");
    const lifted = await chosen.boundingBox();
    if (!lifted) throw new Error("the chosen card is not visible");
    // Still under the finger: the wheel did not turn it away.
    expect(at.x).toBeGreaterThanOrEqual(lifted.x);
    expect(at.x).toBeLessThanOrEqual(lifted.x + lifted.width);
  }
  expect(
    await wheel.evaluate((element) =>
      element.style.getPropertyValue("--wheel-turn"),
    ),
  ).toBe(turnBefore);
});

test("Enter on a card off to one side brings it into view", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "the whole deck fits on a wide table");
  await deckPile(page).click();
  await wheelRisen(page);
  const card = fannedDeck(page).locator("[data-fan-slot]").nth(70);
  await card.focus();
  await page.keyboard.press("Enter");
  await expect(card).toHaveAttribute("aria-pressed", "true");

  const board = await page.locator(".spread-board").boundingBox();
  if (!board) throw new Error("the table is not visible");
  await expect
    .poll(async () => {
      const box = await card.boundingBox();
      return box
        ? box.x >= board.x && box.x + box.width <= board.x + board.width
        : false;
    })
    .toBe(true);
});

test("a sideways drag turns the wheel on a narrow table", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "the whole deck fits on a wide table");
  await deckPile(page).click();
  // A drag is aimed at where the wheel ends up, so it has to have risen.
  await wheelRisen(page);
  const wheel = page.locator(".card-wheel__wheel");
  const board = await page.locator(".spread-board").boundingBox();
  if (!board) throw new Error("the table is not visible");
  const start = {
    x: board.x + board.width / 2,
    y: board.y + board.height - 16,
  };

  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + 120, start.y, { steps: 10 });
  await page.mouse.up();

  const turn = await wheel.evaluate((element) =>
    Number.parseFloat(element.style.getPropertyValue("--wheel-turn")),
  );
  expect(turn).toBeGreaterThan(0);
  // A drag that turns the wheel draws nothing.
  await expect(slot(page, 1).locator("[data-draw-card]")).toHaveCount(0);
});
