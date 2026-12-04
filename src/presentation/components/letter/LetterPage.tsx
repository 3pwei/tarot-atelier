"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  type AnimationEvent,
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
import {
  EnvelopeArt,
  ReplyArt,
  type ReplyStage,
} from "@/presentation/components/letter/EnvelopeArt";
import { LETTER_COPY as COPY } from "@/presentation/components/letter/letterCopy";
import { PrivacyNote } from "@/presentation/components/privacy/PrivacyLink";
import {
  useLetter,
  type LetterHandle,
} from "@/presentation/components/letter/LetterSession";
import type { TableStart } from "@/presentation/components/spread/spreadState";

interface LetterPageProps {
  readonly entry: ContentsEntry;
  readonly layout: PageLayout;
  readonly turnLeaf: (direction: TurnDirection, prints: LeafPrints) => void;
  readonly leafTurning: boolean;
  readonly onBack: () => void;
  /** Turns to the contents, to choose a spread there instead. */
  readonly onToContents: () => void;
}

/**
 * The letter page: the reader writes their situation to a fortune-teller,
 * and the reply is a spread designed for it, which they read with here.
 * Nothing goes to the library. What was written and replied stays for the
 * visit (see LetterSession); a table left half drawn starts again from the
 * reply. A finished round is still recorded.
 */
