import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  deckPile,
  askMainQuestion,
  chooseFirstCard,
  fannedDeck,
  pickAll,
  reveal,
  slot,
  zoomTableIn,
  openChapter,
} from "./support/spreadTable";

// Each test deals and burns several cards; software-rendered CI browsers need headroom.
test.describe.configure({ timeout: 90_000 });

/** Allowed gap between a landed card's centre and its position's centre. */
const LANDING_TOLERANCE_PX = 2;

function handle(page: Page, index: number): Locator {
  return slot(page, index).getByRole("button", {
    name: new RegExp(`^牌位 ${index}：`, "u"),
  });
}

async function center(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("element is not visible");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function relativePosition(page: Page, index: number) {
  return slot(page, index).evaluate((element) => ({
    x: Number.parseFloat(element.style.getPropertyValue("--x")),
    y: Number.parseFloat(element.style.getPropertyValue("--y")),
  }));
}

/** Pages whose timers Playwright already controls; install only once each. */
const pagesWithClock = new WeakSet<Page>();

/**
 * How far ahead the paused clock is set. Playwright refuses to pause in the
 * past, and each protocol call takes time on slow machines.
 */
const PAUSE_LEAD_MS = 1_000;

/**
 * Runs `action` while the page's timers are paused, then resumes them even if
 * the action fails. Use it for gestures that must not race a timer: on slow
 * machines a single input step can take longer than the long-press delay.
 */
async function withPageTimersPaused(page: Page, action: () => Promise<void>) {
  if (!pagesWithClock.has(page)) {
    await page.clock.install();
    pagesWithClock.add(page);
  }
  await page.clock.pauseAt(Date.now() + PAUSE_LEAD_MS);
  try {
    await action();
  } finally {
    await page.clock.resume();
  }
}

/**
 * Drags with a mouse on desktop and a real touch sequence on mobile.
 * A drag tests moving, so the long-press timer is held off; rotating by long
 * press has its own test that deliberately holds still.
 */
async function dragBy(
  page: Page,
  target: Locator,
  dx: number,
  dy: number,
  isMobile: boolean,
) {
  await withPageTimersPaused(page, () =>
    dragWithInput(page, target, dx, dy, isMobile),
  );
}

async function dragWithInput(
  page: Page,
  target: Locator,
  dx: number,
  dy: number,
  isMobile: boolean,
) {
  const start = await center(target);
  const steps = 8;
  if (!isMobile) {
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + dx, start.y + dy, { steps });
    await page.mouse.up();
    return;
  }
  const client = await page.context().newCDPSession(page);
  const touch = async (
    type: "touchStart" | "touchMove" | "touchEnd",
    x: number,
    y: number,
  ) =>
    client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x, y }],
    });
  await touch("touchStart", start.x, start.y);
  for (let step = 1; step <= steps; step += 1) {
    await touch(
      "touchMove",
      start.x + (dx * step) / steps,
      start.y + (dy * step) / steps,
    );
  }
  await touch("touchEnd", start.x + dx, start.y + dy);
}

/** Moving and rotating positions needs arrange mode. */
async function arrange(page: Page) {
  await page.getByRole("button", { name: "編輯牌陣" }).click();
}

async function finishArranging(page: Page) {
  await page.getByRole("button", { name: "結束編輯" }).click();
}

/** Layout changes are kept only once saved to the library. */
async function saveAndFinishArranging(page: Page, name: string) {
  await page.getByRole("button", { name: "儲存目前牌陣" }).click();
  await page.getByLabel("牌陣名稱").fill(name);
  await page.getByRole("button", { name: "儲存", exact: true }).click();
  await finishArranging(page);
}

test.beforeEach(async ({ page }) => {
  await openChapter(page);
  await askMainQuestion(page);
  await page.locator(".spread-board").scrollIntoViewIfNeeded();
});

