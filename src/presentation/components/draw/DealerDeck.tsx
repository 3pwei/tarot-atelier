import { TableDeck } from "@/presentation/components/draw/TableDeck";
import type { HoldHandlers } from "@/presentation/components/draw/useHoldToShuffle";
import type { Deck } from "@/domain/deck/deck";
import { backArtOf } from "@/presentation/components/cards/CardBackArt";
import {
  cardBackSmallUrl,
  cardBackUrl,
} from "@/presentation/components/library/prerenderedArt";
import { DECK_CARD_WIDTH_CQW } from "@/presentation/components/spread/boardGeometry";
import type { useSpreadDealer } from "@/presentation/components/spread/useSpreadDealer";

type Dealer = ReturnType<typeof useSpreadDealer>;

/** The deck on the table, drawn from the dealer's state. */
export function DealerDeck({
  dealer,
  deck,
  canShuffle,
  hurried,
  hold,
}: {
  readonly dealer: Dealer;
  readonly deck: Deck;
  readonly canShuffle: boolean;
  /** Let go before the whirl was complete: the rest plays faster. */
  readonly hurried: boolean;
  readonly hold: HoldHandlers;
}) {
  const back = deck.back ?? "";
  return (
    <TableDeck
      cardWidth={DECK_CARD_WIDTH_CQW}
      shuffling={dealer.phase === "shuffling"}
      holding={dealer.holding}
      gathering={dealer.gathering}
      hurried={hurried}
      washSeed={dealer.washSeed}
      fan={dealer.fan}
      fanReady={dealer.fanReady}
      nextPositionIndex={dealer.next?.index}
      onTable={dealer.deckOnTable}
      remaining={dealer.remaining}
      total={dealer.total}
      canShuffle={canShuffle}
      label={canShuffle ? "按住牌堆洗牌" : `牌堆：${dealer.status}`}
      back={backArtOf(back, cardBackUrl(deck.id))}
      airBack={backArtOf(back, cardBackSmallUrl(deck.id))}
      hold={hold}
      onPick={dealer.pick}
    />
  );
}
