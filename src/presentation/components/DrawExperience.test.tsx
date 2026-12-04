import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import {
  ARRANGING_SLOT_WIDTH_CQW,
  LARGEST_SLOT_WIDTH_CQW,
  STANDARD_SLOT_WIDTH_CQW,
} from "@/presentation/components/spread/boardGeometry";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryTextStorage as MemoryStorage } from "@/application/testing/memoryTextStorage";
import { createTestServices } from "@/composition/testing/createTestServices";
import { DrawExperience } from "@/presentation/components/DrawExperience";
import { fakeShareServices } from "@/presentation/components/share/testing/fakeShareServices";
import { AtelierServicesProvider } from "@/presentation/services/atelierServices";
import {
  templateStart,
  type TableStart,
} from "@/presentation/components/spread/spreadState";
import { createSpreadFromLayout } from "@/domain/spread/templates";
import {
  choose,
  deckPile,
  fannedDeck,
  openReading,
  queryDeckPile,
  ready,
  reveal,
  shuffleAndPick,
} from "@/presentation/components/testing/playTable";
import { useState, type ComponentProps } from "react";

function idFactory() {
  let next = 0;
  return () => `test-${(next += 1)}`;
}

beforeEach(() => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches: true,
      media: "(prefers-reduced-motion: reduce)",
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
});

/**
 * The table as a chapter sets it: on one page, or on facing pages whose
 * reading lies a page turn away (the chapter turns at once here).
 */
function TableOnPages({
  facingPages,
  ...props
}: ComponentProps<typeof DrawExperience> & { readonly facingPages: boolean }) {
  const [page, setPage] = useState<number>();
  if (!facingPages) return <DrawExperience {...props} />;
  return (
    <DrawExperience
      {...props}
      layout="facing-pages"
      readingPages={{
        page,
        show: (next) => setPage(next),
        heading: <h2>Card Reading</h2>,
        printedHeading: <h2>Card Reading</h2>,
      }}
    />
  );
}

function renderTable(
  options: {
    readonly random?: () => number;
    readonly retiredTableStorage?: MemoryStorage;
    readonly templateStorage?: MemoryStorage;
    readonly historyStorage?: MemoryStorage;
    readonly share?: ReturnType<typeof fakeShareServices>;
    readonly start?: TableStart;
    readonly onUnfinishedChange?: (unfinished: boolean) => void;
    readonly facingPages?: boolean;
  } = {},
) {
  const retiredTableStorage =
    options.retiredTableStorage ?? new MemoryStorage();
  const templateStorage = options.templateStorage ?? new MemoryStorage();
  const historyStorage = options.historyStorage ?? new MemoryStorage();
  const share = options.share ?? fakeShareServices();
  const services = createTestServices({
    retiredTableStorage,
    templateStorage,
    historyStorage,
    share: share.services,
  });
  const view = render(
    <AtelierServicesProvider services={services}>
      <TableOnPages
        facingPages={options.facingPages ?? false}
        randomSource={options.random ?? (() => 0.9)}
        createId={idFactory()}
        now={() => new Date(2026, 10, 20, 2, 10)}
        {...(options.start ? { start: options.start } : {})}
        {...(options.onUnfinishedChange
          ? { onUnfinishedChange: options.onUnfinishedChange }
          : {})}
      />
    </AtelierServicesProvider>,
  );
  return {
    ...view,
    retiredTableStorage,
    templateStorage,
    historyStorage,
    share,
  };
}

/** The history as the table stored it. */
function storedRecords(storage: MemoryStorage): readonly {
  readonly mainQuestion: string;
  readonly reading?: unknown;
}[] {
  return JSON.parse(storage.value ?? '{"records":[]}').records;
}

function slot(index: number): HTMLElement {
  const element = document.querySelector<HTMLElement>(
    `[data-index='${index}']`,
  );
  if (!element) throw new Error(`slot ${index} not found`);
  return element;
}

/** The position's handle on the table (the reading list has a twin button). */
function handle(index: number): HTMLElement {
  return within(slot(index)).getByRole("button", {
    name: new RegExp(`^牌位 ${index}：`, "u"),
  });
}

/** Moving and rotating positions happens in arrange mode only. */
function arrange() {
  fireEvent.click(screen.getByRole("button", { name: "編輯牌陣" }));
}

/** Editing the layout (templates, adding, the inspector) needs arrange mode. */
function arrangeIfNeeded() {
  const toggle = screen.queryByRole("button", { name: "編輯牌陣" });
  if (toggle) fireEvent.click(toggle);
}

function finishArranging() {
  fireEvent.click(screen.getByRole("button", { name: "結束編輯" }));
}

/** Layout changes are kept only once saved to the library. */
function saveAndFinishArranging(name: string) {
  fireEvent.click(screen.getByRole("button", { name: "儲存目前牌陣" }));
  fireEvent.change(screen.getByLabelText("牌陣名稱"), {
    target: { value: name },
  });
  fireEvent.click(screen.getByRole("button", { name: "儲存" }));
  finishArranging();
}