test("cards land exactly on moved, rotated positions of a zoomed table", async ({
  page,
  isMobile,
}) => {
  await arrange(page);
  const before = await relativePosition(page, 3);
  await dragBy(page, slot(page, 3), -30, -40, isMobile);
  // Gesture updates render on the next frame; wait for it.
  await expect
    .poll(async () => {
      const after = await relativePosition(page, 3);
      return after.x < before.x && after.y < before.y;
    })
    .toBe(true);

  await handle(page, 2).click();
  await page.getByLabel("旋轉（度）").fill("45");
  await page.getByRole("button", { name: "完成", exact: true }).click();
  await saveAndFinishArranging(page, "挪過的三張");
  await zoomTableIn(page);

  await deckPile(page).click();
  await pickAll(page, 3);
  for (const index of [3, 1, 2]) {
    await reveal(page, index);
    const card = await center(
      slot(page, index).locator("[data-draw-card='primary'] .drawn-card__body"),
    );
    const target = await center(slot(page, index));
    expect(Math.abs(card.x - target.x)).toBeLessThanOrEqual(
      LANDING_TOLERANCE_PX,
    );
    expect(Math.abs(card.y - target.y)).toBeLessThanOrEqual(
      LANDING_TOLERANCE_PX,
    );
  }
  await expect(page.getByText("牌陣已完成")).toBeVisible();

  // Moving a drawn position keeps its card: no redraw.
  const remaining = await page.getByText(/^剩餘 \d+ 張$/u).textContent();
  const drawnName = await page
    .getByRole("button", { name: /^牌位 1 主牌：/u })
    .getAttribute("aria-label");

  // Editing a dealt layout asks first; cancelling keeps every card.
  await arrange(page);
  const dialog = page.getByRole("alertdialog", {
    name: "清除這次的抽牌結果？",
  });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "取消" }).click();
  await expect(
    page.getByRole("button", { name: drawnName ?? "" }),
  ).toBeVisible();
  await expect(page.getByText(/^剩餘 \d+ 張$/u)).toHaveText(remaining ?? "");

  // Confirming returns the cards and opens editing at once.
  await arrange(page);
  await dialog.getByRole("button", { name: "清除並編輯" }).click();
  await expect(page.locator("[data-draw-card]")).toHaveCount(0);
  await handle(page, 1).focus();
  await page.keyboard.press("Shift+ArrowDown");
  expect(await relativePosition(page, 1)).toMatchObject({ y: 0.55 });
});

test("custom spreads need questions and stop at twelve positions", async ({
  page,
}) => {
  await arrange(page);
  await page.getByRole("button", { name: "空白牌桌" }).click();
  await expect(
    page.getByText("請按「編輯牌陣」新增至少一個牌位"),
  ).toBeVisible();

  const add = page.getByRole("button", { name: "＋ 新增牌位" });
  for (let count = 1; count <= 12; count += 1) await add.click();
  await expect(page.locator("[data-slot]")).toHaveCount(12);
  await add.click();
  await expect(page.locator("[data-slot]")).toHaveCount(12);
  await expect(page.getByText(/牌位最多 12 個/u)).toBeVisible();

  await expect(
    page.getByText("請按「編輯牌陣」為牌位 1 設定問題"),
  ).toBeVisible();
  for (let index = 1; index <= 12; index += 1) {
    await handle(page, index).focus();
    await page.keyboard.press("Enter");
    await page.getByLabel(/這個牌位的問題/u).fill(`第 ${index} 個問題`);
  }
  await saveAndFinishArranging(page, "十二張");
  await expect(deckPile(page)).toBeEnabled();

  await arrange(page);
  await handle(page, 12).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "刪除牌位" }).click();
  await expect(page.getByText("已移除牌位 12。")).toBeVisible();
  await expect(page.locator("[data-slot]")).toHaveCount(11);
});

test("keyboard and numeric keypad move a position", async ({ page }) => {
  await arrange(page);
  const before = await relativePosition(page, 1);
  await handle(page, 1).focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Numpad2");
  await page.keyboard.press("]");
  const after = await relativePosition(page, 1);
  expect(after.x).toBeCloseTo(before.x + 0.01, 5);
  expect(after.y).toBeCloseTo(before.y + 0.01, 5);
  await expect(slot(page, 1)).toHaveAttribute("style", /--rot: 15deg/u);
});

