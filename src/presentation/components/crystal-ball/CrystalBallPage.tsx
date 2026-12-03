"use client";

import {
  useId,
  useMemo,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from "react";
import { countCharacters } from "@/domain/spread/spread";
import type { SpreadDesign } from "@/domain/spread/design/spreadDesign";
import type { Spread } from "@/domain/spread/types";
import { BookPage } from "@/presentation/components/book/BookPage";
import { ChapterPage } from "@/presentation/components/book/ChapterPage";
import type { ContentsEntry } from "@/presentation/components/book/contents";
import { EntryHead } from "@/presentation/components/book/EntryHead";
import type { PageLayout } from "@/presentation/components/book/pageLayout";
import { PageTitle } from "@/presentation/components/book/PageTitle";
import type { TurnDirection } from "@/presentation/components/book/turning/turnPlan";
import type { LeafPrints } from "@/presentation/components/book/turning/usePageTurns";
import { CrystalBallArt } from "@/presentation/components/crystal-ball/CrystalBallArt";
import { CRYSTAL_BALL_COPY as COPY } from "@/presentation/components/crystal-ball/crystalBallCopy";
import {
  useCrystalBall,
  type CrystalBallHandle,
} from "@/presentation/components/crystal-ball/useCrystalBall";
import type { TableStart } from "@/presentation/components/spread/spreadState";

interface CrystalBallPageProps {
  readonly entry: ContentsEntry;
  readonly layout: PageLayout;
  readonly turnLeaf: (direction: TurnDirection, prints: LeafPrints) => void;
  readonly leafTurning: boolean;
  readonly onBack: () => void;
  /** Turns to the contents, to choose a spread there instead. */
  readonly onToContents: () => void;
  /** Ids for the table's spread, e.g. fixed in tests. */
  readonly createId?: () => string;
}

/**
 * The crystal ball: the reader describes their situation, a spread is
 * designed for it, and they read with it here. Nothing goes to the library,
 * and leaving the page lets it all go; a finished round is still recorded.
 */
export function CrystalBallPage({
  entry,
  layout,
  turnLeaf,
  leafTurning,
  onBack,
  onToContents,
  createId,
}: CrystalBallPageProps) {
  const ball = useCrystalBall(createId);
  const { state } = ball;
  if (state.phase === "reading") {
    return (
      <CrystalBallTable
        entry={entry}
        layout={layout}
        spread={state.spread}
        turnLeaf={turnLeaf}
        leafTurning={leafTurning}
        onBack={ball.leaveTable}
      />
    );
  }
  const art = (
    <div className="crystal-ball__scene">
      <CrystalBallArt glowing={state.phase === "designing"} />
    </div>
  );
  switch (state.phase) {
    case "describing":
    case "designing":
      return (
        <OraclePage
          entry={entry}
          layout={layout}
          onBack={onBack}
          left={
            <>
              {art}
              <p className="crystal-ball__intro">{COPY.intro}</p>
            </>
          }
          right={<Describing ball={ball} />}
        />
      );
    case "failed":
      return (
        <OraclePage
          entry={entry}
          layout={layout}
          onBack={onBack}
          left={art}
          right={
            <div className="crystal-ball__failure" role="alert">
              <p>{COPY.failures[state.failure]}</p>
              <div className="crystal-ball__actions">
                {state.failure === "unavailable" && (
                  <button
                    type="button"
                    className="ghost-action ghost-action--gold"
                    onClick={ball.design}
                  >
                    {COPY.retry}
                  </button>
                )}
                <button
                  type="button"
                  className="ghost-action"
                  onClick={ball.describeAgain}
                >
                  {COPY.redescribe}
                </button>
                <button
                  type="button"
                  className="ghost-action"
                  onClick={onToContents}
                >
                  {COPY.toContents}
                </button>
              </div>
            </div>
          }
        />
      );
    case "designed":
      return (
        <OraclePage
          entry={entry}
          layout={layout}
          onBack={onBack}
          left={<DesignSummary design={state.design} spread={state.spread} />}
          right={
            <DesignPositions
              design={state.design}
              onUse={ball.read}
              onDescribeAgain={ball.describeAgain}
            />
          }
        />
      );
  }
}

/** The page's frame: on facing pages `left` and `right` face each other. */
function OraclePage({
  entry,
  layout,
  onBack,
  left,
  right,
}: {
  readonly entry: ContentsEntry;
  readonly layout: PageLayout;
  readonly onBack: () => void;
  readonly left: ReactNode;
  readonly right: ReactNode;
}) {
  const titleId = useId();
  return (
    <BookPage
      side="right"
      width="spread"
      layout={layout}
      labelledBy={titleId}
      folio={entry.page}
    >
      <EntryHead entry={entry} onBack={onBack} />
      <PageTitle id={titleId} title={entry.title} language="en" />
      <div className="crystal-ball" data-layout={layout}>
        <div className="crystal-ball__left">{left}</div>
        <div className="crystal-ball__right">
          {right}
          <p className="crystal-ball__note">{COPY.entertainment}</p>
        </div>
      </div>
    </BookPage>
  );
}

function Describing({ ball }: { readonly ball: CrystalBallHandle }) {
  const fieldId = useId();
  const hintId = useId();
  const problemId = useId();
  const { state } = ball;
  const designing = state.phase === "designing";
  const problem = state.phase === "describing" ? state.problem : undefined;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    ball.design();
  };
  return (
    <>
      {designing ? (
        <div className="crystal-ball__waiting" role="status">
          <p>{COPY.designing}</p>
          <button type="button" className="ghost-action" onClick={ball.cancel}>
            {COPY.cancel}
          </button>
        </div>
      ) : (
        <form className="crystal-ball__form" onSubmit={submit} noValidate>
          <div className="crystal-ball__field">
            <label className="field" htmlFor={fieldId}>
              <span>{COPY.situationLabel}</span>
              <textarea
                id={fieldId}
                rows={6}
                value={state.situation}
                aria-invalid={problem ? true : undefined}
                aria-describedby={problem ? `${problemId} ${hintId}` : hintId}
                onChange={(event) => ball.edit(event.target.value)}
              />
            </label>
            <small id={hintId} className="crystal-ball__hint">
              {COPY.situationHint}
              <span className="crystal-ball__count" aria-hidden="true">
                {COPY.counter(countCharacters(state.situation.trim()))}
              </span>
            </small>
            {problem && (
              <small id={problemId} className="crystal-ball__problem">
                {problem === "empty"
                  ? COPY.emptySituation
                  : COPY.situationTooLong}
              </small>
            )}
          </div>
          <button type="submit" className="crystal-ball__submit">
            {COPY.submit}
          </button>
        </form>
      )}
    </>
  );
}

