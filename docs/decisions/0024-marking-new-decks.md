# ADR 0024: Marking new decks

- Status: Accepted
- Date: 2026-12-02

## Context

The atelier now has a second deck, and more will follow. A reader who has only used the standard deck has no reason to open the codex and find them. The owner asked for a red dot on the codex tab's icon and inside the codex, and for the dot to clear once the reader chooses the deck. The product should not explain that rule in words.

## Decision

- **What is new.** A deck is new until the reader chooses it in the codex. The first registered deck is where every reader starts, so it is never new. The rule lives in one use case, `newDeckIds` / `markDeckSeen` (`application/use-cases/newDecks.ts`).
- **Where it is kept.** The seen decks are stored on the device behind the `SeenDecksStorage` port, as `tarot-atelier:seen-decks`, `{ schemaVersion: 1, deckIds }`. An unreadable or unknown-version store counts as nothing seen. A newer format must migrate explicitly. If the device cannot save, `markDeckSeen` reports `not-saved` and the deck stays marked.
- **One source for the dots.** `useNewDecks` reads the store with `useSyncExternalStore` and notifies everyone who shows the same store, so the tab and the codex clear together. On the server, and in the prerendered page, nothing is new. The dots appear once the page has loaded in the browser, so hydration stays stable.
- **Where it shows.**
  - The codex tab gets a red dot (`NewDot`), and its accessible name gains 「（有新牌組）」.
  - In the codex, the deck button gets the same dot, and its name gains 「，有新牌組」. In its list, each new deck carries a red 「新」 badge, read as 「（新牌組）」.
  - No text explains when a dot clears.
- **A deck picker of our own.** A native `<select>` cannot mark an option, so `DeckPicker` replaces it with a disclosure pattern:
  - The button names the current deck (`aria-expanded`, `aria-controls`).
  - It opens a list of deck buttons, with the current deck marked by `aria-current`.
  - Escape or a press outside closes the list, and Escape returns focus to the button.
  - Tab and Enter work as they do for any button.

## Consequences

- Adding a deck to the registry is enough to mark it for every reader, with no further change.
- If a deck is removed and comes back, a reader who has seen it does not see it marked again. The stored list is capped, as a guard against a corrupted store.
- The dot only uses colour and position, with no motion, per ADR 0004.