test("a reload starts from the default spread, even in the middle of a round", async ({
  page,
}) => {
  await page.getByRole("textbox", { name: /^主問題/u }).fill("下個月的方向");
  await arrange(page);
  await page.getByRole("button", { name: "五張十字", exact: true }).click();
  await finishArranging(page);
  await deckPile(page).click();
  await pickAll(page, 5);
  await reveal(page, 1);

  await page.reload();
  await expect(page.getByText("請先輸入這次想問的主問題")).toBeVisible();
  await expect(page.getByText(/已載入上次/u)).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: /^主問題/u })).toHaveValue("");
  await expect(page.locator("[data-slot]")).toHaveCount(3);
  await expect(page.locator("[data-draw-card]")).toHaveCount(0);
});

test("a table stored by an earlier version is removed, not restored", async ({
  page,
}) => {
  await page.addInitScript(() =>
    window.localStorage.setItem(
      "tarot-atelier:spread-session",
      '{"schemaVersion":2,"session":{"deckId":"atelier-standard-tarot"}}',
    ),
  );
  await page.reload();
  await expect(page.locator("[data-slot]")).toHaveCount(3);
  await expect
    .poll(() =>
      page.evaluate(() =>
        window.localStorage.getItem("tarot-atelier:spread-session"),
      ),
    )
    .toBeNull();
});

test("the table fits the viewport without horizontal scrolling", async ({
  page,
}) => {
  await arrange(page);
  await page.getByRole("button", { name: "圓環", exact: true }).click();
  await expect(page.locator("[data-slot]")).toHaveCount(8);
  const dimensions = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth);

  const board = await page.locator(".spread-board").boundingBox();
  for (let index = 1; index <= 8; index += 1) {
    const box = await slot(page, index).boundingBox();
    expect(box && board).toBeTruthy();
    if (!box || !board) continue;
    expect(box.x).toBeGreaterThanOrEqual(board.x);
    expect(box.x + box.width).toBeLessThanOrEqual(board.x + board.width);
    expect(box.y).toBeGreaterThanOrEqual(board.y);
    expect(box.y + box.height).toBeLessThanOrEqual(board.y + board.height);
  }
});

test("named templates are saved, deleted and restored across reloads", async ({
  page,
}) => {
  await arrange(page);
  await handle(page, 2).click();
  await slot(page, 2)
    .getByRole("button", { name: "牌位 2 順時針轉 45°" })
    .click();
  await expect(slot(page, 2)).toHaveAttribute("style", /--rot: 45deg/u);
  await page.getByRole("button", { name: "完成", exact: true }).click();

  await page.getByRole("button", { name: "儲存目前牌陣" }).click();
  await page.getByLabel("牌陣名稱").fill("斜放三張");
  await page.getByRole("button", { name: "儲存", exact: true }).click();
  await expect(page.getByText("已把目前牌陣存成「斜放三張」。")).toBeVisible();

  await page.getByRole("button", { name: "刪除牌陣「經典三張」" }).click();
  await page.getByRole("button", { name: "刪除", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "經典三張", exact: true }),
  ).toHaveCount(0);
  await page.waitForTimeout(400);

  // The deleted spread's chapter is gone: the book opens at the contents.
  await page.reload();
  await expect(
    page.getByRole("button", { name: /^The Three Cards，/u }),
  ).toHaveCount(0);
  const saved = page.getByRole("button", { name: /^斜放三張，/u });
  await saved.click();
  await saved.click();
  await arrange(page);
  await expect(
    page.getByRole("button", { name: "經典三張", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "空白牌桌" }).click();
  await expect(page.locator("[data-slot]")).toHaveCount(0);
  await page.getByRole("button", { name: "斜放三張", exact: true }).click();
  await expect(page.locator("[data-slot]")).toHaveCount(3);
  await expect(slot(page, 2)).toHaveAttribute("style", /--rot: 45deg/u);

  await page.getByRole("button", { name: "還原預設範例" }).click();
  await expect(
    page.getByRole("button", { name: "經典三張", exact: true }),
  ).toBeVisible();
});

async function rotationOf(page: Page, index: number) {
  return slot(page, index).evaluate((element) =>
    Number.parseFloat(element.style.getPropertyValue("--rot")),
  );
}

