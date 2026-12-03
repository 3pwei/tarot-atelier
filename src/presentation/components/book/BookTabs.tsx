import type { MouseEvent } from "react";
import {
  hashFor,
  type BookPlace,
} from "@/presentation/components/book/bookPlace";
import { BookTabIcon } from "@/presentation/components/book/BookTabIcon";
import {
  activeTabFor,
  BOOK_TABS,
  type BookTab,
} from "@/presentation/components/book/bookTabs";
import { BOOK_COPY } from "@/presentation/components/book/bookCopy";
import { useNewDecks } from "@/presentation/components/codex/useNewDecks";
import { NewDot } from "@/presentation/components/controls/NewDot";

interface BookTabsProps {
  readonly place: BookPlace;
  readonly onOpen: (place: BookPlace) => void;
  /** The reader is reaching for a tab: lay its page out ahead of the turn. */
  readonly onPrepare: (place: BookPlace) => void;
}

/**
 * Cloth tabs on the book's fore-edge (along the top on a phone): one press
 * turns to a section from anywhere in the book. They are links, so the hash
 * stays right and a new tab or a copied link opens the same place.
 */
export function BookTabs({ place, onOpen, onPrepare }: BookTabsProps) {
  const active = activeTabFor(place);
  const hasNewDecks = useNewDecks().newDeckIds.length > 0;
  const open = (tab: BookTab, event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    onOpen(tab.place);
  };
  return (
    <nav className="book-tabs" aria-label={BOOK_COPY.tabsLabel}>
      <ul className="book-tabs__list">
        {BOOK_TABS.map((tab) => {
          const flagged = tab.id === "codex" && hasNewDecks;
          return (
            <li key={tab.id}>
              <a
                className="book-tab"
                data-cloth={tab.cloth}
                href={hashFor(tab.place)}
                aria-label={
                  flagged ? `${tab.label}${BOOK_COPY.newDecksHint}` : tab.label
                }
                aria-current={tab.id === active ? "page" : undefined}
                onClick={(event) => open(tab, event)}
                onPointerEnter={() => onPrepare(tab.place)}
                onPointerDown={() => onPrepare(tab.place)}
                onFocus={() => onPrepare(tab.place)}
              >
                <BookTabIcon tab={tab.id} />
                {flagged && <NewDot className="book-tab__dot" />}
                <span className="book-tab__name" aria-hidden="true">
                  {tab.label}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
