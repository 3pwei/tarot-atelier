import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { SpreadDesignAnswer } from "@/application/ports/spreadDesigner";
import {
  FakeSpreadDesigner,
  SAMPLE_SPREAD_DESIGN,
} from "@/application/testing/fakeSpreadDesigner";
import { createTestServices } from "@/composition/testing/createTestServices";
import { BUILT_IN_TEMPLATES } from "@/domain/spread/templates";
import { contentsFor } from "@/presentation/components/book/contents";
import { CrystalBallPage } from "@/presentation/components/crystal-ball/CrystalBallPage";
import { CrystalBallSessionProvider } from "@/presentation/components/crystal-ball/CrystalBallSession";
import { AtelierServicesProvider } from "@/presentation/services/atelierServices";

const entry = contentsFor(BUILT_IN_TEMPLATES)[0]!;

function renderPage(answer?: SpreadDesignAnswer) {
  const designer = new FakeSpreadDesigner(answer);
  const onToContents = vi.fn();
  const services = createTestServices({ spreadDesigner: designer });
  let next = 0;
  const createId = () => `crystal-${(next += 1)}`;
  // `shown` is the page being turned to (true) or away from (false).
  const book = (shown: boolean) => (
    <AtelierServicesProvider services={services}>
      <CrystalBallSessionProvider createId={createId}>
        {shown && (
          <CrystalBallPage
            entry={entry}
            layout="single-page"
            turnLeaf={vi.fn()}
            leafTurning={false}
            onBack={vi.fn()}
            onToContents={onToContents}
          />
        )}
      </CrystalBallSessionProvider>
    </AtelierServicesProvider>
  );
  const view = render(book(true));
  return {
    designer,
    onToContents,
    turnAway: () => view.rerender(book(false)),
    turnBack: () => view.rerender(book(true)),
    /** A reload: the whole book, and the visit, start again. */
    reload: () => {
      view.unmount();
      render(book(true));
    },
  };
}

const situationField = () => screen.getByRole("textbox", { name: "你的處境" });
const designButton = () =>
  screen.getByRole("button", { name: "請水晶球設計牌陣" });

async function describeAndDesign(text = "我在公司五年了，有新創找我。") {
  fireEvent.change(situationField(), { target: { value: text } });
  await act(async () => {
    fireEvent.click(designButton());
  });
}

describe("CrystalBallPage", () => {
  it("asks for the situation, counting what is written", () => {
    renderPage();
    expect(
      screen.getByRole("heading", { name: "The Crystal Ball" }),
    ).toBeInTheDocument();
    fireEvent.change(situationField(), { target: { value: "換工作" } });
    expect(screen.getByText("3 / 500")).toBeInTheDocument();
  });

  it("says, beside the field, what is wrong before asking anyone", () => {
    const { designer } = renderPage();
    fireEvent.click(designButton());
    expect(screen.getByText("先寫下你的處境，水晶球才看得見。")).toBeVisible();
    expect(situationField()).toHaveAttribute("aria-invalid", "true");

    fireEvent.change(situationField(), { target: { value: "字".repeat(501) } });
    fireEvent.click(designButton());
    expect(screen.getByText("請精簡到 500 字以內。")).toBeVisible();
    expect(designer.situations).toEqual([]);
  });

  it("shows the design: its question, why it is laid out so, and each position's reason", async () => {
    const { designer } = renderPage();
    await describeAndDesign();
    expect(designer.situations).toEqual(["我在公司五年了，有新創找我。"]);
    expect(
      screen.getByRole("heading", { name: /我該留在現在的公司/u }),
    ).toBeInTheDocument();
    expect(screen.getByText(SAMPLE_SPREAD_DESIGN.rationale)).toBeVisible();
    const positions = screen.getByRole("list", { name: "牌位" });
    expect(positions.querySelectorAll("li")).toHaveLength(3);
    expect(
      screen.getByText(SAMPLE_SPREAD_DESIGN.positions[0]!.reason),
    ).toBeVisible();
    expect(
      screen.getByRole("img", { name: "牌陣排列：3 張" }),
    ).toBeInTheDocument();
  });

  it("reads with the design on this page, with nothing to edit, and goes back to it", async () => {
    renderPage();
    await describeAndDesign();
    fireEvent.click(screen.getByRole("button", { name: "用這個牌陣占卜" }));

    expect(
      await screen.findByText("準備好了，按住牌桌洗牌"),
    ).toBeInTheDocument();
    expect(document.querySelectorAll("[data-slot]")).toHaveLength(3);
    expect(
      screen.getByDisplayValue(SAMPLE_SPREAD_DESIGN.mainQuestion),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "編輯牌陣" }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "回到水晶球的設計" }));
    expect(
      screen.getByRole("button", { name: "用這個牌陣占卜" }),
    ).toBeInTheDocument();
  });

  it("describes again from what was written", async () => {
    renderPage();
    await describeAndDesign("換工作");
    fireEvent.click(screen.getByRole("button", { name: "重新描述" }));
    expect(situationField()).toHaveValue("換工作");
  });

  it("says why no design came, and offers the contents instead", async () => {
    for (const [reason, message] of [
      ["visitor-limit", "今天的水晶球次數已經用完了，明天再來吧。"],
      ["daily-limit", "水晶球今天休息了，明天再來吧。"],
      ["unavailable", "水晶球暫時看不清，請稍後再試。"],
    ] as const) {
      const { onToContents } = renderPage({ ok: false, reason });
      await describeAndDesign();
      expect(screen.getByRole("alert")).toHaveTextContent(message);
      expect(screen.queryByRole("button", { name: "再試一次" }) !== null).toBe(
        reason === "unavailable",
      );
      fireEvent.click(screen.getByRole("button", { name: "改從牌陣目錄選" }));
      expect(onToContents).toHaveBeenCalledOnce();
      document.body.innerHTML = "";
    }
  });

  it("keeps what was written and designed while the reader turns to other pages", async () => {
    const { turnAway, turnBack } = renderPage();
    await describeAndDesign("換工作");
    turnAway();
    turnBack();
    expect(
      screen.getByRole("button", { name: "用這個牌陣占卜" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "重新描述" }));
    turnAway();
    turnBack();
    expect(situationField()).toHaveValue("換工作");
  });

  it("finishes a design the reader turned away from, so it is there on return", async () => {
    let answer: (value: SpreadDesignAnswer) => void = () => undefined;
    const { designer, turnAway, turnBack } = renderPage();
    designer.design = () =>
      new Promise<SpreadDesignAnswer>((resolve) => {
        answer = resolve;
      });
    fireEvent.change(situationField(), { target: { value: "換工作" } });
    fireEvent.click(designButton());
    turnAway();
    await act(async () => {
      answer({ ok: true, design: SAMPLE_SPREAD_DESIGN });
    });
    turnBack();
    expect(
      screen.getByRole("button", { name: "用這個牌陣占卜" }),
    ).toBeInTheDocument();
  });

  it("starts the table again from the design after the reader turns away", async () => {
    const { turnAway, turnBack } = renderPage();
    await describeAndDesign();
    fireEvent.click(screen.getByRole("button", { name: "用這個牌陣占卜" }));
    await screen.findByText("準備好了，按住牌桌洗牌");
    turnAway();
    turnBack();
    expect(
      await screen.findByText("準備好了，按住牌桌洗牌"),
    ).toBeInTheDocument();
    expect(document.querySelectorAll("[data-draw-card]")).toHaveLength(0);
  });

  it("forgets everything on a reload", async () => {
    const { reload } = renderPage();
    await describeAndDesign("換工作");
    reload();
    expect(situationField()).toHaveValue("");
  });
});