/** Sweeps a pointer a quarter turn clockwise around `center`. */
async function sweep(
  page: Page,
  center: { x: number; y: number },
  start: { x: number; y: number },
  options: { isMobile: boolean; holdMs: number },
) {
  const radius = Math.hypot(start.x - center.x, start.y - center.y);
  const startAngle = Math.atan2(start.y - center.y, start.x - center.x);
  const steps = 12;
  const at = (step: number) => {
    const angle = startAngle + (Math.PI / 2) * (step / steps);
    return {
      x: center.x + Math.cos(angle) * radius,
      y: center.y + Math.sin(angle) * radius,
    };
  };

  if (!options.isMobile) {
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.waitForTimeout(options.holdMs);
    for (let step = 1; step <= steps; step += 1) {
      const point = at(step);
      await page.mouse.move(point.x, point.y);
    }
    await page.mouse.up();
    return;
  }
  const client = await page.context().newCDPSession(page);
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [start],
  });
  await page.waitForTimeout(options.holdMs);
  for (let step = 1; step <= steps; step += 1) {
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [at(step)],
    });
  }
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
}

test("press and hold, then drag, rotates a position around its centre", async ({
  page,
  isMobile,
}) => {
  await arrange(page);
  await zoomTableIn(page, 2);
  const target = slot(page, 2);
  const before = await relativePosition(page, 2);
  // Zoomed in, the position can sit below the fold; the sweep is made in
  // screen coordinates, so bring it on screen before measuring.
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  if (!box) throw new Error("slot 2 is not visible");
  const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };

  // Hold on the card, then sweep a quarter turn: it rotates, it does not move.
  await sweep(
    page,
    center,
    { x: center.x + box.width * 0.35, y: center.y },
    { isMobile, holdMs: 700 },
  );
  // Gesture updates render on the next frame; wait for it.
  await expect.poll(() => rotationOf(page, 2)).toBe(90);
  expect(await relativePosition(page, 2)).toEqual(before);
  await expect(target).not.toHaveAttribute("data-rotating", "true");

  // The turning-arrow handle rotates straight away, without holding.
  await handle(page, 2).click();
  const knob = target.getByRole("button", { name: "牌位 2 順時針轉 45°" });
  // A turned position reaches further; bring its knob on screen and measure
  // again, since the sweep is made in screen coordinates.
  await knob.scrollIntoViewIfNeeded();
  const knobBox = await knob.boundingBox();
  const turnedBox = await target.boundingBox();
  if (!knobBox || !turnedBox) throw new Error("rotate handle is not visible");
  await sweep(
    page,
    {
      x: turnedBox.x + turnedBox.width / 2,
      y: turnedBox.y + turnedBox.height / 2,
    },
    { x: knobBox.x + knobBox.width / 2, y: knobBox.y + knobBox.height / 2 },
    { isMobile, holdMs: 0 },
  );
  await expect.poll(() => rotationOf(page, 2)).toBe(180);
  expect(await relativePosition(page, 2)).toEqual(before);
});

test("during play, dragging or holding a position never moves or rotates it", async ({
  page,
  isMobile,
}) => {
  // Position 1: the middle one lies under the deck until the cards are dealt.
  const target = slot(page, 1);
  const before = await relativePosition(page, 1);
  await dragBy(page, target, -40, -30, isMobile);
  const box = await target.boundingBox();
  if (!box) throw new Error("slot 1 is not visible");
  const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await sweep(
    page,
    middle,
    { x: middle.x + box.width * 0.35, y: middle.y },
    { isMobile, holdMs: 700 },
  );

  expect(await relativePosition(page, 1)).toEqual(before);
  expect(await rotationOf(page, 1)).toBe(0);
  await expect(page.getByRole("button", { name: /順時針轉 45°/u })).toHaveCount(
    0,
  );
  // Before the shuffle, pressing a position shuffles the deck instead.
  await expect(fannedDeck(page)).toBeVisible();
  // Starting over clears the question as well.
  await page.getByRole("button", { name: "清除本次牌陣" }).click();
  await askMainQuestion(page);

  await arrange(page);
  await expect(page.locator(".spread-board")).toHaveAttribute(
    "data-arranging",
    "true",
  );
  // Arranging takes the deck off the table.
  await expect(deckPile(page)).toHaveCount(0);
  await finishArranging(page);
  await expect(deckPile(page)).toBeEnabled();
});

