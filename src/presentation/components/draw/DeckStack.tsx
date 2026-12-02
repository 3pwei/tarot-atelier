import { useId, type CSSProperties } from "react";
import type { HoldHandlers } from "@/presentation/components/draw/useHoldToShuffle";
import {
  CardBackArt,
  type BackArt,
} from "@/presentation/components/cards/CardBackArt";

/** The full pack is this many 1px slices thick. */
const MAX_EDGE_DEPTH_PX = 14;

interface DeckStackProps {
  readonly remaining: number;
  readonly total: number;
  readonly canShuffle: boolean;
  /** True while the person is holding the deck down. */
  readonly holding: boolean;
  readonly label: string;
  readonly back: BackArt;
  readonly hold: HoldHandlers;
}

/** Slices of edge under the top card: as many as the pack is thick. */
export function edgeSlices(remaining: number, total: number): number {
  return Math.round((remaining / Math.max(1, total)) * MAX_EDGE_DEPTH_PX);
}

const HOLD_HINT =
  "按住牌桌任何地方或牌堆，牌會在整張牌桌上飛舞洗牌，放開後收回並攤開；按一下洗一輪。";

/** The pack lying on the table: hold it down to wash the cards. */
export function DeckStack({
  remaining,
  total,
  canShuffle,
  holding,
  label,
  back,
  hold,
}: DeckStackProps) {
  const hintId = useId();
  const slices = edgeSlices(remaining, total);
  const style = { "--slices": slices } as CSSProperties;

  return (
    <div
      className="deck-stack"
      data-can-shuffle={canShuffle || undefined}
      data-holding={holding || undefined}
    >
      <button
        type="button"
        className="deck-stack__pile"
        disabled={!canShuffle && !holding}
        aria-label={label}
        aria-describedby={hintId}
        style={style}
        {...hold}
      >
        {/* The pack's edge, slice by slice; while washing the slices leave
            one after another, so the pack thins as its cards fly off. */}
        {Array.from({ length: slices }, (_, index) => (
          <span
            key={index}
            className="deck-stack__slice"
            style={{ "--slice": index + 1 } as CSSProperties}
            aria-hidden="true"
          />
        ))}
        {remaining === 0 ? (
          <span className="deck-stack__empty" aria-hidden="true">
            ✦
          </span>
        ) : (
          <span className="deck-stack__card" data-deck-top aria-hidden="true">
            <CardBackArt back={back} className="deck-stack__back" />
          </span>
        )}
      </button>
      <span id={hintId} className="sr-only">
        {HOLD_HINT}
      </span>
    </div>
  );
}
