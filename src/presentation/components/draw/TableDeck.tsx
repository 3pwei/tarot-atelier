"use client";

import type { CardFan } from "@/presentation/components/draw/cardFan";
import { CardWheelView } from "@/presentation/components/draw/CardWheelView";
import type { BackArt } from "@/presentation/components/cards/CardBackArt";
import { DeckStack } from "@/presentation/components/draw/DeckStack";
import { ShuffleCue } from "@/presentation/components/draw/ShuffleCue";
import type { HoldHandlers } from "@/presentation/components/draw/useHoldToShuffle";
import { TableVortex } from "@/presentation/components/draw/TableVortex";
import { PILE_CENTER } from "@/presentation/components/draw/tableVortex";
import type { CSSProperties } from "react";

interface TableDeckProps {
  /**
   * Card width as a percentage of the table's width. Every card of the deck,
   * in the pile, in the air or on the wheel, is this size, for every spread.
   */
  readonly cardWidth: number;
  readonly shuffling: boolean;
  readonly holding: boolean;
  readonly gathering: boolean;
  /** Let go before the whirl was complete: the rest plays faster. */
  readonly hurried: boolean;
  readonly washSeed: number;
  /** Set while the pile lies on the wheel to choose from. */
  readonly fan?: CardFan;
  /** False while the wheel waits below the table for the shuffle to end. */
  readonly fanReady: boolean;
  /** Number of the position the next chosen card goes to. */
  readonly nextPositionIndex?: number;
  /** False once every position has its card: the rest of the deck leaves. */
  readonly onTable: boolean;
  readonly remaining: number;
  readonly total: number;
  readonly canShuffle: boolean;
  readonly label: string;
  /** The back on the pack and the wheel. */
  readonly back: BackArt;
  /** The back for cards in the air: a small image when there is one. */
  readonly airBack: BackArt;
  readonly hold: HoldHandlers;
  readonly onPick: (slot: number, origin: DOMRect) => void;
}

/**
 * Everything the deck does, on the table itself: the pack in the middle, kept
 * out of sight so the page opens blank, the star vortex that brings the cards
 * while the table is held, and the wheel along the bottom edge to choose from. It sits above the positions but outside the zoomed canvas, so it
 * stays in place while the table is zoomed or panned.
 */
export function TableDeck({
  cardWidth,
  shuffling,
  holding,
  gathering,
  hurried,
  washSeed,
  fan,
  fanReady,
  nextPositionIndex,
  onTable,
  remaining,
  total,
  canShuffle,
  label,
  back,
  airBack,
  hold,
  onPick,
}: TableDeckProps) {
  const choosing = fan !== undefined && nextPositionIndex !== undefined;
  // Plain numbers: the stylesheet scales them by the table's size (cqw, cqh).
  const style = {
    "--table-pile-x": PILE_CENTER.x,
    "--table-pile-y": PILE_CENTER.y,
    "--slot-w": `${cardWidth}cqw`,
  } as CSSProperties;
  return (
    <div
      className="table-deck"
      style={style}
      data-washing={shuffling || undefined}
      data-gathering={(shuffling && gathering) || undefined}
      // A long press shuffles; it must not open the image or text menu.
      onContextMenu={(event) => event.preventDefault()}
      data-choosing={choosing || undefined}
    >
      {choosing ? (
        <CardWheelView
          fan={fan}
          waiting={!fanReady}
          cardWidth={cardWidth}
          back={back}
          positionIndex={nextPositionIndex}
          onPick={onPick}
        />
      ) : (
        // Stays mounted while washing: the held key belongs to it. Pointers
        // press through to the table, which holds the same shuffle.
        <div
          className="table-deck__pack"
          data-gone={onTable ? undefined : true}
        >
          <DeckStack
            remaining={remaining}
            total={total}
            canShuffle={canShuffle}
            holding={holding}
            label={label}
            back={back}
            hold={hold}
          />
        </div>
      )}
      {!choosing && <ShuffleCue showing={canShuffle && !shuffling} />}
      {/* Above the pack: cards leave from the top of it. */}
      {shuffling && (
        <TableVortex
          seed={washSeed}
          gathering={gathering}
          hurried={hurried}
          back={airBack}
        />
      )}
    </div>
  );
}
