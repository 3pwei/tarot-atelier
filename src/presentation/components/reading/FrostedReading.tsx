import type { DrawnCard, DrawnPosition } from "@/domain/reading/drawnCards";
import type { ReadingAllowance } from "@/domain/reading/readingAllowance";
import { UsedUpAllowance } from "@/presentation/components/reading/ReadingAllowanceNote";
import {
  ALLOWANCE_COPY,
  MEANING_LABELS,
} from "@/presentation/components/reading/readingLabels";

/**
 * Widths of the misted lines, as fractions of the column. They are drawn,
 * not written: the page holds no reading under the mist.
 */
const MISTED_LINE_WIDTHS = Object.freeze([
  0.92, 0.8, 0.88, 0.6, 0.85, 0.72, 0.9, 0.66,
]);

function cardLine(card: DrawnCard): string {
  return `${card.name}・${MEANING_LABELS[card.orientation]}`;
}

/**
 * With today's free readings used up and no reading yet: the cards each
 * position drew, then a mist where the reading would be, with the notice.
 */
export function FrostedReading({
  positions,
  allowance,
}: {
  readonly positions: readonly DrawnPosition[];
  readonly allowance: ReadingAllowance | undefined;
}) {
  return (
    <div className="frosted-reading">
      <ol className="frosted-reading__cards">
        {positions.map((position) => (
          <li key={position.index}>
            <span className="frosted-reading__position">
              {ALLOWANCE_COPY.positionLabel(position.index, position.name)}
            </span>
            <span>{cardLine(position.primary)}</span>
            {position.jumper ? (
              <span className="frosted-reading__jumper">
                {ALLOWANCE_COPY.jumperPrefix} {cardLine(position.jumper)}
              </span>
            ) : null}
          </li>
        ))}
      </ol>
      <div className="frosted-reading__mist">
        <div className="frosted-reading__lines" aria-hidden="true">
          {MISTED_LINE_WIDTHS.map((width, line) => (
            <span key={line} style={{ width: `${width * 100}%` }} />
          ))}
        </div>
        <UsedUpAllowance allowance={allowance} />
      </div>
    </div>
  );
}
