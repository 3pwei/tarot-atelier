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
import { LetterPage } from "@/presentation/components/letter/LetterPage";
import { LetterSessionProvider } from "@/presentation/components/letter/LetterSession";
import { AtelierServicesProvider } from "@/presentation/services/atelierServices";

const entry = contentsFor(BUILT_IN_TEMPLATES, "en")[0]!;

function renderPage(answer?: SpreadDesignAnswer) {
  const designer = new FakeSpreadDesigner(answer);
  const onToContents = vi.fn();
  const services = createTestServices({ spreadDesigner: designer });
  let next = 0;
  const createId = () => `letter-${(next += 1)}`;
  // `shown` is the page being turned to (true) or away from (false).
  const book = (shown: boolean) => (
    <AtelierServicesProvider services={services}>
      <LetterSessionProvider createId={createId}>
        {shown && (
          <LetterPage
            entry={entry}
            layout="single-page"
            turnLeaf={vi.fn()}
            leafTurning={false}
            onBack={vi.fn()}
            onToContents={onToContents}
          />
        )}
      </LetterSessionProvider>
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

const situationField = () =>
  screen.getByRole("textbox", { name: "親愛的占卜師：" });
const designButton = () => screen.getByRole("button", { name: "封好寄出" });

async function describeAndDesign(text = "我在公司五年了，有新創找我。") {
  fireEvent.change(situationField(), { target: { value: text } });
  await act(async () => {
    fireEvent.click(designButton());
  });
}

describe("LetterPage", () => {
  it("asks for the situation, counting what is written", () => {
    renderPage();
    expect(
      screen.getByRole("heading", { name: "The Letter" }),
    ).toBeInTheDocument();
    fireEvent.change(situationField(), { target: { value: "換工作" } });
    expect(screen.getByText("3 / 500")).toBeInTheDocument();
  });

  it("says under the letter that it is not kept, linking to the privacy notes", () => {
    renderPage();
    expect(
      screen.getByText(/不會被保存，也不會拿去訓練 AI/u),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "隱私說明" })).toBeInTheDocument();
  });

  it("says, beside the field, what is wrong before asking anyone", () => {
    const { designer } = renderPage();
    fireEvent.click(designButton());
    expect(screen.getByText("信紙還是空白的，先寫下你的處境。")).toBeVisible();
    expect(situationField()).toHaveAttribute("aria-invalid", "true");

    fireEvent.change(situationField(), { target: { value: "字".repeat(501) } });
    fireEvent.click(designButton());
    expect(
      screen.getByText("這封信有點長，請精簡到 500 字以內。"),
    ).toBeVisible();
    expect(designer.situations).toEqual([]);
  });

  it("shows the reply: its question, why it is laid out so, and each position's reason", async () => {
    const { designer } = renderPage();
    await describeAndDesign();
    expect(designer.situations).toEqual(["我在公司五年了，有新創找我。"]);
    expect(
      screen.getByRole("heading", { name: /我該留在現在的公司/u }),
    ).toBeInTheDocument();
    expect(screen.getByText(SAMPLE_SPREAD_DESIGN.rationale)).toBeVisible();
    const positions = screen.getByRole("list", { name: "每張牌要問的事" });
    expect(positions.querySelectorAll("li")).toHaveLength(3);
    expect(
      screen.getByText(SAMPLE_SPREAD_DESIGN.positions[0]!.reason),
    ).toBeVisible();
    expect(
      screen.getByRole("img", { name: "牌陣排列：3 張" }),
    ).toBeInTheDocument();
  });

  it("opens a reply once: the question takes the focus, and a key skips to the end", async () => {
    const { turnAway, turnBack } = renderPage();
    await describeAndDesign();
    const stage = () =>
      document.querySelector(".reply-art")?.getAttribute("data-stage");
    expect(stage()).toBe("opening");
    expect(
      screen.getByRole("heading", { name: /占卜師的回信到了/u }),
    ).toHaveFocus();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(stage()).toBe("open");
    turnAway();
    turnBack();
    expect(stage()).toBe("open");
    expect(
      screen.getByRole("heading", { name: /我該留在現在的公司/u }),
    ).not.toHaveFocus();
  });

  it("skips the opening when the reply is pressed", async () => {
    renderPage();
    await describeAndDesign();
    fireEvent.click(screen.getByRole("region", { name: "占卜師的回信" }));
    expect(document.querySelector(".reply-art")).toHaveAttribute(
      "data-stage",
      "open",
    );
  });

  it("reads with the design on this page, with nothing to edit, and goes back to it", async () => {
    renderPage();
    await describeAndDesign();
    fireEvent.click(screen.getByRole("button", { name: "照著回信抽牌" }));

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

    fireEvent.click(screen.getByRole("button", { name: "回到占卜師的回信" }));
    expect(
      screen.getByRole("button", { name: "照著回信抽牌" }),
    ).toBeInTheDocument();
  });

  it("describes again from what was written", async () => {
    renderPage();
    await describeAndDesign("換工作");
    fireEvent.click(screen.getByRole("button", { name: "重寫一封" }));
    expect(situationField()).toHaveValue("換工作");
  });

  it("says why no design came, and offers the contents instead", async () => {
    for (const [reason, message] of [
      ["visitor-limit", "今天能寄的信已經寄完了，明天再寫吧。"],
      ["daily-limit", "占卜師今天收到的信太多了，明天再寄吧。"],
      ["unavailable", "信暫時寄不出去，請稍後再試。"],
    ] as const) {
      const { onToContents } = renderPage({ ok: false, reason });
      await describeAndDesign();
      expect(screen.getByRole("alert")).toHaveTextContent(message);
      expect(screen.queryByRole("button", { name: "再寄一次" }) !== null).toBe(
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
      screen.getByRole("button", { name: "照著回信抽牌" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "重寫一封" }));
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
      screen.getByRole("button", { name: "照著回信抽牌" }),
    ).toBeInTheDocument();
  });

  it("starts the table again from the design after the reader turns away", async () => {
    const { turnAway, turnBack } = renderPage();
    await describeAndDesign();
    fireEvent.click(screen.getByRole("button", { name: "照著回信抽牌" }));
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
