import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import {
  createReadingRequester,
  type ReadingOutcome,
  type ReadingRequester,
} from "@/application/use-cases/requestReading";
import { buildReadingRequest } from "@/domain/reading/buildReadingRequest";
import {
  MAJOR,
  spreadOf,
  standardRegistry,
} from "@/domain/reading/testing/readingFixtures";
import type { DrawnPosition } from "@/domain/reading/drawnCards";
import type { ReadingAllowance } from "@/domain/reading/readingAllowance";
import type { ReadingSource } from "@/domain/reading/types";
import type { Spread } from "@/domain/spread/types";
import { PrewrittenReadingProvider } from "@/infrastructure/reading/prewrittenReadingProvider";
import { ReadingPanel } from "@/presentation/components/reading/ReadingPanel";
import { useReadingSession } from "@/presentation/components/reading/useReadingSession";

const spread = spreadOf(
  [
    { question: "現況是什麼？", draw: { card: MAJOR(17) } },
    {
      question: "阻礙在哪裡？",
      draw: {
        card: MAJOR(16),
        orientation: "reversed",
        jumper: { card: "atelier-standard.cups.three" },
      },
    },
  ],
  "我的工作方向",
);

function uuids() {
  let next = 0;
  return () =>
    `00000000-0000-4000-8000-${(next += 1).toString().padStart(12, "0")}`;
}

function Harness(props: {
  readonly requester: ReadingRequester;
  readonly spread?: Spread;
  readonly revealed?: boolean;
  readonly source?: ReadingSource;
  readonly allowance?: ReadingAllowance;
  readonly drawnPositions?: readonly DrawnPosition[];
}) {
  const [createRequestId] = useState(uuids);
  const session = useReadingSession({
    spread: props.spread ?? spread,
    registry: standardRegistry,
    requester: props.requester,
    createRequestId,
  });
  return (
    <ReadingPanel
      session={session}
      revealed={props.revealed ?? true}
      source={props.source ?? "prewritten"}
      onShare={() => undefined}
      heading={<p>Card Reading</p>}
      allowance={props.allowance}
      drawnPositions={props.drawnPositions}
    />
  );
}

const realRequester = () =>
  createReadingRequester(new PrewrittenReadingProvider(standardRegistry));

/** A requester whose answers the test releases by hand. */
function manualRequester() {
  const calls: {
    requestId: string;
    signal?: AbortSignal;
    answer: (o: ReadingOutcome) => void;
  }[] = [];
  const requester: ReadingRequester = {
    request: (requestId, _request, signal) =>
      new Promise((resolve) => {
        calls.push({ requestId, signal, answer: resolve });
        signal?.addEventListener("abort", () =>
          resolve({ ok: false, failure: "cancelled" }),
        );
      }),
  };
  return { requester, calls };
}

function buildFor(target: Spread) {
  const build = buildReadingRequest(target, standardRegistry);
  if (!build.ok) throw new Error("unbuildable spread");
  return build.request;
}

function generate() {
  fireEvent.click(screen.getByRole("button", { name: "產生解讀" }));
}

