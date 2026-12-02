# ADR 0021: Decks share the tarot and bring their own art

- Status: Accepted
- Date: 2026-12-02

## Context

The owner is adding a second deck, a pixel-art tarot, with more to come. The deck model already registered any number of decks, but the rest of the app assumed one:

- The table always dealt from the standard deck by id, and the codex only divided the standard deck into arcana and suits.
- The pack, the whirl and the wheel drew the standard deck's eclipse back whatever deck they held, and every procedural face was drawn as the standard deck's ink-on-kraft card.
- The written readings were keyed by the standard deck's card ids, so a second tarot deck would have needed a copy of all of them.
- A deck chosen in the codex was forgotten on the next visit.
- The product rule said every card face is printed on kraft paper.

## Decision

- **A tarot deck is the tarot plus its art.** Every card has a tarot key (`major.00`…`major.21`, `<suit>.<rank>`, see `tarotCards.ts`). `buildTarotDeckManifest(identity, art)` builds the 78 cards, their names and meanings, for any identity and `TarotArt`. The standard deck is built this way, with its shipped card ids and artwork unchanged.
- **Written readings belong to the tarot.** The content files are keyed by tarot key, and `loadDeckReadingContent(deck)` gives the same content to every tarot deck (`isTarotDeck`). Decks outside the tarot are read from their own meanings, as before.
- **Art styles are a registry.** `cardArtStyleOf(asset)` finds the style a `procedural://<style>/…` artwork names: its `Back`, its `Face` and its `faceStock`. The codex, the records, the pack, the whirl and the wheel all draw a card through it, so a new style is one entry in `cardArtStyles.ts` and its components. The table shows a deck's back through `CardBackArt`: the pre-rendered image when the deck has one, else the style's drawing, else a plain face-down card.
- **The reader's deck is remembered.** Choosing a deck in the codex deals from it and stores the choice (`tarot-atelier:deck`, version 1). It is restored when the site's services are created; a stored deck no longer on offer is ignored. The table reads the chosen deck when it is laid, so a reading keeps the deck it was dealt from. Past records keep showing the deck they were dealt from.
- **Each deck decides its face stock.** The product rule now reads that a deck's art style decides what its faces are printed on; the standard deck stays on kraft paper.

## Adding a deck

1. Draw its art style: a back, a face and a face stock, registered in `cardArtStyles.ts`.
2. Build its manifest with `buildTarotDeckManifest` (a new id and card id prefix, the artist and licence, and its art) and register it in `registerBuiltInDecks`.
3. Nothing else changes: readings, the codex, the table and the records find it.

The deck switcher in the codex appears once more than one deck is registered, so nothing new shows until a second deck ships.

## Consequences

- No visible change in this step: the regenerated catalog thumbnails are byte-identical to the shipped ones.
- The thumbnail freshness hash also covers `tarotCards.ts` and `cardArtStyles.ts`.
- `DeckRegistry.select` is now a choice that lasts; it is only made through `chooseDeck`.
