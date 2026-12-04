import Image from "next/image";
import { useId } from "react";
import { BookFloatButton } from "@/presentation/components/book/BookFloatButton";
import { BOOK_COPY } from "@/presentation/components/book/bookCopy";
import { BookPage } from "@/presentation/components/book/BookPage";
import { PUBLIC_BASE_PATH } from "@/shared/config/publicBasePath";

interface FrontispiecePageProps {
  readonly onToContents: () => void;
  /**
   * Where the contents is a page away (a phone), a tap anywhere on the plate
   * turns to it too. With facing pages it is already open beside it.
   */
  readonly onPaperPress?: () => void;
}

/**
 * A long arrow drawn in the page's ink, nudging to the right now and then,
 * so a phone reader sees at once that the page leads on (book.css).
 */
function ContinueArrow() {
  return (
    <svg
      className="book-continue-arrow"
      width="46"
      height="18"
      viewBox="0 0 46 18"
      aria-hidden="true"
    >
      <path d="M2 9 C 14 7, 28 11, 40 9" />
      <path d="M33 3 L41 9 L33 15" />
    </svg>
  );
}

/** Page one: the plate, and the reminder that this is for reflection. */
export function FrontispiecePage({
  onToContents,
  onPaperPress,
}: FrontispiecePageProps) {
  const titleId = useId();
  return (
    <BookPage
      side="left"
      labelledBy={titleId}
      {...(onPaperPress ? { onPaperPress } : {})}
    >
      <h1 id={titleId} className="sr-only" tabIndex={-1} data-page-title>
        {BOOK_COPY.bookLabel}
      </h1>
      <div className="book-frontispiece">
        <Image
          src={`${PUBLIC_BASE_PATH}/book/frontispiece.webp`}
          alt={BOOK_COPY.frontispieceAlt}
          width={288}
          height={628}
        />
      </div>
      <div className="book-frontispiece__foot">
        <p className="book-disclaimer">{BOOK_COPY.disclaimer}</p>
        <BookFloatButton
          className="book-only-narrow"
          label={BOOK_COPY.toContentsLabel}
          onPress={onToContents}
        >
          <span lang="en">{BOOK_COPY.toContents}</span>
          <ContinueArrow />
        </BookFloatButton>
      </div>
    </BookPage>
  );
}