export function LetterPage({
  entry,
  layout,
  turnLeaf,
  leafTurning,
  onBack,
  onToContents,
}: LetterPageProps) {
  const letter = useLetter();
  const { state } = letter;
  switch (state.phase) {
    case "reading":
      return (
        <LetterTable
          entry={entry}
          layout={layout}
          spread={state.spread}
          turnLeaf={turnLeaf}
          leafTurning={leafTurning}
          onBack={letter.leaveTable}
        />
      );
    case "describing":
    case "designing":
      return (
        <LetterFrame
          entry={entry}
          layout={layout}
          onBack={onBack}
          left={
            <>
              <EnvelopeScene
                motion={state.phase === "designing" ? "travelling" : "still"}
              />
              <p className="letter__intro">{COPY.intro}</p>
            </>
          }
          right={<Describing letter={letter} />}
        />
      );
    case "failed":
      return (
        <LetterFrame
          entry={entry}
          layout={layout}
          onBack={onBack}
          left={<EnvelopeScene motion="still" />}
          right={
            <div className="letter__failure" role="alert">
              <p>{COPY.failures[state.failure]}</p>
              <div className="letter__actions">
                {state.failure === "unavailable" && (
                  <button
                    type="button"
                    className="ghost-action ghost-action--gold"
                    onClick={letter.design}
                  >
                    {COPY.retry}
                  </button>
                )}
                <button
                  type="button"
                  className="ghost-action"
                  onClick={letter.describeAgain}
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
    case "designed": {
      const stage = state.opened ? "open" : "opening";
      return (
        <LetterFrame
          entry={entry}
          layout={layout}
          onBack={onBack}
          stage={stage}
          left={
            <Reply
              design={state.design}
              spread={state.spread}
              stage={stage}
              onOpened={letter.open}
            />
          }
          right={
            <ReplyPositions
              design={state.design}
              onUse={letter.read}
              onDescribeAgain={letter.describeAgain}
            />
          }
        />
      );
    }
  }
}

function EnvelopeScene({
  motion,
}: {
  readonly motion: "still" | "travelling";
}) {
  return (
    <div className="letter__scene">
      <EnvelopeArt motion={motion} />
    </div>
  );
}

/**
 * The page's frame: on facing pages `left` and `right` face each other.
 * While a reply is `opening`, the right side waits for the envelope (CSS).
 */
function LetterFrame({
  entry,
  layout,
  onBack,
  stage,
  left,
  right,
}: {
  readonly entry: ContentsEntry;
  readonly layout: PageLayout;
  readonly onBack: () => void;
  readonly stage?: ReplyStage;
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
      <PageTitle
        id={titleId}
        title={entry.title}
        language={entry.titleLanguage}
      />
      <div className="letter" data-layout={layout} data-stage={stage}>
        <div className="letter__left">{left}</div>
        <div className="letter__right">
          {right}
          <p className="letter__note">{COPY.entertainment}</p>
        </div>
      </div>
    </BookPage>
  );
}

function Describing({ letter }: { readonly letter: LetterHandle }) {
  const fieldId = useId();
  const hintId = useId();
  const problemId = useId();
  const { state } = letter;
  const designing = state.phase === "designing";
  const problem = state.phase === "describing" ? state.problem : undefined;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    letter.design();
  };
  return (
    <>
      {designing ? (
        <div className="letter__waiting" role="status">
          <p>{COPY.designing}</p>
          <button
            type="button"
            className="ghost-action"
            onClick={letter.cancel}
          >
            {COPY.cancel}
          </button>
        </div>
      ) : (
        <form className="letter__form" onSubmit={submit} noValidate>
          <div className="letter__field">
            <label className="field" htmlFor={fieldId}>
              <span>{COPY.situationLabel}</span>
              <textarea
                id={fieldId}
                rows={6}
                value={state.situation}
                aria-invalid={problem ? true : undefined}
                aria-describedby={problem ? `${problemId} ${hintId}` : hintId}
                onChange={(event) => letter.edit(event.target.value)}
              />
            </label>
            <small id={hintId} className="letter__hint">
              {COPY.situationHint}
              <span className="letter__count" aria-hidden="true">
                {COPY.counter(countCharacters(state.situation.trim()))}
              </span>
            </small>
            {problem && (
              <small id={problemId} className="letter__problem">
                {problem === "empty"
                  ? COPY.emptySituation
                  : COPY.situationTooLong}
              </small>
            )}
          </div>
          <button type="submit" className="letter__submit">
            {COPY.submit}
          </button>
          <PrivacyNote />
        </form>
      )}
    </>
  );
}

/** The reply's opening plays until its last fade ends (letter.css). */
const REPLY_REVEALED = "letter-reply-revealed";

/**
 * The reply on the left: the sheet with the spread drawn on it, and the
 * question the letter really asks. While `opening`, any press or key skips
 * to the end; the focus goes to the question, so it is read out at once.
 */
function Reply({
  design,
  spread,
  stage,
  onOpened,
}: {
  readonly design: SpreadDesign;
  readonly spread: Spread;
  readonly stage: ReplyStage;
  readonly onOpened: () => void;
}) {
  const question = useRef<HTMLHeadingElement>(null);
  const opening = stage === "opening";

  useEffect(() => {
    if (opening) question.current?.focus();
  }, [opening]);

  useEffect(() => {
    if (!opening) return;
    window.addEventListener("keydown", onOpened);
    return () => window.removeEventListener("keydown", onOpened);
  }, [opening, onOpened]);

  const revealed = (event: AnimationEvent) => {
    if (event.animationName === REPLY_REVEALED) onOpened();
  };

  return (
    <section
      className="letter__reply"
      aria-label={COPY.reply}
      onClick={opening ? onOpened : undefined}
      onAnimationEnd={opening ? revealed : undefined}
    >
      <div className="letter__scene">
        <ReplyArt spread={spread} stage={stage} />
      </div>
      <div className="letter__reveal">
        <p className="letter__eyebrow">{COPY.reply}</p>
        <h3 ref={question} className="letter__main-question" tabIndex={-1}>
          <span className="sr-only">
            {opening ? COPY.replyArrived : ""}
            {COPY.mainQuestion}：
          </span>
          {design.mainQuestion}
        </h3>
      </div>
    </section>
  );
}

/** Why it is laid out so, each position, and what the reader can do next. */
function ReplyPositions({
  design,
  onUse,
  onDescribeAgain,
}: {
  readonly design: SpreadDesign;
  readonly onUse: () => void;
  readonly onDescribeAgain: () => void;
}) {
  return (
    <div className="letter__reply-text letter__reveal">
      <div className="letter__design">
        <h4 className="letter__subhead">{COPY.rationale}</h4>
        <p className="letter__rationale">{design.rationale}</p>
      </div>
      <div className="letter__design">
        <h4 className="letter__subhead">{COPY.positions}</h4>
        <ol className="letter__positions" aria-label={COPY.positions}>
          {design.positions.map((position, order) => (
            <li key={order}>
              <span className="letter__position-name">{position.name}</span>
              <span className="letter__position-question">
                {position.question}
              </span>
              <span className="letter__position-reason">{position.reason}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="letter__actions">
        <button type="button" className="letter__submit" onClick={onUse}>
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

/** The table, laid out from the design, on the letter's pages. */
function LetterTable({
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
