import {
  standingOf,
  type ReadingAllowance,
} from "@/domain/reading/readingAllowance";
import { ALLOWANCE_COPY } from "@/presentation/components/reading/readingLabels";

/** How many free AI readings are left today, under the generate button. */
export function ReadingAllowanceNote({
  allowance,
}: {
  readonly allowance: ReadingAllowance;
}) {
  const standing = standingOf(allowance);
  if (standing === "used-up") return null;
  return (
    <p className="reading-allowance" data-standing={standing} role="status">
      {standing === "last"
        ? ALLOWANCE_COPY.last
        : ALLOWANCE_COPY.available(allowance.remaining, allowance.limit)}
    </p>
  );
}

/** In place of the generate button once today's free readings are used up. */
export function UsedUpAllowance({
  allowance,
}: {
  readonly allowance: ReadingAllowance | undefined;
}) {
  return (
    <div className="reading-used-up" role="status">
      <p className="reading-used-up__title">{ALLOWANCE_COPY.usedUpTitle}</p>
      <p className="reading-used-up__body">
        {ALLOWANCE_COPY.usedUpBody(allowance?.limit)}
      </p>
    </div>
  );
}
