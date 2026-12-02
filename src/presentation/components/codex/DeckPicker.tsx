"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Deck } from "@/domain/deck/deck";
import { CODEX_COPY } from "@/presentation/components/codex/codexCopy";
import { NewDot } from "@/presentation/components/controls/NewDot";

interface DeckPickerProps {
  readonly decks: readonly Deck[];
  readonly current: Deck;
  readonly newDeckIds: readonly string[];
  readonly onChoose: (deckId: string) => void;
}

const titleOf = (deck: Deck) =>
  CODEX_COPY.deckTitle(deck.manifest.name.zhHant, deck.cards.length);

/**
 * The codex's deck choice. A native select cannot mark an option as new,
 * so this is a button that opens the list of decks, each one a button.
 */
export function DeckPicker({
  decks,
  current,
  newDeckIds,
  onChoose,
}: DeckPickerProps) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const pickerRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const hasNew = newDeckIds.length > 0;

  const close = () => {
    setOpen(false);
    toggleRef.current?.focus();
  };

  // A press anywhere else puts the list away.
  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!pickerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  const choose = (deck: Deck) => {
    close();
    if (deck.id !== current.id) onChoose(deck.id);
  };

  return (
    <div
      ref={pickerRef}
      className="deck-picker codex__deck field"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.stopPropagation();
          close();
        }
      }}
    >
      <span aria-hidden="true">{CODEX_COPY.deckLabel}</span>
      <button
        ref={toggleRef}
        type="button"
        className="deck-picker__toggle"
        aria-label={`${CODEX_COPY.deckLabel}：${titleOf(current)}${hasNew ? CODEX_COPY.hasNewDecks : ""}`}
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((wasOpen) => !wasOpen)}
      >
        <span className="deck-picker__title">{titleOf(current)}</span>
        {hasNew && <NewDot className="deck-picker__dot" />}
        <span className="deck-picker__caret" aria-hidden="true" />
      </button>
      <ul
        id={listId}
        className="deck-picker__list"
        aria-label={CODEX_COPY.deckLabel}
        hidden={!open}
      >
        {decks.map((deck) => {
          const isNew = newDeckIds.includes(deck.id);
          return (
            <li key={deck.id}>
              <button
                type="button"
                className="deck-picker__option"
                aria-current={deck.id === current.id ? "true" : undefined}
                data-deck-id={deck.id}
                onClick={() => choose(deck)}
              >
                <span>{titleOf(deck)}</span>
                {isNew && (
                  <>
                    <span className="deck-picker__badge" aria-hidden="true">
                      {CODEX_COPY.newDeckBadge}
                    </span>
                    <span className="sr-only">{CODEX_COPY.newDeckHint}</span>
                  </>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