describe("ReadingPanel", () => {
  it("shows only the disclaimer and one button before a reading", () => {
    render(<Harness requester={realRequester()} />);
    expect(screen.getByText(/僅供娛樂與自我反思/u)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "產生解讀" })).toBeEnabled();
    // No source badge, notes, deck or second list of positions yet.
    expect(screen.queryByText("範例解牌，不是 AI")).not.toBeInTheDocument();
    expect(screen.queryByText("工坊標準塔羅")).not.toBeInTheDocument();
    expect(screen.queryByText("我的工作方向")).not.toBeInTheDocument();
    expect(screen.queryByText("現況是什麼？")).not.toBeInTheDocument();
  });

  it("labels a finished reading by where it came from", async () => {
    render(<Harness requester={realRequester()} />);
    generate();
    expect(await screen.findByText("範例解牌，不是 AI")).toBeInTheDocument();
  });

  it("keeps the button disabled until every card is revealed", () => {
    render(<Harness requester={realRequester()} revealed={false} />);
    expect(
      screen.getByRole("button", { name: "翻開所有牌後即可解讀" }),
    ).toBeDisabled();
  });

  it("offers no tone choice", () => {
    render(<Harness requester={realRequester()} />);
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(screen.queryByText("解讀語氣")).not.toBeInTheDocument();
  });

  it("prints the reading: each position, then the spread as a whole", async () => {
    render(<Harness requester={realRequester()} />);
    generate();

    expect(
      await screen.findByRole("heading", { name: "全局關聯" }),
    ).toBeInTheDocument();
    const sections = document.querySelectorAll(".printed-reading__section");
    expect(sections).toHaveLength(2 + 3);
    // Nothing folds away, and no night-panel labels split the paragraphs.
    expect(document.querySelector("details")).toBeNull();
    expect(screen.queryByText("單牌象徵")).not.toBeInTheDocument();
    expect(screen.getByText(/跳牌補充・聖杯三/u)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "重新產生" })).toBeEnabled();
  });

  it("can be cancelled without touching the spread", async () => {
    const { requester, calls } = manualRequester();
    render(<Harness requester={requester} />);
    generate();

    expect(await screen.findByText("正在組合解讀…")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "重新產生" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "取消" }));

    expect(await screen.findByText(/已取消這次解讀/u)).toBeInTheDocument();
    expect(calls[0]?.signal?.aborted).toBe(true);
    expect(
      screen.queryByRole("button", { name: "再試一次" }),
    ).not.toBeInTheDocument();
  });

  it("retries a failure with the same request ID", async () => {
    const { requester, calls } = manualRequester();
    render(<Harness requester={requester} />);
    generate();
    await act(async () =>
      calls[0]?.answer({ ok: false, failure: "provider-failed" }),
    );

    // One way to ask again, not two.
    expect(
      screen.queryByRole("button", { name: "重新產生" }),
    ).not.toBeInTheDocument();
    fireEvent.click(await screen.findByRole("button", { name: "再試一次" }));
    expect(calls).toHaveLength(2);
    expect(calls[1]?.requestId).toBe(calls[0]?.requestId);
  });

  it("marks a reading as stale when a question changes on the same cards", async () => {
    const view = render(<Harness requester={realRequester()} />);
    generate();
    await screen.findByText("全局關聯");

    const edited = { ...spread, mainQuestion: "換了主問題" };
    view.rerender(<Harness requester={realRequester()} spread={edited} />);
    expect(screen.getByText(/牌陣已改變/u)).toBeInTheDocument();
    expect(screen.getByText("全局關聯")).toBeInTheDocument();
  });

  it("drops the reading once the cards change, so it never sits under new ones", async () => {
    const view = render(<Harness requester={realRequester()} />);
    generate();
    await screen.findByText("全局關聯");

    const redrawn = spreadOf(
      [{ question: "現況是什麼？", draw: { card: MAJOR(3) } }],
      "我的工作方向",
    );
    view.rerender(<Harness requester={realRequester()} spread={redrawn} />);
    expect(screen.queryByText("全局關聯")).toBeNull();
    expect(screen.queryByText(/牌陣已改變/u)).toBeNull();
    expect(screen.getByRole("button", { name: "產生解讀" })).toBeEnabled();
  });

  it("drops a reading still being generated when the cards change", async () => {
    const { requester, calls } = manualRequester();
    const view = render(<Harness requester={requester} />);
    generate();
    const redrawn = spreadOf(
      [{ question: "現況是什麼？", draw: { card: MAJOR(3) } }],
      "我的工作方向",
    );
    view.rerender(<Harness requester={requester} spread={redrawn} />);
    expect(calls.at(-1)?.signal?.aborted).toBe(true);
    expect(screen.getByRole("button", { name: "產生解讀" })).toBeEnabled();
  });

  it("points health, legal and financial questions to a professional", async () => {
    const risky = spreadOf([
      { question: "該不該買這支股票？", draw: { card: MAJOR(10) } },
    ]);
    render(<Harness requester={realRequester()} spread={risky} />);
    generate();
    expect(await screen.findByText(/涉及財務/u)).toBeInTheDocument();
  });

  it("shows how long an AI reading takes while it is generated", async () => {
    const { requester } = manualRequester();
    render(<Harness requester={requester} source="ai" />);
    generate();
    expect(await screen.findByText(/正在產生解讀/u)).toBeInTheDocument();
  });

  it("labels a fallback as a sample and says why AI did not answer", async () => {
    const { requester, calls } = manualRequester();
    render(<Harness requester={requester} source="ai" />);
    generate();
    const request = calls[0];
    if (!request) throw new Error("no request");
    const reading = await realRequester().request(
      "00000000-0000-4000-8000-000000000099",
      buildFor(spread),
    );
    if (!reading.ok) throw new Error("no reading");
    await act(async () =>
      request.answer({
        ok: true,
        result: { ...reading.result, fallback: { reason: "daily-limit" } },
      }),
    );

    expect(
      await screen.findByText(/今天的 AI 解讀額度已用完/u),
    ).toBeInTheDocument();
    expect(screen.getByText("範例解牌，不是 AI")).toBeInTheDocument();
  });

  it("explains why it cannot read yet and disables generating", () => {
    const unfinished = spreadOf([
      { question: "一？", draw: { card: MAJOR(1) } },
      { question: "二？" },
    ]);
    render(<Harness requester={realRequester()} spread={unfinished} />);
    expect(screen.getByRole("alert")).toHaveTextContent("牌位 2 還沒有抽牌。");
    expect(screen.getByRole("button", { name: "產生解讀" })).toBeDisabled();
  });
  it("shows how many free readings are left under the button", () => {
    render(
      <Harness
        requester={realRequester()}
        allowance={{ limit: 5, remaining: 3 }}
      />,
    );
    expect(screen.getByText("今日免費解讀 剩 3 / 5 次")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "產生解讀" })).toBeEnabled();
  });

  it("marks the last free reading", () => {
    render(
      <Harness
        requester={realRequester()}
        allowance={{ limit: 5, remaining: 1 }}
      />,
    );
    expect(screen.getByText("今日最後 1 次免費解讀")).toBeInTheDocument();
  });

  it("shows no count when the allowance is unknown", () => {
    render(<Harness requester={realRequester()} />);
    expect(screen.queryByText(/免費解讀/u)).not.toBeInTheDocument();
  });

  it("shows the cards drawn and mists the reading once none are left", () => {
    const { container } = render(
      <Harness
        requester={realRequester()}
        allowance={{ limit: 5, remaining: 0 }}
        drawnPositions={[
          {
            index: 1,
            name: "過去",
            primary: { name: "星星", orientation: "upright" },
          },
          {
            index: 2,
            primary: { name: "高塔", orientation: "reversed" },
            jumper: { name: "聖杯三", orientation: "upright" },
          },
        ]}
      />,
    );
    expect(screen.getByText("過去")).toBeInTheDocument();
    expect(screen.getByText("星星・正位")).toBeInTheDocument();
    expect(screen.getByText("牌位 2")).toBeInTheDocument();
    expect(screen.getByText("跳牌 聖杯三・正位")).toBeInTheDocument();
    // The mist is drawn, so no reading text is hidden on the page.
    const mist = container.querySelector(".frosted-reading__lines");
    expect(mist).toHaveAttribute("aria-hidden", "true");
    expect(mist).toHaveTextContent("");
  });

  it("puts a used-up notice where the button stood once none are left", () => {
    render(
      <Harness
        requester={realRequester()}
        allowance={{ limit: 5, remaining: 0 }}
      />,
    );
    expect(screen.getByText("今日免費解讀已用完")).toBeInTheDocument();
    expect(screen.getByText("明天會恢復 5 次免費解讀")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "產生解讀" }),
    ).not.toBeInTheDocument();
  });

  it("shows the used-up notice, with no retry, when the server says so", async () => {
    const { requester, calls } = manualRequester();
    render(<Harness requester={requester} />);
    fireEvent.click(screen.getByRole("button", { name: "產生解讀" }));
    await act(async () =>
      calls[0]?.answer({ ok: false, failure: "allowance-used-up" }),
    );
    expect(screen.getByText("今日免費解讀已用完")).toBeInTheDocument();
    expect(screen.getByText("明天會再恢復免費解讀")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "再試一次" }),
    ).not.toBeInTheDocument();
  });
  it("says the questions are not kept, linking to the privacy notes", () => {
    render(<Harness requester={realRequester()} />);
    expect(
      screen.getByText(/不會被保存，也不會拿去訓練 AI/u),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "隱私說明" })).toBeInTheDocument();
  });
});