/** The design's question, why it is laid out so, and the layout itself. */
function DesignSummary({
  design,
  spread,
}: {
  readonly design: SpreadDesign;
  readonly spread: Spread;
}) {
  return (
    <section className="crystal-ball__design" aria-label={COPY.rationale}>
      <h3 className="crystal-ball__main-question">
        <span className="sr-only">{COPY.mainQuestion}：</span>
        {design.mainQuestion}
      </h3>
      <p className="crystal-ball__rationale">{design.rationale}</p>
      <div
        className="crystal-ball__preview"
        role="img"
        aria-label={`${COPY.preview}：${spread.positions.length} 張`}
      >
        {spread.positions.map((position) => (
          <span
            key={position.id}
            className="crystal-ball__preview-card"
            style={
              {
                "--x": position.x,
                "--y": position.y,
              } as CSSProperties
            }
          >
            {position.index}
          </span>
        ))}
      </div>
    </section>
  );
}

/** Each position with its reason, and what the reader can do next. */
function DesignPositions({
  design,
  onUse,
  onDescribeAgain,
}: {
  readonly design: SpreadDesign;
  readonly onUse: () => void;
  readonly onDescribeAgain: () => void;
}) {
  return (
    <div className="crystal-ball__design">
      <ol className="crystal-ball__positions" aria-label={COPY.positions}>
        {design.positions.map((position, order) => (
          <li key={order}>
            <span className="crystal-ball__position-name">{position.name}</span>
            <span className="crystal-ball__position-question">
              {position.question}
            </span>
            <span className="crystal-ball__position-reason">
              {position.reason}
            </span>
          </li>
        ))}
      </ol>
      <div className="crystal-ball__actions">
        <button type="button" className="crystal-ball__submit" onClick={onUse}>
          {COPY.use}
        </button>
        <button
          type="button"
          className="ghost-action"
          onClick={onDescribeAgain}
        >
          {COPY.redescribe}
        </button>
      </div>
    </div>
  );
}

/** The table, laid out from the design, on the crystal ball's pages. */
function CrystalBallTable({
  entry,
  layout,
  spread,
  turnLeaf,
  leafTurning,
  onBack,
}: {
  readonly entry: ContentsEntry;
  readonly layout: PageLayout;
  readonly spread: Spread;
  readonly turnLeaf: (direction: TurnDirection, prints: LeafPrints) => void;
  readonly leafTurning: boolean;
  readonly onBack: () => void;
}) {
  const start = useMemo<TableStart>(
    () => ({ kind: "spread", spread, name: COPY.spreadName }),
    [spread],
  );
  return (
    <ChapterPage
      entry={entry}
      start={start}
      layout={layout}
      turnLeaf={turnLeaf}
      leafTurning={leafTurning}
      onBack={onBack}
      backLabel={COPY.backToDesign}
    />
  );
}
