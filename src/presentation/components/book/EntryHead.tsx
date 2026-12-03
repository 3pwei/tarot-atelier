import { BookFloatButton } from "@/presentation/components/book/BookFloatButton";
import { BOOK_COPY } from "@/presentation/components/book/bookCopy";
import {
  runningHeadFor,
  type ContentsEntry,
} from "@/presentation/components/book/contents";
import { RunningHead } from "@/presentation/components/book/RunningHead";

interface EntryHeadProps {
  readonly entry: ContentsEntry;
  readonly onBack: () => void;
  /** Read aloud for Back; where it leads, when that is not the contents. */
  readonly backLabel?: string;
}

/** The running head of a chapter or appendix page, with the way back. */
export function EntryHead({
  entry,
  onBack,
  backLabel = BOOK_COPY.backLabel,
}: EntryHeadProps) {
  return (
    <RunningHead
      label={runningHeadFor(entry)}
      action={
        <BookFloatButton label={backLabel} onPress={onBack}>
          <span lang="en">{BOOK_COPY.back}</span>
        </BookFloatButton>
      }
    />
  );
}
