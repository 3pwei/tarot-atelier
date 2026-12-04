"use client";

import { useId, type ReactNode, type Ref } from "react";
import type { DrawnPosition } from "@/domain/reading/drawnCards";
import {
  standingOf,
  type ReadingAllowance,
} from "@/domain/reading/readingAllowance";
import type { ReadingSource } from "@/domain/reading/types";
import {
  FAILURE_MESSAGES,
  FALLBACK_MESSAGES,
  issueMessage,
  READING_COPY,
  SOURCE_COPY,
} from "@/presentation/components/reading/readingLabels";
import { FrostedReading } from "@/presentation/components/reading/FrostedReading";
import {
  ReadingAllowanceNote,
  UsedUpAllowance,
} from "@/presentation/components/reading/ReadingAllowanceNote";
import { PrivacyNote } from "@/presentation/components/privacy/PrivacyLink";
import { ProfessionalNote } from "@/presentation/components/reading/ProfessionalNote";
import { PrintedReading } from "@/presentation/components/reading/PrintedReading";
import { isRetryable } from "@/presentation/components/reading/readingSession";
import type { ReadingSession } from "@/presentation/components/reading/useReadingSession";
import { SHARE_COPY } from "@/presentation/components/share/shareLabels";

interface ReadingPanelProps {
  readonly session: ReadingSession;
  /** Every card on the table has been revealed. */
  readonly revealed: boolean;
  /** Where readings come from when generated: AI first, or pre-written. */
  readonly source: ReadingSource;
  /** Shares the finished round, with its reading if there is one. */
  readonly onShare: () => void;
  /** The reading's title, printed first, as the page around it sets it. */
  readonly heading: ReactNode;
  /** The panel itself, which can take the focus when it is turned to. */
  readonly ref?: Ref<HTMLElement>;
  /** Free AI readings left today; none is shown when this is unknown. */
  readonly allowance?: ReadingAllowance;
  /** The cards drawn, shown above the mist once readings are used up. */
  readonly drawnPositions?: readonly DrawnPosition[];
}

/**
 * The reading for a finished spread, printed on the book's page in its ink.
 * It labels pre-written readings as such and always carries the
 * entertainment disclaimer.
 */
export function ReadingPanel({
  session,
  revealed,
  source,
  onShare,
  heading,
  ref,
  allowance,
  drawnPositions = [],
}: ReadingPanelProps) {
  const titleId = useId();
  const { state, build, stale } = session;
  const loading = state.status === "loading";
  const result = state.status === "ready" ? state.result : undefined;
  const topics = result?.sensitiveTopics ?? [];
  const failure =
    state.status === "failed" && !stale ? state.failure : undefined;
  // After a failure 「再試一次」 asks again; a generate button would repeat it.
  const offersRetry = failure !== undefined && isRetryable(failure);
  const usedUp =
    failure === "allowance-used-up" ||
    (allowance !== undefined && standingOf(allowance) === "used-up");

  return (
    <section
      ref={ref}
      tabIndex={-1}
      className="reading-panel paper-surface"
      aria-labelledby={titleId}
      aria-busy={loading || undefined}
    >
      {heading}
      <header className="reading-panel__head">
        <h2 id={titleId}>{READING_COPY.title}</h2>
        {/* Labelled once there is a reading, by where it actually came from. */}
        {result ? (
          <span className="reading-badge">
            {SOURCE_COPY[result.source].badge}
          </span>
        ) : null}
      </header>
      <p className="reading-disclaimer">{READING_COPY.disclaimer}</p>
      <PrivacyNote />

      {!revealed ? (
        <button type="button" className="reading-generate" disabled>
          {READING_COPY.waiting}
        </button>
      ) : (
        <>
          {build.ok ? null : (
            <ul className="reading-issues" role="alert">
              {build.issues.map((issue) => (
                <li key={JSON.stringify(issue)}>{issueMessage(issue)}</li>
              ))}
            </ul>
          )}

          <div className="reading-actions">
            {loading ? (
              <>
                <span className="reading-status" role="status">
                  {SOURCE_COPY[source].loading}
                </span>
                <button
                  type="button"
                  className="ghost-action"
                  onClick={session.cancel}
                >
                  {READING_COPY.cancel}
                </button>
              </>
            ) : usedUp ? (
              // With no reading yet, the notice sits on the mist instead.
              result ? (
                <UsedUpAllowance allowance={allowance} />
              ) : null
            ) : offersRetry ? null : (
              <button
                type="button"
                className="reading-generate"
                disabled={!build.ok}
                onClick={session.generate}
              >
                {state.status === "idle"
                  ? READING_COPY.generate
                  : READING_COPY.regenerate}
              </button>
            )}
            <button
              type="button"
              className="ghost-action ghost-action--gold"
              disabled={loading}
              onClick={onShare}
            >
              {SHARE_COPY.open}
            </button>
            {failure && failure !== "allowance-used-up" ? (
              <>
                <span className="reading-status" role="status">
                  {FAILURE_MESSAGES[failure]}
                </span>
                {offersRetry ? (
                  <button
                    type="button"
                    className="ghost-action"
                    onClick={session.retry}
                  >
                    {READING_COPY.retry}
                  </button>
                ) : null}
              </>
            ) : null}
            {allowance && !loading && !usedUp ? (
              <ReadingAllowanceNote allowance={allowance} />
            ) : null}
          </div>

          {stale && result ? (
            <p className="reading-stale" role="status">
              {READING_COPY.stale}
            </p>
          ) : null}

          {result?.fallback ? (
            <p className="reading-fallback" role="status">
              {FALLBACK_MESSAGES[result.fallback.reason]}
            </p>
          ) : null}

          <ProfessionalNote topics={topics} />

          {usedUp && !result && !loading ? (
            <FrostedReading positions={drawnPositions} allowance={allowance} />
          ) : null}

          {result ? (
            <PrintedReading
              result={result}
              positionNames={positionNamesOf(build)}
            />
          ) : null}
        </>
      )}
    </section>
  );
}

/** The short names of the positions read, by number. */
function positionNamesOf(
  build: ReadingSession["build"],
): ReadonlyMap<number, string> {
  if (!build.ok) return new Map();
  return new Map(
    build.request.positions.flatMap((position) =>
      position.name ? [[position.index, position.name] as const] : [],
    ),
  );
}