function chooseBlank() {
  arrangeIfNeeded();
  fireEvent.click(screen.getByRole("button", { name: "空白牌桌" }));
}

function addPosition() {
  arrangeIfNeeded();
  fireEvent.click(screen.getByRole("button", { name: "＋ 新增牌位" }));
}

describe("DrawExperience spread table", () => {
  it("starts with three numbered positions that each carry a question", async () => {
    renderTable();
    await ready();

    expect(document.querySelectorAll("[data-slot]")).toHaveLength(3);
    const list = screen.getByRole("list", { name: "牌位與問題" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    expect(screen.queryByText("3 / 12 牌位")).not.toBeInTheDocument();
    arrange();
    expect(screen.getByText("3 / 12 牌位")).toBeInTheDocument();
  });

  it("fans the shuffled pile and places each chosen card in number order", async () => {
    renderTable();
    await ready();

    fireEvent.click(deckPile());
    const fan = await fannedDeck();
    expect(fan.querySelectorAll("[data-fan-slot]")).toHaveLength(78);
    expect(
      screen.getByText("請選第 1 張（共 3 張）：點一下讓牌往前，再點一次抽出"),
    ).toBeInTheDocument();

    choose(40);
    expect(slot(1).querySelectorAll("[data-draw-card]")).toHaveLength(1);
    expect(slot(2).querySelectorAll("[data-draw-card]")).toHaveLength(0);
    expect(fan.querySelector('[data-fan-slot="40"]')).toBeNull();
    expect(screen.getByText(/^請選第 2 張（共 3 張）/u)).toBeInTheDocument();
    // The pack stays laid out on the wheel until every position has its card.
    expect(queryDeckPile()).not.toBeInTheDocument();

    choose(3);
    choose(77);
    await screen.findByText("點擊卡牌，以火焰逐一揭示牌面");
    for (const index of [1, 2, 3]) {
      expect(slot(index).querySelectorAll("[data-draw-card]")).toHaveLength(1);
    }
    expect(screen.queryByRole("group", { name: /^扇形牌堆/u })).toBeNull();
    expect(screen.getByText("剩餘 75 張")).toBeInTheDocument();
  });

  it("lifts a fanned card first and draws only on the second Enter", async () => {
    renderTable();
    await ready();
    fireEvent.click(deckPile());
    await fannedDeck();
    const card = document.querySelector<HTMLElement>('[data-fan-slot="10"]');
    if (!card) throw new Error("no fanned card in slot 10");

    fireEvent.keyDown(card, { key: "Enter" });
    expect(card).toHaveAttribute("aria-pressed", "true");
    expect(slot(1).querySelectorAll("[data-draw-card]")).toHaveLength(0);

    fireEvent.keyDown(card, { key: "ArrowRight" });
    const next = document.querySelector('[data-fan-slot="11"]');
    expect(next).toHaveAttribute("aria-pressed", "true");
    expect(card).toHaveAttribute("aria-pressed", "false");
  });

  it("keeps every face hidden until the person reveals it, in any order", async () => {
    renderTable();
    await ready();
    await shuffleAndPick();

    const cards = [1, 2, 3].map((index) =>
      slot(index).querySelector("[data-draw-card='primary']"),
    );
    for (const card of cards) {
      expect(card).toHaveAttribute("data-reveal-state", "sealed");
    }
    expect(deckPile()).toBeDisabled();

    reveal(3);
    reveal(1);
    expect(cards[2]).toHaveAttribute("data-reveal-state", "revealed");
    expect(cards[1]).toHaveAttribute("data-reveal-state", "sealed");
    expect(
      screen.getByText("點擊卡牌，以火焰逐一揭示牌面"),
    ).toBeInTheDocument();

    reveal(2);
    await screen.findByText("牌陣已完成");
    expect(
      screen.getByRole("button", {
        name: /^牌位 1 主牌：.+，(正位|逆位)，點擊放大$/u,
      }),
    ).toBeInTheDocument();
  });

  it("puts a jumper on the same numbered position as its primary card", async () => {
    let calls = 0;
    const random = () => {
      calls += 1;
      return calls === 78 ? 0.029 : 0.9;
    };
    renderTable({ random });
    await ready();
    await shuffleAndPick();

    const first = slot(1);
    expect(first.querySelectorAll("[data-draw-card]")).toHaveLength(2);
    expect(within(first).getByText("跳牌")).toBeInTheDocument();
    expect(document.querySelectorAll("[data-slot]")).toHaveLength(3);
    expect(screen.getByText("剩餘 74 張")).toBeInTheDocument();

    reveal(1);
    reveal(2);
    reveal(3);
    expect(screen.queryByText("牌陣已完成")).not.toBeInTheDocument();
    reveal(1, "跳牌");
    await screen.findByText("牌陣已完成");
  });

  it("offers the reading only once every card is revealed", async () => {
    renderTable();
    await ready();
    // An empty table has nothing unrevealed, but nothing to read either.
    expect(screen.queryByRole("button", { name: "看解讀" })).toBeNull();
    await shuffleAndPick();
    reveal(1);
    expect(screen.queryByRole("button", { name: "看解讀" })).toBeNull();
    [2, 3].forEach((index) => reveal(index));
    await screen.findByText("牌陣已完成");
    expect(screen.queryByRole("region", { name: "解讀" })).toBeNull();

    openReading();
    expect(screen.getByRole("region", { name: "解讀" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "看解讀" })).toBeNull();
  });

  it("takes the focus to the reading it opens at the foot of the page", async () => {
    renderTable();
    await ready();
    await shuffleAndPick();
    [1, 2, 3].forEach((index) => reveal(index));
    await screen.findByText("牌陣已完成");

    openReading();
    expect(screen.getByRole("region", { name: "解讀" })).toHaveFocus();
  });

  it("reads the cards as soon as Card Reading is pressed, offline as a labelled sample", async () => {
    renderTable();
    await ready();
    await shuffleAndPick();
    [1, 2, 3].forEach((index) => reveal(index));
    await screen.findByText("牌陣已完成");

    openReading();
    expect(await screen.findByText("全局關聯")).toBeInTheDocument();
    expect(screen.getByText("範例解牌，不是 AI")).toBeInTheDocument();
    expect(document.querySelectorAll(".printed-reading__section")).toHaveLength(
      3 + 3,
    );
  });

  it("records a finished round once, and adds its reading when generated", async () => {
    const { historyStorage } = renderTable();
    await ready("這份新工作適合我嗎？");
    await shuffleAndPick();
    reveal(1);
    reveal(2);
    expect(historyStorage.value).toBeNull();
    reveal(3);
    await screen.findByText("牌陣已完成");

    const [recorded] = storedRecords(historyStorage);
    expect(storedRecords(historyStorage)).toHaveLength(1);
    expect(recorded?.mainQuestion).toBe("這份新工作適合我嗎？");
    expect(recorded?.reading).toBeUndefined();

    openReading();
    await screen.findByText("全局關聯");
    // The reading is stored once it has been read; the round stays one.
    await waitFor(() =>
      expect(storedRecords(historyStorage)[0]?.reading).toBeDefined(),
    );
    expect(storedRecords(historyStorage)).toHaveLength(1);
  });

  it("shares the finished table with its current reading", async () => {
    const { share } = renderTable();
    await ready("這份新工作適合我嗎？");
    await shuffleAndPick();
    [1, 2, 3].forEach((index) => reveal(index));
    await screen.findByText("牌陣已完成");
    openReading();
    await screen.findByText("全局關聯");

    fireEvent.click(screen.getByRole("button", { name: "分享" }));
    const dialog = screen.getByRole("dialog", { name: "分享這次的牌" });
    await within(dialog).findByAltText("要分享的圖卡預覽");
    const card = share.rendered.at(-1);
    expect(card?.mainQuestion).toBe("這份新工作適合我嗎？");
    expect(card?.positions).toHaveLength(3);
    expect(card?.summary).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "關閉" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("clears the reading when the table starts over, so it never sits under new cards", async () => {
    renderTable();
    await ready();
    await shuffleAndPick();
    [1, 2, 3].forEach((index) => reveal(index));
    await screen.findByText("牌陣已完成");
    openReading();
    await screen.findByText("全局關聯");

    fireEvent.click(screen.getByRole("button", { name: "清除本次牌陣" }));
    expect(screen.queryByText("全局關聯")).toBeNull();
    expect(screen.queryByText(/牌陣已改變/u)).toBeNull();

    await ready();
    await shuffleAndPick();
    [1, 2, 3].forEach((index) => reveal(index));
    await screen.findByText("牌陣已完成");
    // The new round's reading waits to be asked for again.
    expect(screen.queryByText("全局關聯")).toBeNull();
    openReading();
    expect(await screen.findByText("全局關聯")).toBeInTheDocument();
  });

  it("offers sharing beside Card Reading once every card is revealed", async () => {
    const { share } = renderTable();
    await ready("這份新工作適合我嗎？");
    await shuffleAndPick();
    [1, 2, 3].forEach((index) => reveal(index));
    await screen.findByText("牌陣已完成");

    fireEvent.click(screen.getByRole("button", { name: "分享" }));
    const dialog = screen.getByRole("dialog", { name: "分享這次的牌" });
    await within(dialog).findByAltText("要分享的圖卡預覽");
    expect(share.rendered.at(-1)?.positions).toHaveLength(3);
  });

  it("never shows players the jumper probability", async () => {
    const { container } = renderTable();
    await ready();
    expect(container.textContent).not.toMatch(/\d+(\.\d+)?\s*%/u);
    await shuffleAndPick();
    expect(container.textContent).not.toMatch(/\d+(\.\d+)?\s*%/u);
  });

  it("requires a question on every position before shuffling", async () => {
    renderTable();
    await ready();
    chooseBlank();

    expect(
      await screen.findByText("請按「編輯牌陣」新增至少一個牌位"),
    ).toBeInTheDocument();

    addPosition();
    expect(
      await screen.findByText("請按「編輯牌陣」為牌位 1 設定問題"),
    ).toBeInTheDocument();

    const question = screen.getByLabelText(/這個牌位的問題/u);
    fireEvent.change(question, { target: { value: "   " } });
    saveAndFinishArranging("一張牌");
    // A blank question still blocks play after arranging.
    expect(deckPile()).toBeDisabled();

    arrange();
    fireEvent.click(handle(1));
    fireEvent.change(screen.getByLabelText(/這個牌位的問題/u), {
      target: { value: "我該把力氣放在哪裡？" },
    });
    saveAndFinishArranging("一張牌");
    await screen.findByText("準備好了，按住牌桌洗牌");
    expect(deckPile()).toBeEnabled();
  });

  it("shows each position's short name, and lets it be renamed", async () => {
    renderTable();
    await ready();
    const names = () =>
      Array.from(document.querySelectorAll(".spread-slot__name")).map(
        (name) => name.textContent,
      );
    expect(names()).toEqual(["過去", "現在", "未來"]);
    expect(handle(1)).toHaveAccessibleName(/^牌位 1：過去，/u);

    arrange();
    fireEvent.click(handle(2));
    fireEvent.change(screen.getByLabelText(/短名/u), {
      target: { value: "此時此刻" },
    });
    expect(names()).toEqual(["過去", "此時此刻", "未來"]);
    fireEvent.change(screen.getByLabelText(/短名/u), {
      target: { value: "" },
    });
    expect(names()).toEqual(["過去", "未來"]);
  });

  it("allows at most 12 positions and explains the limit", async () => {
    renderTable();
    await ready();
    chooseBlank();
    for (let count = 0; count < 12; count += 1) addPosition();

    expect(document.querySelectorAll("[data-slot]")).toHaveLength(12);
    expect(screen.getByText("12 / 12 牌位")).toBeInTheDocument();
    addPosition();

    expect(document.querySelectorAll("[data-slot]")).toHaveLength(12);
    expect(
      await screen.findByText(/牌位最多 12 個，請先移除一個再新增/u),
    ).toBeInTheDocument();
  });

  it("renumbers in order after a removal and announces it", async () => {
    renderTable();
    await ready();
    arrange();
    fireEvent.click(screen.getByRole("button", { name: "十字路口" }));
    fireEvent.click(handle(2));
    fireEvent.click(screen.getByRole("button", { name: "刪除牌位" }));

    expect(
      await screen.findByText("已移除牌位 2，原牌位 3–5 依序改為 2–4。"),
    ).toBeInTheDocument();
    const numbers = [...document.querySelectorAll("[data-slot]")].map(
      (element) => element.getAttribute("data-index"),
    );
    expect(numbers).toEqual(["1", "2", "3", "4"]);
  });

  it("moves with arrow keys or the numeric keypad and rotates with brackets", async () => {
    renderTable();
    await ready();
    arrange();
    const second = handle(2);

    fireEvent.keyDown(second, { key: "ArrowRight", code: "ArrowRight" });
    expect(slot(2).style.getPropertyValue("--x")).toBe("0.51");
    fireEvent.keyDown(second, { key: "8", code: "Numpad8", shiftKey: true });
    expect(slot(2).style.getPropertyValue("--y")).toBe("0.45");
    fireEvent.keyDown(second, { key: "]", code: "BracketRight" });
    expect(slot(2).style.getPropertyValue("--rot")).toBe("15deg");
    fireEvent.keyDown(second, { key: "[", code: "BracketLeft" });
    fireEvent.keyDown(second, { key: "[", code: "BracketLeft" });
    expect(slot(2).style.getPropertyValue("--rot")).toBe("345deg");
  });

  it("keeps cards at the smallest size while arranging, whatever moves", async () => {
    renderTable();
    await ready();
    const cardWidth = () =>
      document
        .querySelector<HTMLElement>(".spread-board__canvas")
        ?.style.getPropertyValue("--slot-w");
    const inPlay = cardWidth();
    expect(inPlay).toBe(`${LARGEST_SLOT_WIDTH_CQW}cqw`);

    arrange();
    expect(cardWidth()).toBe(`${ARRANGING_SLOT_WIDTH_CQW}cqw`);
    finishArranging();
    expect(cardWidth()).toBe(inPlay);

    arrange();
    // Moving a position away from the others would fit larger cards and
    // moving it next to one smaller; while arranging the size holds still.
    const first = handle(1);
    first.focus();
    for (const key of ["ArrowDown", "ArrowRight", "ArrowRight"]) {
      for (let step = 0; step < 4; step += 1) {
        fireEvent.keyDown(first, { key, shiftKey: true });
        expect(cardWidth()).toBe(`${ARRANGING_SLOT_WIDTH_CQW}cqw`);
      }
    }
  });

  it("offers zoom buttons only while arranging, and stops at the table's limits", async () => {
    renderTable();
    await ready();
    expect(
      screen.queryByRole("group", { name: "牌桌縮放" }),
    ).not.toBeInTheDocument();
    arrange();
    const zoom = screen.getByRole("group", { name: "牌桌縮放" });
    const zoomIn = within(zoom).getByRole("button", { name: "放大牌桌" });
    const zoomOut = within(zoom).getByRole("button", { name: "縮小牌桌" });
    expect(zoomOut).toBeDisabled();

    // Five steps of 1.25 pass the 2.5× limit.
    for (let step = 0; step < 5; step += 1) fireEvent.click(zoomIn);
    expect(zoomIn).toBeDisabled();
    expect(zoomOut).toBeEnabled();

    finishArranging();
    expect(
      screen.queryByRole("group", { name: "牌桌縮放" }),
    ).not.toBeInTheDocument();
  });

  it("rotates a selected position with its turning-arrow button", async () => {
    renderTable();
    await ready();
    arrange();
    expect(
      screen.queryByRole("button", { name: /順時針轉 45°/u }),
    ).not.toBeInTheDocument();

    fireEvent.click(handle(2));
    const onTable = within(slot(2)).getByRole("button", {
      name: "牌位 2 順時針轉 45°",
    });
    fireEvent.click(onTable);
    fireEvent.click(onTable);
    expect(slot(2).style.getPropertyValue("--rot")).toBe("90deg");
    // The rotate button never toggles the selection.
    expect(screen.getByTestId("position-inspector")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "逆時針轉 45°" }));
    expect(slot(2).style.getPropertyValue("--rot")).toBe("45deg");
  });

  it("edits order, rotation and position from the inspector", async () => {
    renderTable();
    await ready();
    arrange();
    fireEvent.click(handle(3));

    fireEvent.change(screen.getByLabelText("排序"), { target: { value: "1" } });
    expect(
      await screen.findByText("牌位 3 已移到第 1 號，其餘依序調整。"),
    ).toBeInTheDocument();
    expect(slot(1)).toHaveAttribute("title", "接下來可能的走向是什麼？");

    fireEvent.change(screen.getByLabelText("旋轉（度）"), {
      target: { value: "90" },
    });
    fireEvent.change(screen.getByLabelText("水平位置（0–100）"), {
      target: { value: "10" },
    });
    expect(slot(1).style.getPropertyValue("--rot")).toBe("90deg");
    expect(slot(1).style.getPropertyValue("--x")).toBe("0.1");
  });

  it("asks before clearing the draws to edit the layout, and keeps the layout", async () => {
    renderTable();
    await ready("今年的重心？");
    await shuffleAndPick();
    reveal(1);

    arrange();
    const dialog = screen.getByRole("alertdialog", {
      name: "清除這次的抽牌結果？",
    });
    expect(within(dialog).getByRole("button", { name: "取消" })).toHaveFocus();
    fireEvent.click(within(dialog).getByRole("button", { name: "取消" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "編輯牌陣", pressed: false }),
    ).toBeInTheDocument();
    expect(slot(1).querySelector("[data-draw-card='primary']")).not.toBeNull();

    arrange();
    fireEvent.click(screen.getByRole("button", { name: "清除並編輯" }));
    expect(
      screen.getByRole("button", { name: "結束編輯", pressed: true }),
    ).toBeInTheDocument();
    expect(document.querySelector("[data-draw-card]")).toBeNull();
    expect(screen.getByText("剩餘 78 張")).toBeInTheDocument();
    // Positions, their questions and the main question stay.
    expect(
      within(screen.getByRole("list", { name: "牌位與問題" })).getAllByRole(
        "listitem",
      ),
    ).toHaveLength(3);
    expect(screen.getByRole("textbox", { name: /^主問題/u })).toHaveValue(
      "今年的重心？",
    );
    // Editing is open at once: a position can be removed.
    fireEvent.click(handle(3));
    expect(screen.getByRole("button", { name: "刪除牌位" })).toBeEnabled();
  });

  it("requires a main question before shuffling", async () => {
    renderTable();
    expect(
      await screen.findByText("請先輸入這次想問的主問題"),
    ).toBeInTheDocument();
    expect(deckPile()).toBeDisabled();
    fireEvent.change(screen.getByRole("textbox", { name: /^主問題/u }), {
      target: { value: "   " },
    });
    expect(deckPile()).toBeDisabled();
    fireEvent.change(screen.getByRole("textbox", { name: /^主問題/u }), {
      target: { value: "下個月的方向" },
    });
    expect(
      await screen.findByText("準備好了，按住牌桌洗牌"),
    ).toBeInTheDocument();
    expect(deckPile()).toBeEnabled();
  });

  it("never moves or rotates positions during play", async () => {
    renderTable();
    await ready();
    const second = handle(2);

    fireEvent.keyDown(second, { key: "ArrowRight", code: "ArrowRight" });
    fireEvent.keyDown(second, { key: "]", code: "BracketRight" });
    expect(slot(2).style.getPropertyValue("--x")).toBe("0.5");
    expect(slot(2).style.getPropertyValue("--rot")).toBe("0deg");

    fireEvent.click(second);
    expect(
      screen.queryByRole("button", { name: /順時針轉 45°/u }),
    ).not.toBeInTheDocument();
    expect(screen.queryByTestId("position-inspector")).not.toBeInTheDocument();
  });

  it("shows layout editing controls only while arranging", async () => {
    renderTable();
    await ready();
    const editing = ["＋ 新增牌位", "儲存目前牌陣", "空白牌桌"] as const;
    for (const name of editing) {
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    }
    expect(
      screen.getByRole("textbox", { name: /^主問題/u }),
    ).toBeInTheDocument();
    // Starting over belongs to play.
    expect(
      screen.getByRole("button", { name: "清除本次牌陣" }),
    ).toBeInTheDocument();

    arrange();
    for (const name of editing) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
    expect(
      screen.queryByRole("button", { name: "清除本次牌陣" }),
    ).not.toBeInTheDocument();
    fireEvent.click(handle(2));
    expect(screen.getByTestId("position-inspector")).toBeInTheDocument();

    finishArranging();
    expect(screen.queryByTestId("position-inspector")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "＋ 新增牌位" }),
    ).not.toBeInTheDocument();
  });

  it("pauses shuffling and dealing while arranging, and resumes after", async () => {
    renderTable();
    await ready();
    arrange();
    // Arranging takes the deck off the table.
    expect(queryDeckPile()).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "結束編輯", pressed: true }),
    ).toBeInTheDocument();

    finishArranging();
    expect(deckPile()).toBeEnabled();
    await shuffleAndPick();
  });

  it("enlarges a revealed card and returns focus when closed", async () => {
    renderTable();
    await ready();
    await shuffleAndPick();
    reveal(1);
    const card = screen.getByRole("button", { name: /^牌位 1 主牌：/u });
    card.focus();
    fireEvent.click(card);

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAccessibleName(/.+(正位|逆位)$/u);
    expect(within(dialog).getByText("牌位 1 · 主牌")).toBeInTheDocument();
    expect(
      within(dialog).getByText("這件事的過去與起因是什麼？"),
    ).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(card).toHaveFocus();

    fireEvent.click(card);
    fireEvent.click(screen.getByRole("button", { name: "關閉放大檢視" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("starts from the default spread after a reload, keeping the round in the history", async () => {
    const historyStorage = new MemoryStorage();
    const retiredTableStorage = new MemoryStorage(
      '{"schemaVersion":2,"session":{"deckId":"atelier-standard-tarot"}}',
    );
    const first = renderTable({ historyStorage, retiredTableStorage });
    await ready("今年的重心？");
    expect(retiredTableStorage.value).toBeNull();
    await shuffleAndPick();
    [1, 2, 3].forEach((index) => reveal(index));
    await screen.findByText("牌陣已完成");
    first.unmount();

    renderTable({ historyStorage });
    await screen.findByText("請先輸入這次想問的主問題");
    expect(screen.queryByText(/已載入上次/u)).toBeNull();
    expect(screen.getByRole("textbox", { name: /^主問題/u })).toHaveValue("");
    expect(document.querySelectorAll("[data-draw-card]")).toHaveLength(0);
    expect(document.querySelectorAll("[data-slot]")).toHaveLength(3);
    expect(screen.getByText("剩餘 78 張")).toBeInTheDocument();
    expect(storedRecords(historyStorage)[0]?.mainQuestion).toBe("今年的重心？");
  });

  it("starts from the default spread at once when the library is unreadable", async () => {
    const templateStorage = new MemoryStorage("not json");
    renderTable({ templateStorage });

    expect(
      await screen.findByText("本機的牌陣庫無法讀取，已換回預設範例。"),
    ).toBeInTheDocument();
    expect(document.querySelectorAll("[data-slot]")).toHaveLength(3);
  });

  it("can start over while the wheel is laid out, before any card is chosen", async () => {
    renderTable();
    await ready();
    fireEvent.click(deckPile());
    await fannedDeck();

    const restart = screen.getByRole("button", { name: "清除本次牌陣" });
    expect(restart).toBeEnabled();
    fireEvent.click(restart);

    expect(
      screen.queryByRole("group", { name: /^扇形牌堆/u }),
    ).not.toBeInTheDocument();
    // The whole spread starts over, the pack back in the middle.
    expect(deckPile()).toBeInTheDocument();
    expect(
      await screen.findByText("已清除本次牌陣，重新從「時間之流」開始。"),
    ).toBeInTheDocument();
  });

  it("takes the rest of the deck off the table once every position has its card", async () => {
    renderTable();
    await ready();
    expect(deckPile().closest(".table-deck__pack")).not.toHaveAttribute(
      "data-gone",
    );
    await shuffleAndPick();
    expect(document.querySelector(".table-deck__pack")).toHaveAttribute(
      "data-gone",
    );
  });

  it("keeps a long press on the pack from opening the phone's image menu", async () => {
    renderTable();
    await ready();
    const pressed = new MouseEvent("contextmenu", {
      bubbles: true,
      cancelable: true,
    });
    deckPile().dispatchEvent(pressed);
    expect(pressed.defaultPrevented).toBe(true);
  });

  it("explains holding the table to people using assistive technology", async () => {
    renderTable();
    await ready();
    expect(deckPile()).toHaveAccessibleDescription(
      /按住牌桌任何地方或牌堆.*放開後收回並攤開/u,
    );
  });

  it("shuffles while a position on the table is held, without selecting it", async () => {
    renderTable();
    await ready();
    const position = document.querySelector<HTMLElement>("[data-slot]");
    if (!position) throw new Error("the table has no positions");

    fireEvent.pointerDown(position, { button: 0, pointerId: 1 });
    expect(await screen.findByText("洗牌中，放開後收牌攤開")).toBeVisible();
    fireEvent.pointerUp(window, { button: 0, pointerId: 1 });
    fireEvent.click(position);

    expect(position).not.toHaveAttribute("data-selected");
  });

  it("starts from the chapter's spread, with no spread picker in play", async () => {
    renderTable({ start: templateStart("circle") });
    await ready();
    expect(document.querySelectorAll("[data-slot]")).toHaveLength(8);
    // The book's contents choose the spread; the table offers no other.
    expect(
      screen.queryByRole("region", { name: "選擇牌陣" }),
    ).not.toBeInTheDocument();
  });

  it("starts from a spread given whole, which cannot be edited and starts over as itself", async () => {
    let next = 0;
    const spread = createSpreadFromLayout({
      layout: [
        { name: "核心", question: "我在意什麼？", x: 0.3, y: 0.5, rotation: 0 },
        { name: "指引", question: "下一步？", x: 0.7, y: 0.5, rotation: 0 },
      ],
      createId: () => `given-${(next += 1)}`,
      mainQuestion: "要換工作嗎？",
    });
    renderTable({ start: { kind: "spread", spread, name: "回信牌陣" } });
    // Its main question comes with it, so play can start at once.
    await screen.findByText("準備好了，按住牌桌洗牌");
    expect(document.querySelectorAll("[data-slot]")).toHaveLength(2);
    expect(screen.getByDisplayValue("要換工作嗎？")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "編輯牌陣" }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "清除本次牌陣" }));
    expect(
      await screen.findByText("已清除本次牌陣，重新從「回信牌陣」開始。"),
    ).toBeInTheDocument();
    expect(document.querySelectorAll("[data-slot]")).toHaveLength(2);
  });

  it("tells the book when leaving would lose cards that are not all revealed", async () => {
    const heard: boolean[] = [];
    renderTable({ onUnfinishedChange: (unfinished) => heard.push(unfinished) });
    await ready();
    expect(heard.at(-1)).toBe(false);

    await shuffleAndPick();
    expect(heard.at(-1)).toBe(true);
  });

  it("tells the book while a layout is being edited", async () => {
    const heard: boolean[] = [];
    renderTable({ onUnfinishedChange: (unfinished) => heard.push(unfinished) });
    await ready();
    arrange();
    expect(heard.at(-1)).toBe(true);
    finishArranging();
    expect(heard.at(-1)).toBe(false);
  });

  it("draws cards 1.5 times larger when the spread has room, smaller when it has not", async () => {
    const canvas = () =>
      document.querySelector<HTMLElement>(".spread-board__canvas");
    const roomy = renderTable();
    await ready();
    expect(canvas()?.style.getPropertyValue("--slot-w")).toBe(
      `${LARGEST_SLOT_WIDTH_CQW}cqw`,
    );
    roomy.unmount();

    renderTable({ start: templateStart("five-card") });
    await ready();
    expect(canvas()?.style.getPropertyValue("--slot-w")).toBe(
      `${STANDARD_SLOT_WIDTH_CQW}cqw`,
    );
  });

  it("has no zoom buttons: the table zooms with a pinch only", async () => {
    renderTable();
    await ready();
    for (const name of ["放大牌桌", "縮小牌桌"]) {
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    }
  });

  it("clears the current spread at once, without asking", async () => {
    renderTable();
    await ready();
    await shuffleAndPick();

    fireEvent.click(screen.getByRole("button", { name: "清除本次牌陣" }));

    expect(
      await screen.findByText("已清除本次牌陣，重新從「時間之流」開始。"),
    ).toBeInTheDocument();
    expect(document.querySelectorAll("[data-draw-card]")).toHaveLength(0);
    expect(screen.getByText("剩餘 78 張")).toBeInTheDocument();
  });
});

