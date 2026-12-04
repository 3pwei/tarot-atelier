import { useId, useState, type MouseEvent } from "react";
import type { BookPlace } from "@/presentation/components/book/bookPlace";
import { hashFor } from "@/presentation/components/book/bookPlace";
import { BookFloatButton } from "@/presentation/components/book/BookFloatButton";
import { BOOK_COPY } from "@/presentation/components/book/bookCopy";
import {
  useBookLanguage,
  useBookTitles,
} from "@/presentation/components/book/bookLanguage";
import { LanguageSwitch } from "@/presentation/components/book/LanguageSwitch";
import { BookPage } from "@/presentation/components/book/BookPage";
import type { ContentsEntry } from "@/presentation/components/book/contents";
import { PrivacyLink } from "@/presentation/components/privacy/PrivacyLink";
import { PageTitle } from "@/presentation/components/book/PageTitle";
import { RunningHead } from "@/presentation/components/book/RunningHead";

const CONTENTS_FOLIO = 2;

interface ContentsPageProps {
  /** Undefined until the library has been read on this device. */
  readonly entries?: readonly ContentsEntry[];
  readonly onOpen: (place: BookPlace) => void;
  /** The page-sound switch sits on the contents, where every visit passes. */
  readonly sound?: {
    readonly on: boolean;
    readonly onToggle: () => void;
  };
  /** The entry lit when the page appears, as on a still copy of it. */
  readonly initiallyLit?: BookPlace;
  /** An entry was lit: the reader may turn there next. */
  readonly onLight?: (place: BookPlace) => void;
}

/**
 * Page two. A tap lights an entry and a second tap on it turns there, so a
 * stray touch never whisks the reader away; keyboard Enter turns at once.
 */
export function ContentsPage({
  entries,
  onOpen,
  sound,
  initiallyLit,
  onLight,
}: ContentsPageProps) {
  const titleId = useId();
  const hintId = useId();
  const titles = useBookTitles();
  const language = useBookLanguage();
  // The codex and the records are reached by their tabs; the contents lists
  // the spreads.
  const spreads = entries?.filter((entry) => entry.section === "spreads");
  const [lit, setLit] = useState(
    initiallyLit ? hashFor(initiallyLit) : undefined,
  );

  const press = (entry: ContentsEntry, event: MouseEvent) => {
    const key = hashFor(entry.place);
    // A click from Enter or Space has no pointer position: detail is 0.
    const fromKeyboard = event.detail === 0;
    if (fromKeyboard || lit === key) {
      onOpen(entry.place);
      return;
    }
    setLit(key);
    onLight?.(entry.place);
  };

  return (
    <BookPage side="right" labelledBy={titleId} folio={CONTENTS_FOLIO}>
      <RunningHead
        label={titles.contents}
        action={
          <span className="book-contents__switches">
            <LanguageSwitch
              language={language.language}
              onChoose={language.choose}
            />
            {sound && (
              <BookFloatButton
                label={BOOK_COPY.soundLabel}
                pressed={sound.on}
                onPress={sound.onToggle}
              >
                <span lang="en">
                  {sound.on ? BOOK_COPY.soundOn : BOOK_COPY.soundOff}
                </span>
              </BookFloatButton>
            )}
          </span>
        }
      />
      <PageTitle
        id={titleId}
        title={titles.contents}
        language={titles.language}
      />
      {spreads ? (
        <ul className="book-contents" aria-describedby={hintId}>
          {spreads.map((entry, index) => (
            <li key={hashFor(entry.place)}>
              {index === 0 && (
                <div
                  className="book-contents__section"
                  lang={titles.language}
                  aria-hidden="true"
                >
                  {titles.spreadsSection}
                </div>
              )}
              <button
                type="button"
                className="book-contents__entry"
                data-lit={lit === hashFor(entry.place) || undefined}
                aria-label={BOOK_COPY.entryLabel(entry.title, entry.page)}
                onClick={(event) => press(entry, event)}
              >
                <span className="book-contents__numeral" lang="en">
                  {entry.numeral}
                </span>
                <span
                  className="book-contents__title"
                  lang={entry.titleLanguage}
                >
                  {entry.title}
                </span>
                <span className="book-contents__dots" />
                <span className="book-contents__page" lang="en">
                  {entry.page}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="book-hint" role="status">
          {BOOK_COPY.contentsLoading}
        </p>
      )}
      <p id={hintId} className="book-hint">
        {BOOK_COPY.contentsHint}
      </p>
      <p className="book-contents__privacy">
        <PrivacyLink />
      </p>
    </BookPage>
  );
}
