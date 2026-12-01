import { render } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import { CARD_BACK } from "@/domain/deck/builtinDecks";
import { backArtOf } from "@/presentation/components/cards/CardBackArt";
import { openFan } from "@/presentation/components/draw/cardFan";
import { TableDeck } from "@/presentation/components/draw/TableDeck";

type TableDeckProps = ComponentProps<typeof TableDeck>;

const READY: TableDeckProps = {
  cardWidth: 14,
  shuffling: false,
  holding: false,
  gathering: false,
  hurried: false,
  washSeed: 1,
  fanReady: false,
  onTable: true,
  remaining: 78,
  total: 78,
  canShuffle: true,
  label: "按住牌堆洗牌",
  back: backArtOf(CARD_BACK),
  airBack: backArtOf(CARD_BACK),
  hold: { onKeyDown: vi.fn(), onKeyUp: vi.fn(), onClick: vi.fn() },
  onPick: vi.fn(),
};

function cue(props: Partial<TableDeckProps> = {}): HTMLElement | null {
  const { container } = render(<TableDeck {...READY} {...props} />);
  return container.querySelector<HTMLElement>(".shuffle-cue");
}

describe("the shuffle cue on the blank page", () => {
  it("shows once the page can be pressed to shuffle", () => {
    expect(cue()).toHaveAttribute("data-showing");
  });

  it("is hidden from assistive technology, which reads the pack's own hint", () => {
    expect(cue()).toHaveAttribute("aria-hidden", "true");
  });

  it("stays out of sight while the shuffle cannot start yet", () => {
    expect(cue({ canShuffle: false })).not.toHaveAttribute("data-showing");
  });

  it("fades the moment the page is pressed and the shuffle starts", () => {
    expect(cue({ shuffling: true, holding: true })).not.toHaveAttribute(
      "data-showing",
    );
  });

  it("is gone while the cards lie on the wheel to choose from", () => {
    expect(cue({ fan: openFan(5), nextPositionIndex: 1 })).toBeNull();
  });
});