describe("DrawExperience template library", () => {
  async function saveAs(name: string) {
    arrangeIfNeeded();
    fireEvent.click(screen.getByRole("button", { name: "儲存目前牌陣" }));
    fireEvent.change(screen.getByLabelText("牌陣名稱"), {
      target: { value: name },
    });
    fireEvent.click(screen.getByRole("button", { name: "儲存" }));
  }

  it("saves the current layout under a name and applies it later", async () => {
    const templateStorage = new MemoryStorage();
    const first = renderTable({ templateStorage });
    await ready();
    chooseBlank();
    addPosition();
    fireEvent.change(screen.getByLabelText(/這個牌位的問題/u), {
      target: { value: "這週最重要的一件事？" },
    });
    fireEvent.click(
      within(slot(1)).getByRole("button", { name: "牌位 1 順時針轉 45°" }),
    );

    await saveAs("每週一張");
    expect(
      await screen.findByText("已把目前牌陣存成「每週一張」。"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "每週一張", pressed: true }),
    ).toBeInTheDocument();
    await waitFor(() => expect(templateStorage.value).toContain("每週一張"));
    first.unmount();

    renderTable({ templateStorage });
    await ready();
    arrange();
    fireEvent.click(screen.getByRole("button", { name: "每週一張" }));
    expect(
      await screen.findByText("已套用「每週一張」，共 1 個牌位。"),
    ).toBeInTheDocument();
    expect(slot(1)).toHaveAttribute("title", "這週最重要的一件事？");
    expect(slot(1).style.getPropertyValue("--rot")).toBe("45deg");
  });

  it("asks for a name and updates a template saved under the same name", async () => {
    renderTable();
    await ready();
    await saveAs("   ");
    expect(await screen.findByText("請輸入牌陣名稱。")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "取消" }));

    await saveAs("我的三張");
    await screen.findByText("已把目前牌陣存成「我的三張」。");
    addPosition();
    await saveAs("我的三張");
    expect(
      await screen.findByText("已更新牌陣庫裡的「我的三張」。"),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "我的三張" })).toHaveLength(1);
  });

  it("deletes built-in and saved templates, and restores the built-ins", async () => {
    const templateStorage = new MemoryStorage();
    renderTable({ templateStorage });
    await ready();
    arrange();

    fireEvent.click(
      screen.getByRole("button", { name: "刪除牌陣「時間之流」" }),
    );
    expect(
      screen.getByText("刪除「時間之流」？之後可用「還原預設範例」找回。"),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "刪除" }));

    expect(
      await screen.findByText("已刪除「時間之流」，可用「還原預設範例」找回。"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "時間之流" }),
    ).not.toBeInTheDocument();
    // The table keeps what is on it.
    expect(document.querySelectorAll("[data-slot]")).toHaveLength(3);
    await waitFor(() =>
      expect(templateStorage.value).not.toContain("時間之流"),
    );

    fireEvent.click(screen.getByRole("button", { name: "還原預設範例" }));
    expect(
      await screen.findByRole("button", { name: "時間之流" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "還原預設範例" }),
    ).not.toBeInTheDocument();
  });

  it("can cancel a deletion", async () => {
    renderTable();
    await ready();
    arrange();
    fireEvent.click(
      screen.getByRole("button", { name: "刪除牌陣「全景之環」" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    expect(
      screen.getByRole("button", { name: "全景之環" }),
    ).toBeInTheDocument();
  });
});

describe("DrawExperience on facing pages", () => {
  async function finishedTable() {
    renderTable({ facingPages: true });
    await ready();
    await shuffleAndPick();
    [1, 2, 3].forEach((index) => reveal(index));
    await screen.findByText("牌陣已完成");
  }

  it("sets the table and its notes as two pages", async () => {
    renderTable({ facingPages: true });
    await ready();
    const table = document.querySelector(".draw-table");
    expect(table).toHaveAttribute("data-layout", "facing-pages");
    expect(
      table?.querySelector(".draw-table__play .spread-board"),
    ).not.toBeNull();
    expect(
      table?.querySelector(".draw-table__notes .position-list"),
    ).not.toBeNull();
  });

  it("puts the main question away while the layout is being edited", async () => {
    renderTable({ facingPages: true });
    await ready();
    arrange();
    expect(screen.queryByRole("textbox", { name: /^主問題/u })).toBeNull();
    expect(screen.getByRole("button", { name: "儲存目前牌陣" })).toBeVisible();
    finishArranging();
    expect(screen.getByRole("textbox", { name: /^主問題/u })).toHaveValue(
      "這段時間的方向？",
    );
  });

  it("turns to the reading's own pages from Card Reading, printed in full", async () => {
    await finishedTable();
    openReading();

    expect(screen.getByRole("heading", { name: "Card Reading" })).toBeVisible();
    expect(document.querySelector(".draw-table__play")).toBeNull();
    expect(await screen.findByText("全局關聯")).toBeInTheDocument();
    // Printed, not folded: each position headed by its short name.
    expect(document.querySelector(".reading-panel details")).toBeNull();
    expect(
      screen.getByRole("heading", { name: /^牌位 1：過去/u }),
    ).toBeInTheDocument();
  });
});
