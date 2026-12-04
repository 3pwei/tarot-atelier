"use client";

import { useId, useState } from "react";
import { chooseDeck as rememberDeck } from "@/application/use-cases/deckPreference";
import { isTarotDeck } from "@/domain/deck/tarotCards";
import type { CardDefinition, Orientation } from "@/domain/deck/types";
import { BookFloatButton } from "@/presentation/components/book/BookFloatButton";
import type { PageLayout } from "@/presentation/components/book/pageLayout";
import { CardArtwork } from "@/presentation/components/CardArtwork";
import {
  CARD_SECTIONS,
  inSection,
  type CardSection,
} from "@/presentation/components/codex/cardFilters";
import {
  cardTextIn,
  nameIn,
} from "@/presentation/components/codex/cardInLanguage";
import {
  CODEX_COPY,
  type CodexCopy,
} from "@/presentation/components/codex/codexCopy";
import { useBookLanguage } from "@/presentation/components/book/bookLanguage";
import { DeckPicker } from "@/presentation/components/codex/DeckPicker";
import { useNewDecks } from "@/presentation/components/codex/useNewDecks";
import { CatalogCardArt } from "@/presentation/components/library/CatalogCardArt";
import { useAtelierServices } from "@/presentation/services/atelierServices";

type CardSide = "face" | "back";

/**
 * Every card of the deck, printed on the codex's pages: the card being read
 * on the left, with its meanings; the deck, a section at a time, on the
 * right. On a phone the two follow one another.
 */
export function Codex({ layout }: { readonly layout: PageLayout }) {
  const { registry, deckPreferenceStorage } = useAtelierServices();
  const { newDeckIds, markSeen } = useNewDecks();
  const decks = registry.list();
  const initialDeck = registry.getSelected();
  const [deckId, setDeckId] = useState(initialDeck.id);
  const [cardId, setCardId] = useState(initialDeck.cards[0]?.id ?? "");
  const [section, setSection] = useState<CardSection>("major");
  const [side, setSide] = useState<CardSide>("face");
  const [orientation, setOrientation] = useState<Orientation>("upright");
  const catalogTitleId = useId();
  const { language } = useBookLanguage();
  const copy = CODEX_COPY[language];

  const deck = registry.get(deckId) ?? initialDeck;
  const card = deck.getCard(cardId) ?? deck.cards[0];
  // Tarot decks are divided into the arcana and the four suits.
  const sectioned = isTarotDeck(deck);
  const shown = sectioned
    ? deck.cards.filter((candidate) => inSection(candidate, section))
    : deck.cards;
  const reversible = deck.manifest.supportsReversals;

  const chooseDeck = (nextDeckId: string) => {
    // Choosing a deck to browse is choosing it to deal from; a deck that
    // cannot be remembered is still dealt from on this visit.
    rememberDeck(registry, deckPreferenceStorage, nextDeckId);
    markSeen(nextDeckId);
    const next = registry.getSelected();
    setDeckId(next.id);
    setCardId(next.cards[0]?.id ?? "");
    setSection("major");
    setSide("face");
    setOrientation("upright");
  };

  const chooseCard = (next: CardDefinition) => {
    setCardId(next.id);
    setSide("face");
    setOrientation("upright");
  };

  if (!card) return <p role="status">{copy.emptyDeck}</p>;
  const text = cardTextIn(card, language);

  return (
    <div className="codex paper-surface" data-layout={layout}>
      <section className="codex__card" aria-label={copy.cardLabel}>
        <div className="codex__card-body">
          <div className="codex__art">
            <CardArtwork card={card} side={side} orientation={orientation} />
          </div>
          <div className="codex__copy">
            <h2 className="codex__name" lang={language}>
              {nameIn(card.name, language)}
            </h2>
            <p className="codex__english">
              {language === "zh-Hant" && (
                <>
                  <span lang="en">{card.name.en}</span> ·{" "}
                </>
              )}
              {kindOf(card, copy)}
            </p>
            <p
              className="codex__keywords"
              lang={text.language}
              aria-label={copy.keywords}
            >
              {text.keywords.join(" · ")}
            </p>
            <dl className="codex__meanings" lang={text.language}>
              <div>
                <dt>{copy.upright}</dt>
                <dd>{text.uprightMeaning}</dd>
              </div>
              <div data-unavailable={!reversible || undefined}>
                <dt>{copy.reversed}</dt>
                <dd>{reversible ? text.reversedMeaning : copy.noReversals}</dd>
              </div>
            </dl>
          </div>
        </div>
        <div className="codex__toggles">
          <div role="group" aria-label={copy.sideLabel}>
            <BookFloatButton
              label={copy.faceLabel}
              pressed={side === "face"}
              onPress={() => setSide("face")}
            >
              <span lang="en">{copy.face}</span>
            </BookFloatButton>
            <BookFloatButton
              label={copy.backLabel}
              pressed={side === "back"}
              onPress={() => setSide("back")}
            >
              <span lang="en">{copy.back}</span>
            </BookFloatButton>
          </div>
          <div role="group" aria-label={copy.orientationLabel}>
            <BookFloatButton
              label={copy.upright}
              pressed={orientation === "upright"}
              onPress={() => setOrientation("upright")}
            >
              <span lang="en">{copy.uprightEnglish}</span>
            </BookFloatButton>
            <BookFloatButton
              label={copy.reversed}
              pressed={orientation === "reversed"}
              disabled={!reversible}
              onPress={() => setOrientation("reversed")}
            >
              <span lang="en">{copy.reversedEnglish}</span>
            </BookFloatButton>
          </div>
        </div>
      </section>

      <section className="codex__catalog" aria-labelledby={catalogTitleId}>
        <h2 id={catalogTitleId} className="sr-only">
          {copy.catalogTitle}
        </h2>
        {decks.length > 1 && (
          <DeckPicker
            copy={copy}
            language={language}
            decks={decks}
            current={deck}
            newDeckIds={newDeckIds}
            onChoose={chooseDeck}
          />
        )}
        <div className="codex__tabs">
          {sectioned &&
            CARD_SECTIONS.map((item) => (
              <button
                key={item}
                type="button"
                className="codex__tab"
                aria-pressed={section === item}
                onClick={() => setSection(item)}
              >
                {copy.sections[item]}
              </button>
            ))}
          <span className="codex__count">{copy.count(shown.length)}</span>
        </div>
        <div className="codex__grid-frame">
          <div className="codex__grid">
            {shown.map((candidate) => (
              <button
                key={candidate.id}
                type="button"
                className="codex__thumb"
                data-testid="catalog-card"
                data-card-id={candidate.id}
                aria-label={
                  language === "en"
                    ? candidate.name.en
                    : `${candidate.name.zhHant} ${candidate.name.en}`
                }
                aria-pressed={card.id === candidate.id}
                onClick={() => chooseCard(candidate)}
              >
                <CatalogCardArt deckId={deck.id} card={candidate} />
              </button>
            ))}
          </div>
        </div>
        <p className="codex__credit">
          {nameIn(deck.manifest.name, language)} · {deck.manifest.artist} ·{" "}
          {reversible ? copy.reversible : copy.uprightOnly} ·{" "}
          {deck.manifest.license}
        </p>
      </section>
    </div>
  );
}

/** What kind of card it is: the major arcana, a suit, or a deck's own. */
function kindOf(card: CardDefinition, copy: CodexCopy): string {
  if (card.category === "major") return copy.majorArcana;
  return card.suit ? copy.suits[card.suit] : copy.ownCard;
}