test("position numbers stay out of the way of dealt cards during play", async ({
  page,
}) => {
  // In play the numbers live only in the faintly printed frames, which the
  // dealt cards cover.
  expect(
    Number(
      await slot(page, 1)
        .locator(".spread-slot__frame")
        .evaluate((node) => getComputedStyle(node).opacity),
    ),
  ).toBeLessThan(1);

  await deckPile(page).click();
  await pickAll(page, 3);
  for (const index of [1, 2, 3]) await expect(handle(page, index)).toBeHidden();

  await page.getByRole("button", { name: "編輯牌陣" }).click();
  await page.getByRole("button", { name: "清除並編輯" }).click();
  for (const index of [1, 2, 3])
    await expect(handle(page, index)).toBeVisible();
});

test("a revealed card opens large and fits the screen", async ({ page }) => {
  await deckPile(page).click();
  await pickAll(page, 3);
  await reveal(page, 1);

  // A jumper may cover the middle of the main card, so open it by keyboard.
  await page
    .getByRole("button", { name: /^牌位 1 主牌：.+點擊放大$/u })
    .focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("牌位 1 · 主牌")).toBeVisible();

  const viewport = page.viewportSize();
  const card = await dialog.locator(".card-viewer__card").boundingBox();
  if (!viewport || !card) throw new Error("the enlarged card is not visible");
  expect(card.x).toBeGreaterThanOrEqual(0);
  expect(card.x + card.width).toBeLessThanOrEqual(viewport.width);
  expect(card.width).toBeGreaterThan(150);

  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("the table looks the same while shuffling and dealing, except for the cards", async ({
  page,
}) => {
  const board = page.locator(".spread-board");
  const ornament = board.locator(".table-ornament");
  // Read once, without retrying, so an effect that stops later still fails.
  const animationOf = (target: Locator) =>
    target.evaluate((element) => getComputedStyle(element).animationName);
  const expectStill = async () => {
    expect(await animationOf(ornament)).toBe("none");
  };
  const sizeOf = async () => {
    const box = await board.boundingBox();
    if (!box) throw new Error("the board is not visible");
    return { width: Math.round(box.width), height: Math.round(box.height) };
  };
  const before = await sizeOf();

  await deckPile(page).click();
  await expectStill();
  await expect(fannedDeck(page)).toBeVisible();
  expect(await sizeOf()).toEqual(before);

  await chooseFirstCard(page);
  await chooseFirstCard(page);
  await chooseFirstCard(page);
  await expectStill();
  // While the last card is still flying, its position keeps its frame.
  await expect(slot(page, 3).locator(".spread-slot__frame")).toHaveCount(1);

  await expect(page.getByText("點擊卡牌，以火焰逐一揭示牌面")).toBeVisible({
    timeout: 15_000,
  });
  expect(await sizeOf()).toEqual(before);
  // Once landed, the cards cover their frames and the positions leave the
  // tab order.
  await expect(board.locator(".spread-slot__frame")).toHaveCount(3);
  for (const index of [1, 2, 3]) await expect(handle(page, index)).toBeHidden();
});

test("chosen cards fly in, land visible and each position leaves the tab order as its card lands", async ({
  page,
}) => {
  await expect(page.locator(".draw-experience")).toHaveAttribute(
    "data-motion",
    "animated",
  );
  await expect(page.getByText("準備好了，按住牌桌洗牌")).toBeVisible();

  await deckPile(page).click();
  await expect(fannedDeck(page)).toBeVisible();
  for (let picked = 0; picked < 3; picked += 1) await chooseFirstCard(page);
  // While the last card is still on its way, its position can still be
  // reached from the keyboard.
  const last = await slot(page, 3).evaluate((element) => ({
    waiting: !element.hasAttribute("data-settled"),
    reachable:
      getComputedStyle(element.querySelector(".spread-slot__handle")!)
        .display !== "none",
  }));
  if (last.waiting) expect(last.reachable).toBe(true);

  await expect(page.getByText("點擊卡牌，以火焰逐一揭示牌面")).toBeVisible({
    timeout: 15_000,
  });
  for (const index of [1, 2, 3]) {
    const card = slot(page, index).locator("[data-draw-card='primary']");
    await expect(card).toHaveCSS("opacity", "1");
    await expect(card).not.toHaveAttribute("data-flight", /.+/u);
    await expect(handle(page, index)).toBeHidden();
  }
});

test("each chapter lays out its own spread, and there are no zoom buttons", async ({
  page,
}) => {
  await openChapter(page, "circle");
  await expect(page.locator("[data-slot]")).toHaveCount(8);
  await openChapter(page, "five-card");
  await expect(page.locator("[data-slot]")).toHaveCount(5);
  await expect(page.getByRole("button", { name: "放大牌桌" })).toHaveCount(0);
  await expect(page.getByRole("group", { name: "牌桌縮放" })).toHaveCount(0);
});

test("arranging shows each position's number as a watermark in its middle, and nothing else on it", async ({
  page,
}) => {
  await arrange(page);
  for (const index of [1, 2, 3]) {
    const position = slot(page, index);
    await expect(position.locator(".spread-slot__number")).toHaveText(
      String(index),
    );
    // No badge, star or question mark: the handle is an empty, invisible
    // control that names the position for screen readers.
    await expect(handle(page, index)).toHaveText("");
    await expect(handle(page, index)).toHaveAccessibleName(
      new RegExp(`^牌位 ${index}：`, "u"),
    );
    await expect(position.locator(".spread-slot__frame")).toHaveText(
      String(index),
    );
  }
  const centre = async (selector: string) => {
    const box = await slot(page, 1).locator(selector).boundingBox();
    if (!box) throw new Error(`${selector} is not visible`);
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  // Centred, give or take the glyph's own side bearings, which weigh more
  // on the small cards used while arranging. Measured once the cards have
  // settled at that size.
  await expect
    .poll(async () => {
      const number = await centre(".spread-slot__number");
      const frame = await centre(".spread-slot__frame");
      const width = (await slot(page, 1).boundingBox())?.width ?? 0;
      return (
        Math.max(Math.abs(number.x - frame.x), Math.abs(number.y - frame.y)) /
        width
      );
    })
    .toBeLessThan(0.15);
});

test("while arranging, a mouse gets zoom buttons in the table's top-right corner", async ({
  page,
  isMobile,
}) => {
  const zoom = page.getByRole("group", { name: "牌桌縮放" });
  await expect(zoom).toHaveCount(0);
  await arrange(page);
  if (isMobile) {
    // Touch screens pinch instead.
    await expect(zoom).toBeHidden();
    return;
  }
  const board = page.locator(".spread-board");
  const zoomIn = zoom.getByRole("button", { name: "放大牌桌" });
  const zoomOut = zoom.getByRole("button", { name: "縮小牌桌" });
  await expect(zoomOut).toBeDisabled();
  const boardBox = await board.boundingBox();
  const zoomBox = await zoom.boundingBox();
  if (!boardBox || !zoomBox) throw new Error("the table is not visible");
  expect(zoomBox.x + zoomBox.width).toBeGreaterThan(
    boardBox.x + boardBox.width * 0.9,
  );
  expect(zoomBox.y).toBeLessThan(boardBox.y + boardBox.height * 0.2);

  await zoomIn.click();
  await expect(board).toHaveAttribute("data-zoomed", "true");
  await expect(zoomOut).toBeEnabled();
  await zoomOut.click();
  await expect(board).not.toHaveAttribute("data-zoomed");
  await expect(zoomOut).toBeDisabled();
});

test("the single-card spread lays one position that answers the main question", async ({
  page,
}) => {
  await openChapter(page, "single-card");
  await askMainQuestion(page);
  await expect(page.locator("[data-slot]")).toHaveCount(1);
  await expect(page.getByText("這個問題的答案是什麼？")).toBeVisible();

  await deckPile(page).click();
  await expect(page.getByText(/^請選第 1 張（共 1 張）/u)).toBeVisible();
  await chooseFirstCard(page);
  await expect(page.getByText("點擊卡牌，以火焰逐一揭示牌面")).toBeVisible({
    timeout: 15_000,
  });
  await expect(slot(page, 1).locator("[data-draw-card]")).not.toHaveCount(0);
});

test("a library saved before the single-card spread gets it after a reload", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const template = (id: string, name: string, x: number) => ({
      id,
      name,
      builtIn: false,
      positions: [{ question: "我的問題", x, y: 0.5, rotation: 0 }],
    });
    window.localStorage.setItem(
      "tarot-atelier:spread-templates",
      JSON.stringify({
        schemaVersion: 1,
        templates: [template("mine", "我的牌陣", 0.3)],
      }),
    );
  });
  // That library has no three-card spread: its chapter link opens the contents.
  await page.reload();
  await expect(page).toHaveURL(/#contents$/u);
  const entries = page.getByRole("button", { name: /，第 \d+ 頁$/u });
  await expect(entries).toHaveText([
    /The Single Card/u,
    /我的牌陣/u,
    /The Codex/u,
    /The Records/u,
  ]);
});

test("a library saved before short names gives the built-ins theirs after a reload", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.localStorage.setItem(
      "tarot-atelier:spread-templates",
      JSON.stringify({
        schemaVersion: 2,
        templates: [
          {
            id: "three-card",
            name: "經典三張",
            builtIn: true,
            positions: [
              {
                question: "這件事的過去與起因是什麼？",
                x: 0.16,
                y: 0.5,
                rotation: 0,
              },
              { question: "我自己改過的問題", x: 0.5, y: 0.5, rotation: 0 },
              {
                question: "接下來可能的走向是什麼？",
                x: 0.84,
                y: 0.5,
                rotation: 0,
              },
            ],
          },
        ],
      }),
    );
  });
  await page.reload();
  await expect(page.locator(".spread-slot__name")).toHaveText(["過去", "未來"]);
  await expect(slot(page, 2).locator(".spread-slot__name")).toHaveCount(0);
});

/** The table's transform, and whether it is the identity. */
function tableTransform(page: Page) {
  return page
    .locator(".spread-board__table")
    .evaluate((node) => getComputedStyle(node).transform);
}

const FULL_SIZE = /^(none|matrix\(1, 0, 0, 1, 0, 0\))$/u;

test("in play the table is full size and prints its frames faintly; arranging inks them in", async ({
  page,
}) => {
  const frame = page.locator(".spread-slot__frame").first();
  await expect.poll(() => tableTransform(page)).toMatch(FULL_SIZE);
  expect(
    Number(await frame.evaluate((node) => getComputedStyle(node).opacity)),
  ).toBeLessThan(1);
  await page.getByRole("button", { name: "編輯牌陣" }).click();
  await expect.poll(() => tableTransform(page)).toMatch(FULL_SIZE);
  expect(await frame.evaluate((node) => getComputedStyle(node).opacity)).toBe(
    "1",
  );
});

test("while the wheel is out the classic three keeps full size, lifted clear of it", async ({
  page,
}) => {
  await deckPile(page).click();
  await expect(fannedDeck(page)).toBeVisible();
  await expect
    .poll(async () => {
      const values = (await tableTransform(page))
        .replace(/[^0-9.,-]/gu, "")
        .split(",")
        .map(Number);
      return { zoom: values[0], lifted: (values[5] ?? 0) < 0 };
    })
    .toEqual({ zoom: 1, lifted: true });

  const wheelTop = await fannedDeck(page)
    .locator("[data-fan-slot]")
    .evaluateAll((cards) =>
      Math.min(...cards.map((card) => card.getBoundingClientRect().top)),
    );
  const lowestFrame = await page
    .locator(".spread-slot__frame")
    .evaluateAll((frames) =>
      Math.max(...frames.map((frame) => frame.getBoundingClientRect().bottom)),
    );
  expect(lowestFrame).toBeLessThanOrEqual(wheelTop);
});
